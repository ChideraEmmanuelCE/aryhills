import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { PDFDocument, StandardFonts, rgb } from "npm:pdf-lib@1.17.1";
import fontkit from "npm:@pdf-lib/fontkit@1.1.1";

const allowed = new Set(["https://aryhills.com", "https://www.aryhills.com"]);
const preview = /^https:\/\/aryhills-hotel-[a-z0-9-]+\.vercel\.app$/;
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && (allowed.has(origin) || preview.test(origin)) ? origin : "https://aryhills.com",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-paystack-signature, verif-hash, flutterwave-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
  "Content-Type": "application/json",
});
const reply = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: cors(origin) });
const digits = (s: string) => String(s || "").replace(/\D/g, "");
const naira = (n: number) => "₦" + new Intl.NumberFormat("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const safeEqual = (a: string, b: string) => {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};
const hmac = async (secret: string, value: string, algorithm: "SHA-256" | "SHA-512" = "SHA-256", encoding: "hex" | "base64" = "hex") => {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: algorithm }, false, ["sign"]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
  return encoding === "base64" ? btoa(String.fromCharCode(...bytes)) : Array.from(bytes).map(x => x.toString(16).padStart(2, "0")).join("");
};
const json = async (url: string, init: RequestInit) => {
  const response = await fetch(url, init);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.message || data?.error || "Payment provider request failed.");
  return data;
};
const secret = (name: string) => {
  const direct = Deno.env.get(name);
  if (direct) return direct;
  const map = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (map) { try { const parsed = JSON.parse(map); if (parsed.default) return parsed.default; } catch {} }
  return "";
};
const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || secret("SUPABASE_SECRET_KEY");
const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const bucket = "aryhills-receipts";
const publicBase = Deno.env.get("ARYHILLS_PUBLIC_URL") || "https://aryhills.com";
const paymentUrl = (path: string) => "https://api.paystack.co" + path;
const flwUrl = (path: string) => "https://api.flutterwave.com/v3" + path;
const audit = async (actor: string | null, action: string, entity: string, id: string | null, details: Record<string, unknown>) => {
  const { error } = await db.from("audit_logs").insert({ actor_id: actor, action, entity_type: entity, entity_id: id, details });
  if (error) console.error("audit log failed", error.message);
};
const queueAri = async (event: string, payload: Record<string, unknown>) => {
  const { error } = await db.from("ari_payment_outbox").insert({
    event_type: event,
    booking_reference: String(payload.booking_reference || ""),
    guest_name: String(payload.guest_name || "Guest"),
    amount: Number(payload.amount || 0),
    currency: "NGN",
    status: String(payload.status || "pending"),
    gateway_reference: payload.gateway_reference || null,
    receipt_number: payload.receipt_number || null,
    receipt_url: payload.receipt_url || null,
    reason_code: payload.reason_code || null,
    payload,
  });
  if (error) console.error("Ari outbox insert failed", error.message);
};
const deliverAri = async (limit = 20) => {
  const target = Deno.env.get("ARI_PAYMENT_WEBHOOK_URL");
  const signingSecret = Deno.env.get("ARI_PAYMENT_WEBHOOK_SECRET");
  if (!target || !signingSecret) return { sent: 0, skipped: true };
  const { data: rows, error } = await db.from("ari_payment_outbox").select("*")
    .neq("delivery_status", "delivered").lte("next_attempt_at", new Date().toISOString())
    .order("created_at").limit(limit);
  if (error) throw error;
  let sent = 0;
  for (const row of rows || []) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const body = JSON.stringify(row.payload);
    const signature = await hmac(signingSecret, timestamp + "." + body);
    let status = 0, errorText = "";
    try {
      const response = await fetch(target, { method: "POST", headers: {
        "Content-Type": "application/json",
        "X-Aryhills-Timestamp": timestamp,
        "X-Aryhills-Signature": "sha256=" + signature,
        "X-Aryhills-Event": row.event_type,
      }, body });
      status = response.status;
      if (!response.ok) errorText = (await response.text()).slice(0, 500);
    } catch (e) { errorText = String(e).slice(0, 500); }
    const attempts = Number(row.attempts || 0) + 1;
    const delivered = status >= 200 && status < 300;
    const delay = Math.min(24 * 60 * 60, 60 * Math.pow(2, Math.min(attempts - 1, 10)));
    await db.from("ari_payment_outbox").update({
      delivery_status: delivered ? "delivered" : "failed",
      attempts, last_attempt_at: new Date().toISOString(), last_http_status: status || null,
      last_error: delivered ? null : errorText, delivered_at: delivered ? new Date().toISOString() : null,
      next_attempt_at: new Date(Date.now() + delay * 1000).toISOString(),
    }).eq("id", row.id);
    if (delivered) sent++;
  }
  return { sent, skipped: false };
};
const receiptLink = async (path: string) => {
  const { data, error } = await db.storage.from(bucket).createSignedUrl(path, 60 * 60 * 24 * 365);
  if (error) throw error;
  return data.signedUrl;
};
const sendReceiptEmail = async (email: string | null, guest: string, receiptNo: string, url: string, bookingRef: string) => {
  const apiKey = Deno.env.get("RESEND_API_KEY"), from = Deno.env.get("RESEND_FROM");
  if (!email || !apiKey || !from) return false;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      from, to: [email], subject: "Your Aryhills payment receipt · " + receiptNo,
      html: "<div style='font-family:Arial,sans-serif;color:#4b3021;max-width:560px;margin:auto;padding:28px;background:#fbf8f2'><div style='font:28px Georgia;letter-spacing:5px'>ARYHILLS</div><p style='color:#987957;letter-spacing:2px;font-size:10px'>HOTEL &amp; TOWERS · ILESA</p><h2 style='font:24px Georgia'>Your payment receipt is ready.</h2><p>Dear " + guest.replace(/[<>]/g, "") + ",</p><p>We have verified your payment for booking <b>" + bookingRef + "</b>.</p><p>Receipt number: <b>" + receiptNo + "</b></p><p><a href='" + url + "' style='display:inline-block;padding:13px 18px;background:#765238;color:#fffaf3;text-decoration:none'>Download receipt</a></p><p style='font-size:12px;color:#806d5b'>For assistance, call +234 805 030 3270.</p></div>",
    }),
  });
  return response.ok;
};
const makeReceiptPdf = async (r: Record<string, any>) => {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  let regular: any, bold: any, supportsNaira = false;
  try {
    pdf.registerFontkit(fontkit);
    const fontResponse = await fetch("https://raw.githubusercontent.com/google/fonts/main/ofl/notosans/NotoSans%5Bwdth%2Cwght%5D.ttf");
    if (!fontResponse.ok) throw new Error("Unicode font unavailable");
    const fontBytes = await fontResponse.arrayBuffer();
    regular = await pdf.embedFont(fontBytes, { subset: true });
    bold = regular;
    supportsNaira = true;
  } catch {
    regular = await pdf.embedFont(StandardFonts.Helvetica);
    bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  }
  const brown = rgb(0.294, 0.188, 0.129), muted = rgb(0.53, 0.42, 0.32), line = rgb(0.86, 0.78, 0.68), paper = rgb(0.984, 0.973, 0.949);
  page.drawRectangle({ x: 0, y: 0, width: 595, height: 842, color: paper });
  page.drawRectangle({ x: 34, y: 34, width: 527, height: 774, borderColor: line, borderWidth: 1 });
  page.drawCircle({ x: 75, y: 750, size: 22, borderColor: muted, borderWidth: 1.5 });
  page.drawText("A", { x: 68, y: 742, size: 22, font: bold, color: brown });
  page.drawText("ARYHILLS", { x: 111, y: 753, size: 24, font: bold, color: brown, characterSpacing: 3 });
  page.drawText("HOTEL & TOWERS  ·  ILESA, OSUN STATE, NIGERIA", { x: 111, y: 735, size: 8, font: regular, color: muted });
  page.drawLine({ start: { x: 58, y: 708 }, end: { x: 537, y: 708 }, thickness: 1, color: line });
  page.drawText("PAYMENT RECEIPT", { x: 58, y: 670, size: 10, font: bold, color: muted, characterSpacing: 2 });
  page.drawText(String(r.receipt_number), { x: 58, y: 631, size: 25, font: bold, color: brown });
  page.drawText("COMPUTER-GENERATED RECEIPT", { x: 58, y: 610, size: 8, font: bold, color: muted, characterSpacing: 1 });
  const rows = [
    ["GUEST", r.guest_name], ["BOOKING REFERENCE", r.booking_reference], ["ROOM / SPACE", r.item_description],
    ["DATES", [r.stay_start, r.stay_end].filter(Boolean).join(" — ") || "As agreed with the hotel"],
    ["AMOUNT PAID", naira(Number(r.amount_paid))], ["PAYMENT METHOD", r.payment_method || "Online payment"],
    ["GATEWAY", r.gateway], ["GATEWAY REFERENCE", r.gateway_reference],
    ["AMOUNT OUTSTANDING", naira(Number(r.amount_outstanding || 0))],
    ["BALANCE DUE", r.balance_due_at || (Number(r.amount_outstanding) > 0 ? "As agreed with the hotel" : "—")],
    ["ISSUED", new Date(r.issued_at).toLocaleString("en-NG", { timeZone: "Africa/Lagos" })],
  ];
  let y = 565;
  for (const [label, value] of rows) {
    page.drawText(label, { x: 58, y, size: 7, font: bold, color: muted, characterSpacing: 1 });
    let text = String(value || "—").slice(0, 68);
    if (!supportsNaira) text = text.replaceAll("₦", "NGN ");
    page.drawText(text, { x: 58, y: y - 17, size: 10, font: regular, color: brown });
    y -= 43;
    if (y < 130) break;
  }
  page.drawLine({ start: { x: 58, y: 100 }, end: { x: 537, y: 100 }, thickness: 1, color: line });
  page.drawText("ARYHILLS HOTEL & TOWERS  ·  +234 805 030 3270", { x: 58, y: 78, size: 8, font: bold, color: brown });
  page.drawText("This is a computer-generated receipt.", { x: 58, y: 60, size: 8, font: regular, color: muted });
  return await pdf.save();
};
const getBooking = async (ref: string, phone: string) => {
  const normalized = ref.trim().toUpperCase(), number = digits(phone);
  const { data: room, error: roomError } = await db.from("reservations")
    .select("id,confirmation_code,status,payment_status,total_amount,check_in,check_out,guest:guests(first_name,last_name,email,phone),room_type:room_types(name),room:rooms(room_number)")
    .eq("confirmation_code", normalized).maybeSingle();
  if (roomError) throw roomError;
  if (room) {
    if (digits(room.guest?.phone || "") !== number) return null;
    return { type: "room", id: room.id, reference: room.confirmation_code, status: room.status, total: Number(room.total_amount), start: room.check_in, end: room.check_out, guest: [room.guest?.first_name, room.guest?.last_name].filter(Boolean).join(" ") || "Guest", email: room.guest?.email || null, phone: room.guest?.phone, item: room.room?.room_number || room.room_type?.name || "Room to be assigned", confirmed: room.status === "confirmed" || room.status === "checked_in", paymentStatus: room.payment_status };
  }
  const { data: event, error: eventError } = await db.from("event_bookings")
    .select("id,confirmation_code,status,payment_status,quoted_amount,contact_name,contact_email,contact_phone,event:events(name,venue,start_at,end_at)")
    .eq("confirmation_code", normalized).maybeSingle();
  if (eventError) throw eventError;
  if (!event || digits(event.contact_phone || "") !== number) return null;
  return { type: "event", id: event.id, reference: event.confirmation_code, status: event.status, total: Number(event.quoted_amount), start: event.event?.start_at?.slice(0, 10) || null, end: event.event?.end_at?.slice(0, 10) || null, guest: event.contact_name, email: event.contact_email, phone: event.contact_phone, item: event.event?.name || event.event?.venue || "Event space", confirmed: event.status === "confirmed", paymentStatus: event.payment_status };
};
const getStaff = async (req: Request) => {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) throw new Error("STAFF_AUTH_REQUIRED");
  const { data: auth, error } = await db.auth.getUser(token);
  if (error || !auth.user) throw new Error("STAFF_AUTH_REQUIRED");
  const { data: profile, error: profileError } = await db.from("staff_profiles").select("id,full_name,email,role,is_active").eq("id", auth.user.id).maybeSingle();
  if (profileError || !profile?.is_active) throw new Error("STAFF_FORBIDDEN");
  return { user: auth.user, profile };
};
const managerRoles = ["owner", "admin", "manager"];
const financeRoles = [...managerRoles, "finance"];
const paymentStaffRoles = [...financeRoles, "front_desk"];
const requireRole = (profile: any, roles: string[]) => { if (!roles.includes(profile.role)) throw new Error("STAFF_FORBIDDEN"); };
const addOutboxAndDeliver = async (event: string, payload: Record<string, unknown>) => { await queueAri(event, payload); try { await deliverAri(10); } catch (e) { console.error("Ari dispatch deferred", String(e)); } };
const signedReceiptList = async (rows: any[]) => Promise.all((rows || []).map(async r => ({ ...r, receipt_url: await receiptLink(r.storage_path) })));
const issueReceipt = async (payment: any, booking: any, gatewayRef: string, transactionId: string | null, method: string) => {
  const { data: existing } = await db.from("payment_receipts").select("*").eq("payment_id", payment.id).maybeSingle();
  if (existing) return { receipt: existing, receipt_url: await receiptLink(existing.storage_path), already_issued: true };
  const { data: number, error: numberError } = await db.rpc("next_aryhills_receipt_number");
  if (numberError || !number) throw numberError || new Error("Receipt number could not be reserved.");
  const relation = booking.type === "room" ? { reservation_id: booking.id } : { event_booking_id: booking.id };
  const { data: earlierPayments } = await db.from("payments").select("id,amount,refunded_amount,status").match(relation).in("status", ["paid", "partially_paid"]);
  const alreadyPaid = (earlierPayments || []).filter((p: any) => p.id !== payment.id).reduce((sum: number, p: any) => sum + Number(p.amount) - Number(p.refunded_amount || 0), 0);
  const outstanding = Math.max(0, booking.total - alreadyPaid - Number(payment.amount));
  const receiptDraft = {
    receipt_number: number, guest_name: booking.guest, booking_reference: booking.reference,
    item_description: booking.item, stay_start: booking.start, stay_end: booking.end,
    amount_paid: Number(payment.amount), amount_outstanding: outstanding,
    balance_due_at: outstanding > 0 ? (booking.start || null) : null, payment_method: method, gateway: payment.provider,
    gateway_reference: gatewayRef, issued_at: new Date().toISOString(),
  };
  const pdfBytes = await makeReceiptPdf(receiptDraft);
  const path = number + ".pdf";
  const { error: uploadError } = await db.storage.from(bucket).upload(path, pdfBytes, { contentType: "application/pdf", upsert: false });
  if (uploadError && !String(uploadError.message).toLowerCase().includes("already exists")) throw uploadError;
  const { data: settled, error: settleError } = await db.rpc("settle_aryhills_payment", {
    p_payment_id: payment.id, p_gateway_reference: gatewayRef, p_gateway_transaction_id: transactionId,
    p_method: method, p_receipt_number: number, p_storage_path: path,
  });
  if (settleError) throw settleError;
  const receipt = { ...receiptDraft, ...(settled || {}), storage_path: path };
  const url = await receiptLink(path);
  const emailSent = await sendReceiptEmail(booking.email, booking.guest, number, url, booking.reference);
  await db.from("payment_receipts").update({ email_status: emailSent ? "sent" : "failed", emailed_at: emailSent ? new Date().toISOString() : null }).eq("payment_id", payment.id);
  const basePayload = { booking_reference: booking.reference, guest_name: booking.guest, amount: Number(payment.amount), currency: "NGN", timestamp: new Date().toISOString(), status: "succeeded", receipt_url: url };
  await addOutboxAndDeliver("payment.succeeded", { ...basePayload, gateway_reference: gatewayRef, receipt_number: number });
  await addOutboxAndDeliver("receipt.issued", { ...basePayload, receipt_number: number });
  return { receipt, receipt_url: url, email_sent: emailSent, already_issued: false };
};
const verifyProviderPayment = async (payment: any, transactionId?: string) => {
  if (payment.provider === "paystack") {
    const key = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!key) throw new Error("Paystack is not configured.");
    const result = await json(paymentUrl("/transaction/verify/" + encodeURIComponent(payment.provider_reference)), { headers: { Authorization: "Bearer " + key } });
    const tx = result.data;
    return { ok: tx?.status === "success" && tx?.currency === "NGN" && Number(tx?.amount) === Math.round(Number(payment.amount) * 100), reference: tx?.reference, transaction_id: String(tx?.id || ""), method: tx?.channel || payment.method || "online" };
  }
  const key = Deno.env.get("FLUTTERWAVE_SECRET_KEY");
  if (!key) throw new Error("Flutterwave is not configured.");
  let result;
  if (transactionId) result = await json(flwUrl("/transactions/" + encodeURIComponent(transactionId) + "/verify"), { headers: { Authorization: "Bearer " + key } });
  else result = await json(flwUrl("/transactions/verify_by_reference?tx_ref=" + encodeURIComponent(payment.provider_reference)), { headers: { Authorization: "Bearer " + key } });
  const tx = result.data;
  return { ok: tx?.status === "successful" && tx?.currency === "NGN" && tx?.tx_ref === payment.provider_reference && Number(tx?.amount) === Number(payment.amount), reference: tx?.tx_ref, transaction_id: String(tx?.id || ""), method: tx?.payment_type || payment.method || "online" };
};
const finalizePayment = async (payment: any, transactionId?: string) => {
  const verified = await verifyProviderPayment(payment, transactionId);
  if (!verified.ok || verified.reference !== payment.provider_reference) throw new Error("Gateway verification did not match the expected booking payment.");
  const booking = await getBookingByPayment(payment);
  const receipt = await issueReceipt(payment, booking, payment.provider_reference, verified.transaction_id, verified.method);
  return receipt;
};
const getBookingByPayment = async (payment: any) => {
  if (payment.reservation_id) {
    const { data: r, error } = await db.from("reservations").select("id,confirmation_code,total_amount,check_in,check_out,guest:guests(first_name,last_name,email),room_type:room_types(name),room:rooms(room_number)").eq("id", payment.reservation_id).single();
    if (error) throw error;
    return { type: "room", id: r.id, reference: r.confirmation_code, total: Number(r.total_amount), start: r.check_in, end: r.check_out, guest: [r.guest?.first_name, r.guest?.last_name].filter(Boolean).join(" ") || "Guest", email: r.guest?.email || null, item: r.room?.room_number || r.room_type?.name || "Room to be assigned" };
  }
  const { data: e, error } = await db.from("event_bookings").select("id,confirmation_code,quoted_amount,contact_name,contact_email,event:events(name,venue,start_at,end_at)").eq("id", payment.event_booking_id).single();
  if (error) throw error;
  return { type: "event", id: e.id, reference: e.confirmation_code, total: Number(e.quoted_amount), start: e.event?.start_at?.slice(0, 10) || null, end: e.event?.end_at?.slice(0, 10) || null, guest: e.contact_name, email: e.contact_email, item: e.event?.name || e.event?.venue || "Event space" };
};
const providerInit = async (provider: string, payment: any, booking: any) => {
  const callback = publicBase + "/?payment=return";
  if (provider === "paystack") {
    const key = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!key) throw new Error("Paystack secret key is not configured.");
    const result = await json(paymentUrl("/transaction/initialize"), {
      method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ email: booking.email, amount: Math.round(Number(payment.amount) * 100), currency: "NGN", reference: payment.provider_reference, callback_url: callback, channels: payment.method === "card" ? ["card"] : payment.method === "bank_transfer" ? ["bank_transfer"] : ["ussd"], metadata: { booking_reference: booking.reference, payment_id: payment.id } }),
    });
    return { url: result.data.authorization_url, access_code: result.data.access_code };
  }
  const key = Deno.env.get("FLUTTERWAVE_SECRET_KEY");
  if (!key) throw new Error("Flutterwave secret key is not configured.");
  const result = await json(flwUrl("/payments"), {
    method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ tx_ref: payment.provider_reference, amount: Number(payment.amount), currency: "NGN", redirect_url: callback, customer: { email: booking.email, name: booking.guest, phonenumber: booking.phone }, customizations: { title: "Aryhills Hotel & Towers", description: "Booking payment " + booking.reference }, payment_options: payment.method === "card" ? "card" : payment.method === "bank_transfer" ? "banktransfer" : "ussd", meta: { payment_id: payment.id, booking_reference: booking.reference } }),
  });
  return { url: result.data.link, access_code: null };
};
const guestPaymentStatus = async (body: any) => {
  const booking = await getBooking(String(body.booking_reference || ""), String(body.phone || ""));
  if (!booking) throw new Error("We couldn't verify those booking details. Check the reference and phone number.");
  const { data: settings } = await db.from("payment_settings").select("*").eq("id", true).maybeSingle();
  const relation = booking.type === "room" ? { reservation_id: booking.id } : { event_booking_id: booking.id };
  const { data: payments, error } = await db.from("payments").select("id,amount,refunded_amount,status,provider,provider_reference,method,paid_at,created_at").match(relation).order("created_at", { ascending: false });
  if (error) throw error;
  const paid = (payments || []).filter(p => ["paid", "partially_paid"].includes(p.status)).reduce((sum, p) => sum + Number(p.amount) - Number(p.refunded_amount || 0), 0);
  const balance = Math.max(0, booking.total - paid);
  const { data: receiptRows, error: receiptError } = await db.from("payment_receipts").select("receipt_number,amount_paid,amount_outstanding,balance_due_at,issued_at,storage_path").eq(booking.type === "room" ? "reservation_id" : "event_booking_id", booking.id).order("issued_at", { ascending: false });
  if (receiptError) throw receiptError;
  const receipts = await signedReceiptList(receiptRows || []);
  const current = (payments || [])[0];
  return {
    booking_reference: booking.reference, guest_name: booking.guest, booking_status: booking.status,
    confirmed: booking.confirmed, total_amount: booking.total, amount_paid: paid, balance_due: balance,
    payment_status: balance <= 0 && paid > 0 ? "fully_paid" : paid > 0 ? "deposit_paid" : current?.status || "pending",
    can_pay: booking.confirmed && balance > 0 && !(settings?.payment_mode === "deposit" && paid > 0), payment_mode: settings?.payment_mode || "full",
    gateway: settings?.primary_gateway || "paystack", payments, receipts,
  };
};
const rateLimit = async (req: Request, action: string) => {
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + "|" + action + "|" + serviceKey));
  const hash = Array.from(new Uint8Array(digest)).map(x => x.toString(16).padStart(2, "0")).join("");
  const bucketStart = new Date(Math.floor(Date.now() / 3600000) * 3600000).toISOString();
  const { data, error } = await db.rpc("consume_guest_enquiry_rate_limit", { p_ip_hash: hash, p_bucket_start: bucketStart, p_limit: 8 });
  if (error || !data) throw new Error("RATE_LIMITED");
};
const initiatePayment = async (req: Request, body: any) => {
  await rateLimit(req, "payment_initiate");
  const booking = await getBooking(String(body.booking_reference || ""), String(body.phone || ""));
  if (!booking) throw new Error("We couldn't verify those booking details. Check the reference and phone number.");
  if (!booking.confirmed || booking.total <= 0) throw new Error("Your booking must be confirmed with a final amount before payment.");
  if (!booking.email) throw new Error("Please contact the hotel to add an email address before paying online.");
  const idempotency = String(body.idempotency_key || "");
  if (!/^[A-Za-z0-9._:-]{12,128}$/.test(idempotency)) throw new Error("A valid payment request key is required.");
  const relation = booking.type === "room" ? { reservation_id: booking.id } : { event_booking_id: booking.id };
  const { data: existingKey } = await db.from("payments").select("*").eq("idempotency_key", idempotency).maybeSingle();
  if (existingKey) return existingKey.checkout_url ? { checkout_url: existingKey.checkout_url, access_code: existingKey.access_code || null, provider: existingKey.provider, reference: existingKey.provider_reference } : { error: "This payment request is already being processed." };
  const { data: settings, error: settingsError } = await db.from("payment_settings").select("*").eq("id", true).single();
  if (settingsError) throw settingsError;
  const { data: prior, error: priorError } = await db.from("payments").select("id,status,checkout_url,expires_at").match(relation).eq("status", "pending").maybeSingle();
  if (priorError) throw priorError;
  if (prior && prior.expires_at && new Date(prior.expires_at).getTime() > Date.now() && prior.checkout_url) return { checkout_url: prior.checkout_url, access_code: prior.access_code || null, provider: prior.provider, reference: prior.provider_reference };
  if (prior) await db.from("payments").update({ status: "failed", failure_code: "checkout_expired", failure_message: "Previous checkout expired", updated_at: new Date().toISOString() }).eq("id", prior.id);
  const { data: history } = await db.from("payments").select("amount,refunded_amount,status").match(relation).in("status", ["paid", "partially_paid"]);
  const paid = (history || []).reduce((sum, p) => sum + Number(p.amount) - Number(p.refunded_amount || 0), 0);
  const remaining = Math.max(0, booking.total - paid);
  if (remaining <= 0) throw new Error("This booking is already fully paid.");
  const mode = settings.payment_mode;
  let amount = remaining;
  if (mode === "deposit") amount = settings.deposit_type === "fixed" ? Math.min(remaining, Number(settings.deposit_value)) : Math.min(remaining, booking.total * Number(settings.deposit_value) / 100);
  amount = Math.round(amount * 100) / 100;
  if (amount <= 0) throw new Error("The configured deposit amount is not valid.");
  const reference = "ARY-" + crypto.randomUUID().replaceAll("-", "").slice(0, 20).toUpperCase();
  const { data: payment, error: insertError } = await db.from("payments").insert({
    ...relation, amount, currency: "NGN", method: body.payment_method || "card", provider: settings.primary_gateway,
    provider_reference: reference, idempotency_key: idempotency, payment_mode: mode, status: "pending",
    balance_due_at: booking.start || null, expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
  }).select("*").single();
  if (insertError) throw insertError;
  await queueAri("payment.initiated", { booking_reference: booking.reference, guest_name: booking.guest, amount, currency: "NGN", mode, status: "initiated", timestamp: new Date().toISOString() });
  const providers = [settings.primary_gateway, ...(settings.fallback_enabled ? [settings.primary_gateway === "paystack" ? "flutterwave" : "paystack"] : [])];
  let checkout: any = null, provider = settings.primary_gateway, lastError = "";
  for (const candidate of providers) {
    try { checkout = await providerInit(candidate, payment, booking); provider = candidate; break; }
    catch (e) { lastError = String(e); console.error("gateway initialization failed", candidate, lastError); }
  }
  if (!checkout?.url) {
    await db.from("payments").update({ status: "failed", failure_code: "gateway_initialization_failed", failure_message: lastError.slice(0, 300), updated_at: new Date().toISOString() }).eq("id", payment.id);
    await addOutboxAndDeliver("payment.failed", { booking_reference: booking.reference, guest_name: booking.guest, amount, currency: "NGN", status: "failed", reason_code: "gateway_initialization_failed", timestamp: new Date().toISOString() });
    throw new Error("Secure payment is temporarily unavailable. Please try again shortly or contact the hotel.");
  }
  await db.from("payments").update({ provider, checkout_url: checkout.url, access_code: checkout.access_code, updated_at: new Date().toISOString() }).eq("id", payment.id);
  try { await deliverAri(5); } catch {}
  return { checkout_url: checkout.url, access_code: checkout.access_code || null, provider, reference };
};
const webhook = async (req: Request, raw: string, provider: string) => {
  const signature = provider === "paystack" ? req.headers.get("x-paystack-signature") || "" : req.headers.get("verif-hash") || req.headers.get("flutterwave-signature") || "";
  const key = provider === "paystack" ? Deno.env.get("PAYSTACK_SECRET_KEY") : Deno.env.get("FLUTTERWAVE_WEBHOOK_SECRET");
  if (!key) return reply({ error: "Webhook secret is not configured." }, 503);
  const valid = provider === "paystack"
    ? safeEqual(signature, await hmac(key, raw, "SHA-512"))
    : safeEqual(signature, key) || safeEqual(signature, await hmac(key, raw, "SHA-256", "base64"));
  if (!valid) return reply({ error: "Invalid webhook signature." }, 401);
  const payload = JSON.parse(raw), event = String(payload.event || payload.type || "unknown"), data = payload.data || {};
  const eventRef = provider === "paystack" ? String(data.reference || "") : String(data.id || data.tx_ref || "");
  if (!eventRef) return reply({ received: true });
  const { error: dedupeError } = await db.from("payment_webhook_events").insert({
    gateway: provider, event_reference: eventRef + ":" + event, event_type: event,
    payload_hash: await hmac(serviceKey, raw),
  });
  if (dedupeError?.code === "23505") return reply({ received: true, duplicate: true });
  if (dedupeError) throw dedupeError;
  const reference = provider === "paystack" ? String(data.reference || "") : String(data.tx_ref || data.meta?.tx_ref || "");
  const { data: payment, error } = await db.from("payments").select("*").eq("provider_reference", reference).eq("provider", provider).maybeSingle();
  if (error) throw error;
  if (!payment) return reply({ received: true, matched: false });
  const failed = event.toLowerCase().includes("fail") || ["failed", "cancelled"].includes(String(data.status || "").toLowerCase());
  if (failed) {
    await db.from("payments").update({ status: "failed", failure_code: String(data.gateway_response || data.processor_response || "payment_failed").slice(0, 100), failure_message: String(data.message || "Payment was not completed").slice(0, 300), updated_at: new Date().toISOString() }).eq("id", payment.id);
    const booking = await getBookingByPayment(payment);
    await addOutboxAndDeliver("payment.failed", { booking_reference: booking.reference, guest_name: booking.guest, amount: Number(payment.amount), currency: "NGN", status: "failed", reason_code: "gateway_payment_failed", timestamp: new Date().toISOString() });
    return reply({ received: true });
  }
  if (event.toLowerCase().includes("success") || String(data.status || "").toLowerCase() === "successful") {
    try {
      await finalizePayment(payment, provider === "flutterwave" ? String(data.id || "") : undefined);
    } catch (settlementError) {
      await db.from("payment_webhook_events").delete().eq("gateway", provider).eq("event_reference", eventRef + ":" + event);
      throw settlementError;
    }
  }
  try { await deliverAri(10); } catch {}
  return reply({ received: true });
};
const adminList = async () => {
  const [payments, receipts, outbox, rooms, events, settings] = await Promise.all([
    db.from("payments").select("*,reservation:reservations(confirmation_code,guest:guests(first_name,last_name)),event_booking:event_bookings(confirmation_code,contact_name,event:events(name))").order("created_at", { ascending: false }).limit(1000),
    db.from("payment_receipts").select("receipt_number,booking_reference,guest_name,amount_paid,issued_at,storage_path,email_status").order("issued_at", { ascending: false }).limit(500),
    db.from("ari_payment_outbox").select("id,event_type,booking_reference,delivery_status,attempts,last_http_status,created_at").order("created_at", { ascending: false }).limit(100),
    db.from("reservations").select("id,confirmation_code,status,payment_status,total_amount,check_in,check_out,guest:guests(first_name,last_name),room_type:room_types(name),room:rooms(room_number)").order("created_at", { ascending: false }).limit(1000),
    db.from("event_bookings").select("id,confirmation_code,status,payment_status,quoted_amount,contact_name,event:events(name,venue,start_at,end_at)").order("created_at", { ascending: false }).limit(1000),
    db.from("payment_settings").select("*").eq("id", true).single(),
  ]);
  for (const result of [payments, receipts, outbox, rooms, events, settings]) if (result.error) throw result.error;
  const bookingRows = [
    ...(rooms.data || []).map(r => ({ id: r.id, booking_type: "room", confirmation_code: r.confirmation_code, guest_name: [r.guest?.first_name, r.guest?.last_name].filter(Boolean).join(" ") || "Guest", item: r.room?.room_number || r.room_type?.name || "Room to be assigned", amount: Number(r.total_amount), status: r.status, payment_status: r.payment_status })),
    ...(events.data || []).map(e => ({ id: e.id, booking_type: "event", confirmation_code: e.confirmation_code, guest_name: e.contact_name, item: e.event?.name || e.event?.venue || "Event space", amount: Number(e.quoted_amount), status: e.status, payment_status: e.payment_status })),
  ];
  return { payments: payments.data || [], receipts: await signedReceiptList(receipts.data || []), outbox: outbox.data || [], bookings: bookingRows, settings: settings.data };
};
const main = async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { status: 200, headers: cors(origin) });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405, origin);
  if (new URL(req.url).protocol !== "https:") return reply({ error: "HTTPS is required." }, 400, origin);
  if (!supabaseUrl || !serviceKey) return reply({ error: "Payment service is not configured." }, 503, origin);
  const raw = await req.text();
  const paystackSig = req.headers.get("x-paystack-signature");
  const flwSig = req.headers.get("verif-hash") || req.headers.get("flutterwave-signature");
  if (paystackSig) return await webhook(req, raw, "paystack");
  if (flwSig) return await webhook(req, raw, "flutterwave");
  if (origin && !(allowed.has(origin) || preview.test(origin))) return reply({ error: "Request origin not allowed." }, 403, origin);
  let body: any;
  try { body = JSON.parse(raw || "{}"); } catch { return reply({ error: "Invalid request body." }, 400, origin); }
  const action = String(body.action || "");
  try {
    if (action === "guest_payment_status") { await rateLimit(req, "payment_status"); return reply(await guestPaymentStatus(body), 200, origin); }
    if (action === "initiate_payment") return reply(await initiatePayment(req, body), 200, origin);
    const { user, profile } = await getStaff(req);
    if (action === "admin_list") { requireRole(profile, paymentStaffRoles); return reply(await adminList(), 200, origin); }
    if (action === "save_settings") {
      requireRole(profile, managerRoles);
      const before = (await db.from("payment_settings").select("*").eq("id", true).single()).data;
      const mode = body.payment_mode, type = body.deposit_type, value = Number(body.deposit_value), gateway = body.primary_gateway;
      if (!["full", "deposit"].includes(mode) || !["percentage", "fixed"].includes(type) || !["paystack", "flutterwave"].includes(gateway) || !Number.isFinite(value) || value <= 0 || (type === "percentage" && value > 100)) throw new Error("Invalid payment rules.");
      const after = { payment_mode: mode, deposit_type: type, deposit_value: value, primary_gateway: gateway, fallback_enabled: !!body.fallback_enabled, updated_by: user.id, updated_at: new Date().toISOString() };
      const { error } = await db.from("payment_settings").update(after).eq("id", true);
      if (error) throw error;
      await audit(user.id, "payment_settings.updated", "payment_settings", "true", { before, after });
      return reply({ ok: true }, 200, origin);
    }
    if (action === "refund") {
      requireRole(profile, financeRoles);
      const { data: payment, error } = await db.from("payments").select("*").eq("id", body.payment_id).single();
      if (error) throw error;
      if (!["paystack", "flutterwave"].includes(payment.provider) || (payment.provider === "flutterwave" && !payment.gateway_transaction_id) || (payment.provider === "paystack" && !payment.provider_reference)) throw new Error("This transaction cannot be refunded through the gateway.");
      const amount = Number(body.amount), remaining = Number(payment.amount) - Number(payment.refunded_amount || 0);
      const reason = String(body.reason || "").trim().slice(0, 300);
      if (!Number.isFinite(amount) || amount <= 0 || amount > remaining || !reason) throw new Error("Enter a valid refund amount and reason.");
      const before = { status: payment.status, refunded_amount: payment.refunded_amount };
      let refundResult: any;
      if (payment.provider === "paystack") {
        const key = Deno.env.get("PAYSTACK_SECRET_KEY");
        refundResult = await json(paymentUrl("/refund"), { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: JSON.stringify({ transaction: payment.provider_reference, amount: Math.round(amount * 100), customer_note: reason }) });
      } else {
        const key = Deno.env.get("FLUTTERWAVE_SECRET_KEY");
        refundResult = await json(flwUrl("/transactions/" + encodeURIComponent(payment.gateway_transaction_id) + "/refund"), { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: JSON.stringify({ amount, comments: reason }) });
      }
      const refunded = Number(payment.refunded_amount || 0) + amount;
      const nextStatus = refunded >= Number(payment.amount) ? "refunded" : payment.status;
      const { error: updateError } = await db.from("payments").update({ refunded_amount: refunded, status: nextStatus, updated_at: new Date().toISOString() }).eq("id", payment.id);
      if (updateError) throw updateError;
      const { data: creditNo } = await db.rpc("next_aryhills_credit_note_number");
      const { data: receipt } = await db.from("payment_receipts").select("id,booking_reference,guest_name").eq("payment_id", payment.id).single();
      if (receipt) await db.from("payment_receipt_adjustments").insert({ adjustment_number: creditNo, receipt_id: receipt.id, payment_id: payment.id, adjustment_type: "refund", amount, reason, issued_by: user.id, details: { gateway_response: refundResult.data || refundResult } });
      const booking = await getBookingByPayment(payment);
      const relation = payment.reservation_id ? { reservation_id: payment.reservation_id } : { event_booking_id: payment.event_booking_id };
      const { data: ledger } = await db.from("payments").select("amount,refunded_amount,status").match(relation).in("status", ["paid", "partially_paid"]);
      const netPaid = (ledger || []).reduce((sum: number, p: any) => sum + Number(p.amount) - Number(p.refunded_amount || 0), 0);
      const paymentState = netPaid <= 0 && refunded > 0 ? "refunded" : netPaid < booking.total ? (netPaid > 0 ? "partially_paid" : "pending") : "paid";
      if (payment.reservation_id) await db.from("reservations").update({ payment_status: paymentState }).eq("id", payment.reservation_id);
      else await db.from("event_bookings").update({ payment_status: paymentState }).eq("id", payment.event_booking_id);
      await audit(user.id, "payment.refunded", "payment", payment.id, { before, after: { status: nextStatus, refunded_amount: refunded, booking_payment_status: paymentState }, amount, reason });
      await addOutboxAndDeliver("payment.refunded", { booking_reference: booking.reference, guest_name: booking.guest, amount, currency: "NGN", status: nextStatus, reason, timestamp: new Date().toISOString() });
      return reply({ ok: true, status: nextStatus }, 200, origin);
    }
    if (action === "reconcile_bank_transfer" || action === "record_manual_payment") {
      requireRole(profile, financeRoles);
      let payment: any, booking: any;
      if (action === "reconcile_bank_transfer") {
        const { data, error } = await db.from("payments").select("*").eq("id", body.payment_id).single();
        if (error) throw error;
        if (data.method !== "bank_transfer" || data.provider !== "manual" || data.status !== "pending") throw new Error("Only pending manually recorded bank transfers can be reconciled.");
        payment = data;
        booking = await getBookingByPayment(payment);
        const bankRef = String(body.bank_reference || "").trim().slice(0, 120);
        if (!bankRef) throw new Error("Enter the verified bank transfer reference.");
        await db.from("payments").update({ reconciliation_status: "verified", reconciled_by: user.id, reconciled_at: new Date().toISOString(), metadata: { ...(payment.metadata || {}), bank_reference: bankRef, reconciliation_note: String(body.note || "").slice(0, 300) }, method: "bank_transfer" }).eq("id", payment.id);
        payment = { ...payment, metadata: { ...(payment.metadata || {}), bank_reference: bankRef } };
      } else {
        if (body.reservation_id) {
          const { data: r, error } = await db.from("reservations").select("id,confirmation_code,status,total_amount,check_in,check_out,guest:guests(first_name,last_name,email,phone),room_type:room_types(name),room:rooms(room_number)").eq("id", body.reservation_id).single();
          if (error) throw error;
          booking = { type: "room", id: r.id, reference: r.confirmation_code, status: r.status, total: Number(r.total_amount), start: r.check_in, end: r.check_out, guest: [r.guest?.first_name, r.guest?.last_name].filter(Boolean).join(" ") || "Guest", email: r.guest?.email || null, phone: r.guest?.phone, item: r.room?.room_number || r.room_type?.name || "Room", confirmed: ["confirmed", "checked_in"].includes(r.status) };
        } else if (body.event_booking_id) {
          const { data: e, error } = await db.from("event_bookings").select("id,confirmation_code,status,quoted_amount,contact_name,contact_email,contact_phone,event:events(name,venue,start_at,end_at)").eq("id", body.event_booking_id).single();
          if (error) throw error;
          booking = { type: "event", id: e.id, reference: e.confirmation_code, status: e.status, total: Number(e.quoted_amount), start: e.event?.start_at?.slice(0, 10) || null, end: e.event?.end_at?.slice(0, 10) || null, guest: e.contact_name, email: e.contact_email, phone: e.contact_phone, item: e.event?.name || e.event?.venue || "Event space", confirmed: e.status === "confirmed" };
        } else {
          booking = await getBooking(String(body.booking_reference || ""), String(body.phone || ""));
        }
        if (!booking || !booking.confirmed) throw new Error("A confirmed booking is required before recording payment.");
        const amount = Number(body.amount);
        const relation = booking.type === "room" ? { reservation_id: booking.id } : { event_booking_id: booking.id };
        const { data: previous } = await db.from("payments").select("amount,refunded_amount,status").match(relation).in("status", ["paid", "partially_paid"]);
        const received = (previous || []).reduce((sum: number, p: any) => sum + Number(p.amount) - Number(p.refunded_amount || 0), 0);
        const remaining = Math.max(0, booking.total - received);
        if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) throw new Error("Enter a valid NGN payment amount within the remaining confirmed balance.");
        const reference = String(body.provider_reference || body.reference || "MANUAL-" + crypto.randomUUID()).trim().slice(0, 120);
        const method = ["bank_transfer", "cash", "card", "other"].includes(String(body.method)) ? String(body.method) : "bank_transfer";
        const { data, error } = await db.from("payments").insert({ ...relation, amount, currency: "NGN", method, provider: "manual", provider_reference: reference, status: "pending", payment_mode: amount < remaining ? "deposit" : "full", metadata: { recorded_by_staff: user.id, staff_note: String(body.note || "").slice(0, 300) } }).select("*").single();
        if (error) throw error;
        payment = data;
      }
      const result = await issueReceipt(payment, booking, payment.provider_reference, null, "bank_transfer");
      await audit(user.id, action, "payment", payment.id, { before: { status: "pending" }, after: { status: "paid", receipt_number: result.receipt?.receipt_number }, note: body.note || null });
      return reply({ ok: true, receipt_number: result.receipt?.receipt_number }, 200, origin);
    }
    if (action === "admin_receipt_url" || action === "resend_receipt") {
      requireRole(profile, paymentStaffRoles);
      const { data: receipt, error } = await db.from("payment_receipts").select("*").eq("receipt_number", body.receipt_number).single();
      if (error) throw error;
      const url = await receiptLink(receipt.storage_path);
      if (action === "admin_receipt_url") {
        await audit(user.id, "receipt.downloaded", "payment_receipt", receipt.id, { receipt_number: receipt.receipt_number });
        return reply({ receipt_url: url }, 200, origin);
      }
      const { data: booking } = await db.from("payments").select("reservation:reservations(guest:guests(first_name,last_name,email)),event_booking:event_bookings(contact_name,contact_email)").eq("id", receipt.payment_id).single();
      const guest = booking?.reservation?.guest || {};
      const email = guest.email || booking?.event_booking?.contact_email;
      const sent = await sendReceiptEmail(email, receipt.guest_name, receipt.receipt_number, url, receipt.booking_reference);
      await db.from("payment_receipts").update({ email_status: sent ? "sent" : "failed", emailed_at: sent ? new Date().toISOString() : null }).eq("receipt_number", receipt.receipt_number);
      await audit(user.id, "receipt.resent", "payment_receipt", receipt.id, { email_sent: sent });
      return reply({ ok: sent }, 200, origin);
    }
    if (action === "dispatch_ari") {
      requireRole(profile, managerRoles);
      const result = await deliverAri(50);
      await audit(user.id, "ari_payment_outbox.dispatched", "ari_payment_outbox", null, result);
      return reply(result, 200, origin);
    }
    if (action === "log_export") {
      requireRole(profile, paymentStaffRoles);
      await audit(user.id, "payment_report.exported", "payments", null, { status: body.status || "all", from: body.from || null, to: body.to || null });
      return reply({ ok: true }, 200, origin);
    }
    return reply({ error: "Unknown payment service action." }, 400, origin);
  } catch (e) {
    const message = String(e?.message || e);
    const status = message === "STAFF_AUTH_REQUIRED" ? 401 : message === "STAFF_FORBIDDEN" ? 403 : message === "RATE_LIMITED" ? 429 : 400;
    return reply({ error: message === "STAFF_AUTH_REQUIRED" ? "An active staff session is required." : message === "STAFF_FORBIDDEN" ? "Your staff role cannot perform this action." : message }, status, origin);
  }
};
Deno.serve(main);

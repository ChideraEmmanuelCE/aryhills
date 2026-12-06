import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set(["https://aryhills.com","https://www.aryhills.com"]);
const previewOrigin = /^https:\/\/aryhills-hotel-[a-z0-9-]+\.vercel\.app$/;

function corsHeaders(origin: string | null) {
  const allowed = !!origin && (allowedOrigins.has(origin) || previewOrigin.test(origin));
  return {
    "Access-Control-Allow-Origin": allowed ? origin! : "https://aryhills.com",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
function json(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json" } });
}
async function hashIp(ip: string, salt: string) {
  const bytes = new TextEncoder().encode(ip + "|" + salt);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2,"0")).join("");
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  if (!origin || (!allowedOrigins.has(origin) && !previewOrigin.test(origin))) return json({ error: "Request origin not allowed." }, 403, origin);

  try {
    const body = await req.json();
    if (typeof body.website === "string" && body.website.trim()) return json({ ok: true, message: "Enquiry received." }, 200, origin);

    const enquiryType = ["room","event","general"].includes(body.enquiry_type) ? body.enquiry_type : "general";
    const contactName = String(body.contact_name || "").trim().slice(0,120);
    const phone = String(body.phone || "").trim().slice(0,30);
    const email = String(body.email || "").trim().slice(0,160) || null;
    const message = String(body.message || "").trim().slice(0,2000) || null;
    const roomType = String(body.room_type || "").trim().slice(0,100) || null;
    const venue = String(body.venue || "").trim().slice(0,100) || null;
    const source = body.source === "ari_assist" ? "ari_assist" : "website";
    const source = body.source === "ari_assist" ? "ari_assist" : "website";
    const checkIn = body.check_in || null;
    const checkOut = body.check_out || null;
    const guestCount = body.guest_count == null ? null : Number(body.guest_count);

    if (contactName.length < 2 || phone.replace(/\D/g,"").length < 7) return json({ error: "Please provide your name and a valid phone number." }, 400, origin);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Please provide a valid email address." }, 400, origin);
    if (checkIn && !/^\d{4}-\d{2}-\d{2}$/.test(checkIn)) return json({ error: "Invalid check-in date." }, 400, origin);
    if (checkOut && !/^\d{4}-\d{2}-\d{2}$/.test(checkOut)) return json({ error: "Invalid check-out date." }, 400, origin);
    if (checkIn && checkOut && checkOut <= checkIn) return json({ error: "Check-out must be after check-in." }, 400, origin);
    if (guestCount !== null && (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 20)) return json({ error: "Guest count must be between 1 and 20." }, 400, origin);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) return json({ error: "Booking service is temporarily unavailable." }, 503, origin);

    const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const ipHash = await hashIp(ip, serviceKey);
    const bucketStart = new Date(Math.floor(Date.now()/3600000)*3600000).toISOString();
    const { data: allowed, error: rateError } = await supabase.rpc("consume_guest_enquiry_rate_limit", {
      p_ip_hash: ipHash, p_bucket_start: bucketStart, p_limit: 8
    });
    if (rateError) {
      console.error("rate limit check failed", rateError.message);
      return json({ error: "Enquiry service is temporarily unavailable. Please try again shortly." }, 503, origin);
    }
    if (!allowed) return json({ error: "Too many enquiries from this connection. Please try again later or contact the hotel directly." }, 429, origin);

    const { data, error } = await supabase.from("guest_enquiries").insert({
      enquiry_type: enquiryType, contact_name: contactName, email, phone,
      check_in: checkIn, check_out: checkOut, guest_count: guestCount,
      room_type: roomType, venue, message, source, source
    }).select("reference_code").single();

    if (error) {
      console.error("guest enquiry insert failed", error.message);
      return json({ error: "We couldn't save your enquiry. Please try again or contact the hotel." }, 500, origin);
    }
    return json({ ok: true, reference: data.reference_code, message: "Your enquiry has been received. The hotel team will contact you to confirm availability and rates." }, 201, origin);
  } catch (error) {
    console.error("booking enquiry error", error);
    return json({ error: "Please check your details and try again." }, 400, origin);
  }
});
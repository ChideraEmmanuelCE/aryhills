import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowed = new Set(["https://aryhills.com","https://www.aryhills.com","https://aryhills.vercel.app"]);
const preview = /^https:\/\/aryhills(?:-[a-z0-9-]+)?-lh-8d1a\.vercel\.app$/;
const allowedOrigin = (origin: string | null) => !!origin && (allowed.has(origin) || preview.test(origin));
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": allowedOrigin(origin) ? origin! : "https://aryhills.vercel.app",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
  "Content-Type": "application/json",
});
const reply = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: cors(origin) });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { status: allowedOrigin(origin) ? 200 : 403, headers: cors(origin) });
  if (req.method !== "POST" || !allowedOrigin(origin)) return reply({ error: "Request not allowed." }, 403, origin);

  try {
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!url || !serviceKey || !token) return reply({ error: "A valid administrator session is required." }, 401, origin);

    const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await db.auth.getUser(token);
    if (authError || !authData.user) return reply({ error: "Your session is invalid or expired." }, 401, origin);
    const actorId = authData.user.id;
    const { data: actor, error: actorError } = await db.from("staff_profiles").select("role,is_active").eq("id", actorId).maybeSingle();
    if (actorError || !actor?.is_active || !["owner","admin","manager"].includes(actor.role)) {
      return reply({ error: "Owner, administrator or manager access is required." }, 403, origin);
    }

    const body = await req.json();
    const action = String(body.action ?? "");
    if (action === "create_staff") {
      const fullName = String(body.full_name ?? "").trim().slice(0, 120);
      const email = String(body.email ?? "").trim().toLowerCase();
      const password = String(body.password ?? "");
      const role = String(body.role ?? "front_desk");
      const permittedRoles = ["front_desk","housekeeping","maintenance","finance"];
      if (actor.role === "owner" || actor.role === "admin") permittedRoles.push("manager");
      if (actor.role === "owner") permittedRoles.push("admin");
      if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || !permittedRoles.includes(role)) {
        return reply({ error: "Enter a name, valid email, permitted role and a temporary password of at least 12 characters." }, 400, origin);
      }
      const salary = Number(body.monthly_salary ?? 0);
      const basis = Number(body.salary_basis_days ?? 30);
      const grace = Number(body.grace_minutes ?? 10);
      const multiplier = Number(body.overtime_multiplier ?? 1.5);
      const lateRate = Number(body.late_deduction_per_minute ?? 0);
      const shiftType = body.shift_type === "night" ? "night" : "day";
      const start = String(body.shift_start ?? (shiftType === "night" ? "18:00" : "07:00"));
      const end = String(body.shift_end ?? (shiftType === "night" ? "07:00" : "18:00"));
      if (!Number.isFinite(salary) || salary < 0 || !Number.isInteger(basis) || basis < 1 || basis > 31 ||
          !Number.isInteger(grace) || grace < 0 || grace > 120 || !Number.isFinite(multiplier) || multiplier < 1 || multiplier > 5 ||
          !Number.isFinite(lateRate) || lateRate < 0 || !/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(end)) {
        return reply({ error: "One or more salary or shift settings are invalid." }, 400, origin);
      }
      const { data: created, error: createError } = await db.auth.admin.createUser({
        email, password, email_confirm: true, user_metadata: { full_name: fullName },
      });
      if (createError || !created.user) return reply({ error: createError?.message ?? "Could not create the staff login." }, 400, origin);
      const { error: profileError } = await db.from("staff_profiles").upsert({
        id: created.user.id, full_name: fullName, email, phone: String(body.phone ?? "").trim() || null, role, is_active: true,
      }, { onConflict: "id" });
      if (profileError) {
        await db.auth.admin.deleteUser(created.user.id);
        return reply({ error: "The staff profile could not be saved: " + profileError.message }, 500, origin);
      }
      const { error: employmentError } = await db.from("staff_employment").upsert({
        staff_id: created.user.id, department: String(body.department ?? "General").trim().slice(0, 80),
        job_title: String(body.job_title ?? "Staff").trim().slice(0, 80), shift_type: shiftType,
        shift_start: start, shift_end: end, grace_minutes: grace, monthly_salary: salary,
        salary_basis_days: basis, overtime_multiplier: multiplier, late_deduction_per_minute: lateRate, is_active: true,
      }, { onConflict: "staff_id" });
      if (employmentError) {
        await db.from("staff_profiles").delete().eq("id", created.user.id);
        await db.auth.admin.deleteUser(created.user.id);
        return reply({ error: "The staff schedule could not be saved: " + employmentError.message }, 500, origin);
      }
      return reply({ ok: true, staff_id: created.user.id }, 201, origin);
    }

    if (action === "reset_password") {
      const staffId = String(body.staff_id ?? "");
      const password = String(body.password ?? "");
      if (!staffId || password.length < 12) return reply({ error: "Choose a new password with at least 12 characters." }, 400, origin);
      const { data: target, error: targetError } = await db.from("staff_profiles").select("role").eq("id", staffId).maybeSingle();
      if (targetError || !target) return reply({ error: "Staff account not found." }, 404, origin);
      if (["owner","admin"].includes(target.role) && actor.role !== "owner") return reply({ error: "Only the owner can reset owner or administrator passwords." }, 403, origin);
      const { error } = await db.auth.admin.updateUserById(staffId, { password });
      if (error) return reply({ error: error.message }, 400, origin);
      return reply({ ok: true }, 200, origin);
    }

    return reply({ error: "Unknown staff administration action." }, 400, origin);
  } catch (error) {
    console.error("staff-admin failure", error);
    return reply({ error: "The staff administration request could not be completed." }, 500, origin);
  }
});

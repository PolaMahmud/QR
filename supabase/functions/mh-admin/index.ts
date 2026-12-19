// Maths Hub accounts: the only place accounts are made or changed.
// Runs on Supabase with the project's secret key, which never reaches a web page.
// Actions:
//   setup-teacher  { code, name, email, password }   once, with the one-time setup code
//   create-student { username, display_name, password }      teacher only
//   reset-password { user_id, password }                     teacher of that student only
//   set-active     { user_id, active }                       teacher of that student only
import { createClient } from "npm:@supabase/supabase-js@2";

const STUDENT_DOMAIN = "students.example.com"; // must match studentDomain in maths/cloud-config.js
const ALLOWED_ORIGINS = ["https://polamahmud.github.io"];
const USERNAME = /^[a-z0-9][a-z0-9._-]{2,29}$/;

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function cors(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
function reply(req: Request, status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
}
async function sha256(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function text(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}
// The signed-in teacher making this request, or null.
async function teacherOf(req: Request): Promise<string | null> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: t } = await admin.from("mh_teachers").select("user_id").eq("user_id", data.user.id).maybeSingle();
  return t ? data.user.id : null;
}
async function ownStudent(teacher: string, id: unknown) {
  if (typeof id !== "string") return null;
  const { data } = await admin.from("mh_students").select("user_id, username").eq("user_id", id).eq("teacher_id", teacher).maybeSingle();
  return data;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return reply(req, 405, { error: "Use POST." });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply(req, 400, { error: "Bad request." }); }
  const action = body.action;

  if (action === "setup-teacher") {
    const code = text(body.code, 200), name = text(body.name, 60), email = text(body.email, 200).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    if (!code || !name || !email.includes("@")) return reply(req, 400, { error: "Fill in every box." });
    if (password.length < 10 || password.length > 72) return reply(req, 400, { error: "The password needs 10 to 72 characters." });
    const { data: s } = await admin.from("mh_settings").select("v").eq("k", "setup_code_sha256").maybeSingle();
    if (!s || s.v !== await sha256(code)) return reply(req, 403, { error: "That setup code is not right, or it has been used." });
    const { count } = await admin.from("mh_teachers").select("user_id", { count: "exact", head: true });
    if ((count ?? 0) > 0) return reply(req, 403, { error: "The teacher account is already set up." });
    // Use the code up first, so it can't make a second account.
    const { data: used } = await admin.from("mh_settings").delete().eq("k", "setup_code_sha256").eq("v", s.v).select("k");
    if (!used || !used.length) return reply(req, 403, { error: "That setup code has been used." });
    const { data: u, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { mh_role: "teacher" } });
    if (error || !u.user) {
      await admin.from("mh_settings").insert({ k: "setup_code_sha256", v: s.v });   // let the code be tried again
      return reply(req, 400, { error: error?.message ?? "Could not create the account." });
    }
    const { error: e2 } = await admin.from("mh_teachers").insert({ user_id: u.user.id, name });
    if (e2) return reply(req, 500, { error: e2.message });
    return reply(req, 200, { ok: true });
  }

  const teacher = await teacherOf(req);
  if (!teacher) return reply(req, 401, { error: "Please sign in as the teacher again." });

  if (action === "create-student") {
    const username = text(body.username, 30).toLowerCase(), display_name = text(body.display_name, 60);
    const password = typeof body.password === "string" ? body.password : "";
    if (!USERNAME.test(username)) return reply(req, 400, { error: "Usernames are 3 to 30 small letters, numbers, dots, dashes or underscores." });
    if (password.length < 8 || password.length > 72) return reply(req, 400, { error: "Passwords need 8 to 72 characters." });
    const { data: taken } = await admin.from("mh_students").select("user_id").eq("username", username).maybeSingle();
    if (taken) return reply(req, 409, { error: "That username is taken. Try another." });
    const { data: u, error } = await admin.auth.admin.createUser({
      email: `${username}@${STUDENT_DOMAIN}`, password, email_confirm: true,
      app_metadata: { mh_role: "student" }, user_metadata: { display_name },
    });
    if (error || !u.user) return reply(req, 400, { error: error?.message ?? "Could not create the account." });
    const { error: e2 } = await admin.from("mh_students").insert({ user_id: u.user.id, teacher_id: teacher, username, display_name });
    if (e2) { await admin.auth.admin.deleteUser(u.user.id); return reply(req, 500, { error: e2.message }); }
    return reply(req, 200, { ok: true, user_id: u.user.id });
  }

  if (action === "reset-password") {
    const st = await ownStudent(teacher, body.user_id);
    if (!st) return reply(req, 404, { error: "Student not found." });
    const password = typeof body.password === "string" ? body.password : "";
    if (password.length < 8 || password.length > 72) return reply(req, 400, { error: "Passwords need 8 to 72 characters." });
    const { error } = await admin.auth.admin.updateUserById(st.user_id, { password });
    if (error) return reply(req, 400, { error: error.message });
    return reply(req, 200, { ok: true });
  }

  if (action === "set-active") {
    const st = await ownStudent(teacher, body.user_id);
    if (!st) return reply(req, 404, { error: "Student not found." });
    const active = body.active === true;
    // A switched-off account can't sign in, and its saved progress is kept.
    const { error } = await admin.auth.admin.updateUserById(st.user_id, { ban_duration: active ? "none" : "876000h" });
    if (error) return reply(req, 400, { error: error.message });
    await admin.from("mh_students").update({ active }).eq("user_id", st.user_id);
    return reply(req, 200, { ok: true });
  }

  return reply(req, 400, { error: "Unknown action." });
});

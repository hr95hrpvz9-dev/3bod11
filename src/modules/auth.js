import { json, error } from "../lib/response.js";
import { newId } from "../lib/db.js";
import { hashPassword, verifyPassword } from "../lib/crypto.js";
import {
  createSession,
  getSessionUser,
  destroySession,
  buildSessionCookie,
  buildClearCookie,
} from "../lib/session.js";

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

export async function register(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return error("طلب غير صالح (JSON مفقود)", 400);
  }

  const { username, password, email } = body || {};

  if (!username || !USERNAME_RE.test(username)) {
    return error("اسم المستخدم يجب أن يكون 3-20 حرف/رقم/شرطة سفلية فقط", 400);
  }
  if (!password || password.length < 8) {
    return error("كلمة المرور يجب أن تكون 8 أحرف على الأقل", 400);
  }

  const existing = await env.DB.prepare(`SELECT id FROM users WHERE username = ?`)
    .bind(username)
    .first();
  if (existing) {
    return error("اسم المستخدم مستخدم مسبقاً", 409);
  }

  const { hash, salt } = await hashPassword(password);
  const id = newId("usr");

  await env.DB.prepare(
    `INSERT INTO users (id, username, email, password_hash, password_salt) VALUES (?, ?, ?, ?, ?)`
  )
    .bind(id, username, email || null, hash, salt)
    .run();

  const { rawToken, expiresAt } = await createSession(env.DB, id, request);

  return json(
    { ok: true, user: { id, username, email: email || null, role: "user" } },
    201,
    { "Set-Cookie": buildSessionCookie(rawToken, expiresAt) }
  );
}

export async function login(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return error("طلب غير صالح (JSON مفقود)", 400);
  }

  const { username, password } = body || {};
  if (!username || !password) {
    return error("أدخل اسم المستخدم وكلمة المرور", 400);
  }

  const user = await env.DB.prepare(
    `SELECT id, username, email, password_hash, password_salt, role FROM users WHERE username = ?`
  )
    .bind(username)
    .first();

  if (!user) {
    return error("بيانات الدخول غير صحيحة", 401);
  }

  const valid = await verifyPassword(password, user.password_salt, user.password_hash);
  if (!valid) {
    return error("بيانات الدخول غير صحيحة", 401);
  }

  const { rawToken, expiresAt } = await createSession(env.DB, user.id, request);

  return json(
    { ok: true, user: { id: user.id, username: user.username, email: user.email, role: user.role } },
    200,
    { "Set-Cookie": buildSessionCookie(rawToken, expiresAt) }
  );
}

export async function logout(request, env) {
  await destroySession(env.DB, request);
  return json({ ok: true }, 200, { "Set-Cookie": buildClearCookie() });
}

export async function me(request, env) {
  const user = await getSessionUser(env.DB, request);
  if (!user) return error("غير مسجل الدخول", 401);
  return json({ ok: true, user });
}

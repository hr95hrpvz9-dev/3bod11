import { json, error } from "../lib/response.js";
import { timingSafeEqual } from "../lib/crypto.js";
import {
  createSession,
  getSessionUser,
  destroySession,
  buildSessionCookie,
  buildClearCookie,
} from "../lib/session.js";

// دخول إداري واحد فقط — بدون تسجيل حسابات عامة.
// بيانات الدخول تُقرأ من أسرار البيئة ADMIN_USER / ADMIN_PASS (Cloudflare Secrets)، ولا تُكتب بالكود إطلاقاً.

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

  const expectedUser = env.ADMIN_USER;
  const expectedPass = env.ADMIN_PASS;

  if (!expectedUser || !expectedPass) {
    return error("إعدادات الدخول غير مكتملة على الخادم (ADMIN_USER / ADMIN_PASS غير مضبوطة)", 500);
  }

  const userOk = timingSafeEqual(String(username), String(expectedUser));
  const passOk = timingSafeEqual(String(password), String(expectedPass));

  if (!userOk || !passOk) {
    return error("بيانات الدخول غير صحيحة", 401);
  }

  const { rawToken, expiresAt } = await createSession(env.DB, expectedUser, request);

  return json(
    { ok: true, user: { username: expectedUser, role: "admin" } },
    200,
    { "Set-Cookie": buildSessionCookie(rawToken, expiresAt) }
  );
}

export async function logout(request, env) {
  await destroySession(env.DB, request);
  return json({ ok: true }, 200, { "Set-Cookie": buildClearCookie() });
}

export async function me(request, env) {
  const session = await getSessionUser(env.DB, request);
  if (!session) return error("غير مسجل الدخول", 401);
  return json({ ok: true, user: session });
}

import { randomHex, sha256Hex } from "./crypto.js";

const SESSION_COOKIE_NAME = "lunex_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 أيام

export async function createSession(db, username, request) {
  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

  await db
    .prepare(
      `INSERT INTO admin_sessions (token_hash, username, expires_at, user_agent, ip) VALUES (?, ?, ?, ?, ?)`
    )
    .bind(
      tokenHash,
      username,
      expiresAt,
      request.headers.get("User-Agent") || null,
      request.headers.get("CF-Connecting-IP") || null
    )
    .run();

  return { rawToken, expiresAt };
}

export async function getSessionUser(db, request) {
  const token = readCookie(request, SESSION_COOKIE_NAME);
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(`SELECT username, expires_at FROM admin_sessions WHERE token_hash = ?`)
    .bind(tokenHash)
    .first();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await db.prepare(`DELETE FROM admin_sessions WHERE token_hash = ?`).bind(tokenHash).run();
    return null;
  }

  return { username: row.username, role: "admin" };
}

export async function destroySession(db, request) {
  const token = readCookie(request, SESSION_COOKIE_NAME);
  if (!token) return;
  const tokenHash = await sha256Hex(token);
  await db.prepare(`DELETE FROM admin_sessions WHERE token_hash = ?`).bind(tokenHash).run();
}

export function buildSessionCookie(rawToken, expiresAt) {
  const expires = new Date(expiresAt).toUTCString();
  return `${SESSION_COOKIE_NAME}=${rawToken}; Path=/; HttpOnly; Secure; SameSite=Lax; Expires=${expires}`;
}

export function buildClearCookie() {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

function readCookie(request, name) {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  const match = header.split(";").map((p) => p.trim()).find((p) => p.startsWith(name + "="));
  if (!match) return null;
  return decodeURIComponent(match.substring(name.length + 1));
}

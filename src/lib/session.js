import { randomHex, sha256Hex } from "./crypto.js";

const SESSION_COOKIE_NAME = "bod_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 أيام

export async function createSession(db, userId, request) {
  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

  await db
    .prepare(
      `INSERT INTO sessions (token_hash, user_id, expires_at, user_agent, ip) VALUES (?, ?, ?, ?, ?)`
    )
    .bind(
      tokenHash,
      userId,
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
    .prepare(
      `SELECT s.user_id as user_id, s.expires_at as expires_at, u.id as id, u.username as username, u.email as email, u.role as role
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .bind(tokenHash)
    .first();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
    return null;
  }

  return { id: row.id, username: row.username, email: row.email, role: row.role };
}

export async function destroySession(db, request) {
  const token = readCookie(request, SESSION_COOKIE_NAME);
  if (!token) return;
  const tokenHash = await sha256Hex(token);
  await db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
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

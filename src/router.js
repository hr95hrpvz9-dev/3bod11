import { register, login, logout, me } from "./modules/auth.js";
import { error } from "./lib/response.js";

export async function route(request, env, ctx) {
  const url = new URL(request.url);
  const { pathname } = url;
  const method = request.method;

  if (pathname.startsWith("/api/")) {
    if (pathname === "/api/auth/register" && method === "POST") return register(request, env);
    if (pathname === "/api/auth/login" && method === "POST") return login(request, env);
    if (pathname === "/api/auth/logout" && method === "POST") return logout(request, env);
    if (pathname === "/api/auth/me" && method === "GET") return me(request, env);

    return error("المسار غير موجود", 404);
  }

  // أي مسار غير API يُخدَّم كملف ثابت من public/
  return env.ASSETS.fetch(request);
}

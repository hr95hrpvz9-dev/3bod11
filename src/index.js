import { route } from "./router.js";

export default {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx);
    } catch (err) {
      console.error("Unhandled error:", err);
      return new Response(JSON.stringify({ ok: false, error: "خطأ داخلي في الخادم" }), {
        status: 500,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }
  },
};

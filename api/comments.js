/**
 * Comment API (Vercel Function). The password gate in middleware.js runs first, so only signed-in
 * visitors get here. Comments live in Supabase; the keys come from Vercel environment variables.
 */
import { handle, supabaseStore } from "./_lib/comments.js";

const json = (data, status) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export default {
  async fetch(request) {
    const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
    if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) return json({ error: "Comments aren't set up yet." }, 503);
    try {
      return await handle(request, supabaseStore(SUPABASE_URL, SUPABASE_SECRET_KEY), new URL(request.url).searchParams.get("id"));
    } catch (e) {
      console.error(e);
      return json({ error: "Comments couldn't be saved or loaded. Try again in a minute." }, 502);
    }
  },
};

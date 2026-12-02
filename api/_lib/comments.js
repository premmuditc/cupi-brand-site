/**
 * Comment API logic, shared by the Vercel Function api/comments.js (Supabase store) and
 * scripts/serve-site.mjs (JSON store). A store has: list(), get(id), insert(row), update(id, fields),
 * remove(id) and removeReplies(parentId).
 *
 *   GET    /api/comments                  every comment (edit tokens never leave the server)
 *   POST   /api/comments                  { page, x, y, parent?, name, team, body }  ->  { comment, token }
 *   PATCH  /api/comments?id=<id>          { resolved: true|false, by }               ->  { comment }
 *   DELETE /api/comments?id=<id>          header X-Edit-Token (the token returned on POST)
 */
export const TEAMS = ["CUPI", "Toasty"];
const PAGE_RE = /^\d\d-[a-z0-9-]+$/;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const bad = (msg, status = 400) => json({ error: msg }, status);
const clean = (s, max) => (typeof s === "string" ? s.replace(/\u0000/g, "").trim().slice(0, max) : "");
const publicRow = ({ token, ...row }) => ({ ...row, resolved: !!row.resolved });

function randomId(bytes = 16) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function handle(request, store, id) {
  const method = request.method.toUpperCase();
  if (!id && method === "GET") {
    const rows = await store.list();
    return json({ comments: rows.map(publicRow) });
  }
  if (!id && method === "POST") {
    let b;
    try { b = await request.json(); } catch { return bad("Send JSON."); }
    const page = clean(b.page, 80), name = clean(b.name, 60), team = clean(b.team, 20), body = clean(b.body, 2000);
    const parent = b.parent ? clean(b.parent, 64) : null;
    if (!PAGE_RE.test(page)) return bad("Unknown page.");
    if (!name) return bad("Add your name.");
    if (!TEAMS.includes(team)) return bad("Pick a team.");
    if (!body) return bad("Write a comment.");
    let x = null, y = null;
    if (parent) {
      const p = await store.get(parent);
      if (!p || p.parent) return bad("That thread no longer exists.", 404);
    } else {
      x = Number(b.x); y = Number(b.y);
      if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return bad("Click on a page to place the comment.");
    }
    const row = { id: randomId(), page, x, y, parent, name, team, body, created: new Date().toISOString(), resolved: 0, resolved_by: null, token: randomId(24) };
    await store.insert(row);
    return json({ comment: publicRow(row), token: row.token }, 201);
  }
  if (id && method === "PATCH") {
    const row = await store.get(id);
    if (!row) return bad("Not found.", 404);
    let b;
    try { b = await request.json(); } catch { return bad("Send JSON."); }
    if (typeof b.resolved !== "boolean") return bad("Nothing to change.");
    const fields = { resolved: b.resolved ? 1 : 0, resolved_by: b.resolved ? clean(b.by, 60) || null : null };
    await store.update(id, fields);
    return json({ comment: publicRow({ ...row, ...fields }) });
  }
  if (id && method === "DELETE") {
    const row = await store.get(id);
    if (!row) return bad("Not found.", 404);
    if (!row.token || request.headers.get("x-edit-token") !== row.token) return bad("Only the person who wrote this can delete it.", 403);
    await store.remove(id);
    if (!row.parent) await store.removeReplies(id);
    return json({ ok: true });
  }
  return bad("Not allowed.", 405);
}

/** Supabase store, through Supabase's REST API. Table from supabase/schema.sql.
 *  The key is the project's secret key (sb_secret_…), or the legacy service_role key. It stays on the server. */
export function supabaseStore(url, key) {
  const base = `${url.replace(/\/$/, "")}/rest/v1/comments`;
  const headers = { apikey: key, "content-type": "application/json" };
  if (!key.startsWith("sb_")) headers.authorization = `Bearer ${key}`;   // legacy JWT keys also go in Authorization
  const call = async (query, init = {}) => {
    const res = await fetch(`${base}?${query}`, { ...init, headers: { ...headers, ...init.headers } });
    if (!res.ok) throw new Error(`Supabase ${init.method || "GET"} ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return init.method && init.method !== "GET" ? null : res.json();
  };
  const eq = (v) => `eq.${encodeURIComponent(v)}`;
  return {
    list: () => call("select=*&order=created.asc"),
    get: async (id) => (await call(`select=*&id=${eq(id)}&limit=1`))[0] || null,
    insert: (r) => call("", { method: "POST", body: JSON.stringify(r), headers: { prefer: "return=minimal" } }),
    update: (id, f) => call(`id=${eq(id)}`, { method: "PATCH", body: JSON.stringify(f), headers: { prefer: "return=minimal" } }),
    remove: (id) => call(`id=${eq(id)}`, { method: "DELETE" }),
    removeReplies: (id) => call(`parent=${eq(id)}`, { method: "DELETE" }),
  };
}

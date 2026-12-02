/**
 * Password access, shared by the Vercel middleware (middleware.js) and the local server (scripts/serve-site.mjs).
 * Without a valid cookie, every request (pages, files, the comment API) gets the password page.
 * POST /login with the right password sets a cookie for 30 days. The cookie holds a hash of the
 * password, never the password, so changing SITE_PASSWORD signs everyone out.
 * No password set = nobody gets in.
 */
const COOKIE = "cupi_access";
const PUBLIC = new Set(["/assets/logo/svg/cupi-logo-horizontal-fullcolour.svg", "/assets/logo/favicon/favicon.svg", "/favicon.ico"]);

export async function accessToken(password) {
  const data = new TextEncoder().encode("cupi-brand:" + password);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function sameText(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const page = (wrong) => `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>CUPI Brand Guidelines</title>
<link rel="icon" href="/assets/logo/favicon/favicon.svg" type="image/svg+xml">
<style>
*{box-sizing:border-box;margin:0}
body{min-height:100vh;display:grid;place-items:center;padding:24px;background:#012FB2;color:#FFFFFF;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{width:100%;max-width:380px;background:#FFFFFF;color:#000000;border-radius:16px;padding:36px 32px;display:flex;flex-direction:column;gap:20px}
img{height:36px;width:auto;align-self:flex-start}
h1{font-size:26px;line-height:1.15;color:#012FB2}
p{color:#4F535B}
label{display:flex;flex-direction:column;gap:6px;font-weight:600}
input{font:inherit;font-size:16px;padding:12px 14px;border:1px solid #BABEC4;border-radius:10px}
input:focus{outline:3px solid #6388D6;outline-offset:1px;border-color:#012FB2}
button{font:inherit;font-weight:700;padding:12px;border:0;border-radius:10px;background:#012FB2;color:#FFFFFF;cursor:pointer}
button:focus-visible{outline:3px solid #6388D6;outline-offset:2px}
.err{color:#000000;background:#FFE3CA;padding:10px 12px;border-radius:8px}
</style></head><body><main>
<img src="/assets/logo/svg/cupi-logo-horizontal-fullcolour.svg" alt="CUPI">
<div><h1>Brand Guidelines</h1><p>Enter the password to view.</p></div>
${wrong ? '<p class="err" role="alert">That password didn\'t work. Try again.</p>' : ""}
<form method="post" action="/login" style="display:flex;flex-direction:column;gap:14px">
<label>Password<input type="password" name="password" autocomplete="current-password" required autofocus></label>
<button type="submit">View</button>
</form></main></body></html>`;

const html = (body, status = 401) => new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });

/** Returns a Response to send instead, or null to let the request through. */
export async function checkAccess(request, password) {
  const url = new URL(request.url);
  if (PUBLIC.has(url.pathname)) return null;
  const token = password ? await accessToken(password) : null;

  if (url.pathname === "/login" && request.method === "POST") {
    let given = "";
    try { given = String((await request.formData()).get("password") || ""); } catch { /* bad form */ }
    if (token && sameText(await accessToken(given), token)) {
      const secure = url.protocol === "https:" ? "; Secure" : "";
      return new Response(null, { status: 303, headers: {
        location: "/", "set-cookie": `${COOKIE}=${token}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax${secure}` } });
    }
    await new Promise((r) => setTimeout(r, 800));   // slow down guessing
    return html(page(true));
  }

  const cookie = (request.headers.get("cookie") || "").split(/;\s*/).find((c) => c.startsWith(COOKIE + "="));
  const value = cookie ? cookie.slice(COOKIE.length + 1) : "";
  if (token && sameText(value, token)) return null;
  if (url.pathname.startsWith("/api/")) return new Response(JSON.stringify({ error: "Sign in again." }), { status: 401, headers: { "content-type": "application/json" } });
  return html(page(false));
}

export function noIndex(response) {
  const r = new Response(response.body, response);
  r.headers.set("x-robots-tag", "noindex, nofollow");
  return r;
}

/**
 * Password gate (Vercel Routing Middleware). Runs before every request: pages, files, the PDF and the
 * comment API. The password is the SITE_PASSWORD environment variable in Vercel, never in this repo.
 * Logic: api/_lib/access.js (the local preview uses the same file).
 */
import { next } from "@vercel/functions";
import { checkAccess, noIndex } from "./api/_lib/access.js";

export default async function middleware(request) {
  const blocked = await checkAccess(request, process.env.SITE_PASSWORD);
  return blocked ? noIndex(blocked) : next();
}

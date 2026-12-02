# CUPI Brand Guidelines site

Live at **https://cupi.toastymedia.co**. Hosted by Vercel (project `cupi`, Toasty Media's account), with comments stored in Supabase.

**This repo is generated. Don't edit it by hand.**
- **Where it comes from:** Goutham's CUPI brand project. Every change, including fixes from client feedback, is made there, rebuilt, and published here with `npm run site:publish`.
- **Why not edit here:** each publish replaces everything in this repo, so a hand edit gets wiped by the next publish.

## What's in it

| Path | What it is |
|---|---|
| `index.html`, `viewer.js`, `viewer.css` | The viewer:<br>• every page in order, like a PDF<br>• a contents rail<br>• a font option switch<br>• the PDF download<br>• comments |
| `pages/`, `pages.json` | The 52 guideline pages (1920×1080 HTML) and their order |
| `system/`, `assets/` | Tokens, page CSS, fonts, the paper texture, logos and icons |
| `CUPI-Brand-Guidelines-v0.9.pdf` | The PDF behind the download button |
| `middleware.js` | **Password gate.** Runs before every request (pages, files, PDF, API). The logic is in `api/_lib/access.js` |
| `api/comments.js` | **Comment API** (list, add, reply, resolve, delete). The logic is in `api/_lib/comments.js` |
| `supabase/schema.sql` | The comments table. Run it once in Supabase |
| `vercel.json` | Adds `X-Robots-Tag: noindex, nofollow` to everything |
| `package.json` | Declares ES modules, plus `@vercel/functions` for the middleware |

## Password and comments

**The password**
- It's the Vercel environment variable `SITE_PASSWORD`. It is never in this repo.
- Signing in sets a cookie for 30 days. The cookie holds a hash of the password, never the password itself.
- Changing the password signs everyone out.
- If no password is set, nobody gets in.
- Only the logo and favicon load without signing in, because the password screen shows them.

**Comments**
- They're stored in the Supabase table `comments`.
- The site's server code reaches the table with the Supabase secret key, through the `SUPABASE_URL` and `SUPABASE_SECRET_KEY` environment variables. Browsers never see the key.
- Row Level Security is on, and the public keys get no access to the table.

## One-time setup

### 1. Supabase
1. Create a free project at supabase.com. Region: Mumbai (`ap-south-1`).
2. Open **SQL Editor**, then **New query**. Paste in `supabase/schema.sql` and click **Run**.
3. Open **Project Settings**, then **API Keys**. Copy:
   - the **Project URL** (`https://<ref>.supabase.co`)
   - a **secret key** (`sb_secret_…`). The legacy `service_role` key also works.

### 2. Vercel
In project `cupi`, open **Settings**, then **Environment Variables**. Add these three for **Production** and **Preview**:

| Name | Value |
|---|---|
| `SITE_PASSWORD` | The viewing password. Goutham chooses it. |
| `SUPABASE_URL` | The Project URL from Supabase. |
| `SUPABASE_SECRET_KEY` | The secret key from Supabase. Mark it **Sensitive**. |

Vercel only picks up environment variables on the next deploy. Redeploy after adding or changing them, either from Deployments (choose **Redeploy**) or by pushing to `main`.

### 3. Check it
1. **Password screen:** open https://cupi.toastymedia.co in a private window. You should see the password screen.
2. **Wrong password:** it should say "That password didn't work."
3. **Right password:** the guide opens.
4. **Comments:**
   - Press **Comment**, click on a page and post a test.
   - Reload: the comment is still there.
   - Open the thread and choose **Delete**. It's removed.
5. **Locked without signing in:** run these and check the results.
   - `curl -sI https://cupi.toastymedia.co/` returns `401`.
   - `curl -s https://cupi.toastymedia.co/api/comments` returns `{"error":"Sign in again."}`.

## Day to day
- **Publishing:** `npm run site:publish -- --push` from the CUPI brand project. Vercel deploys every push to `main` automatically, in about 30 seconds.
- **Rolling back:** use `git revert <commit>` and push, or promote an older deployment in Vercel.
- **Changing the password:** update `SITE_PASSWORD` in Vercel, then redeploy.
- **Exporting comments:**
  - From the CUPI project: `SITE=https://cupi.toastymedia.co SITE_PASSWORD=… node scripts/pull-comments.mjs`
  - Or from Supabase: open **Table Editor**, then `comments`, then **Export to CSV**.
- **Supabase free plan:** projects pause after a week with no activity. If comments stop loading after a quiet spell, open the project in Supabase and click **Restore**.

## If something's wrong

| What you see | Fix |
|---|---|
| The password screen appears, but no password works | `SITE_PASSWORD` isn't set, or there's been no redeploy since it was set |
| "Comments aren't set up yet." | `SUPABASE_URL` or `SUPABASE_SECRET_KEY` is missing. Add it, then redeploy |
| "Comments couldn't be saved or loaded." | Check Vercel, then Logs, for the `Supabase …` line:<br>• **401:** wrong key<br>• **404 or "relation does not exist":** `schema.sql` hasn't been run<br>• **The project is paused:** click **Restore** in Supabase |
| A push to `main` didn't go live | Look at the commit on GitHub. A red ✗ links to the Vercel error. If there's no ✓ or ✗ at all, Prem redeploys from Vercel |

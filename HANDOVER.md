# CUPI Brand Guidelines site: handover to Goutham

**From:** Prem (Toasty Media) · **Date:** 2 Dec 2026
**Status:** live. From here on, you own the content and changes. Prem doesn't need to be involved for normal edits.

---

## 1. Where everything is

| What | Where |
|---|---|
| Live site | https://cupi.toastymedia.co |
| Backup URL (same site) | https://cupi-seven.vercel.app |
| Code (private repo) | https://github.com/premmuditc/cupi-brand-site |
| Hosting | Vercel project `cupi` on Prem's Vercel account |
| DNS | Namecheap, toastymedia.co: `A cupi → 76.76.21.21` (don't touch) |

## 2. Your access: one step

1. Accept the GitHub invite. It's in your email, or at https://github.com/premmuditc/cupi-brand-site/invitations
2. Clone it:
   ```bash
   git clone https://github.com/premmuditc/cupi-brand-site.git
   cd cupi-brand-site
   ```
3. Open Claude Code in that folder. It reads `CLAUDE.md`, which explains how the site works.

## 3. How to make a change

1. Edit files, e.g. `pages/22-core-colour.html`. To add, remove or reorder pages, also update `pages.json`.
2. Preview: `npx serve .` and open the URL it prints.
3. Publish: commit and push to `main`.
   ```bash
   git add -A && git commit -m "what changed" && git push
   ```
   The GitHub Action "Deploy to Vercel" publishes it in about 30 to 60 seconds. Hard-refresh https://cupi.toastymedia.co to check.

Quick prompt for your Claude Code:
> "In this repo, change X on page Y, preview it locally, then commit and push to main."

To replace the PDF, overwrite `CUPI-Brand-Guidelines-v0.9.pdf`. If you rename it (e.g. v1.0), update the download link in `index.html`.

To drop in a whole new build from your source project, copy your new `dist/` contents over the repo files. Keep `vercel.json` and `CLAUDE.md`. Then commit and push.

## 4. What changed from your original bundle (please read)

Your bundle was set up for Cloudflare Pages with a password gate and a comments database. To keep it simple, the same way venwiz and melento were done, **it's hosted as a plain static site on Vercel**. So:

- **No password.** Anyone with the link can view it and download the PDF. Pages carry `noindex`, so search engines skip them, but the link itself is open.
- **The repo is private.** Only you and Prem can see it.
- **No comments backend.** The Comment button shows "Comments couldn't load". Either ignore it, or ask your Claude to remove the comment UI from `viewer.js`. Collect feedback another way (email, WhatsApp, a doc).
- `functions/`, `schema.sql` and `wrangler.toml` from your bundle are **not** in the repo. They aren't used on Vercel.

If CUPI later needs a password, Vercel's free plan can do it with a small `middleware.js` gate. Your existing `functions/_lib/access.js` logic ports over almost as-is. Ask Prem first, since it's his Vercel account.

## 5. If something goes wrong

| Problem | Fix |
|---|---|
| Push worked but the site didn't change | Hard refresh. Then check the commit on GitHub: a red ✗ next to it means the Vercel deploy failed, and clicking it shows why. |
| Vercel shows a red ✗ "blocked" on your commit | Expected and harmless: Vercel's free plan blocks Git deploys from people outside Prem's account. The **Actions** tab workflow "Deploy to Vercel" deploys it anyway. Check that it shows a green ✓. If it's red, re-run it from the Actions tab, or ping Prem. |
| Broke something | `git revert <commit>` and push. Or ask Prem to hit "Promote" on an older deployment in Vercel. |
| Site down / domain error | Not your side. Ping Prem (DNS is at Namecheap, hosting on Vercel). |

## 6. Rules

- Push to `main` only for changes you're happy to have live. There's no staging. If you want one, use a branch: Vercel builds a preview URL for every branch and doesn't touch the live site.
- No passwords or keys in the repo. Don't edit or print the `VERCEL_DEPLOY_HOOK` secret or `.github/workflows/deploy.yml`: that's what publishes your pushes.
- Keep `vercel.json` (the noindex header).

## 7. Contacts

- **Site content, design, changes:** Goutham (you)
- **Vercel account, domain, DNS, access:** Prem

# CUPI Brand Guidelines site

Live at https://cupi.toastymedia.co (Vercel project `cupi`, owned by Toasty Media / Prem).

## How it works
- Plain static site. No build step, no framework. What's in this repo is exactly what's served.
- `index.html` + `viewer.js` + `viewer.css` = the book viewer. It reads `pages.json` and shows each file in `pages/` (1920×1080 HTML pages) in order.
- `system/` = shared tokens, page CSS, fonts, textures, font options.
- `CUPI-Brand-Guidelines-v0.9.pdf` = the download. Replace it when the PDF changes (keep the filename or update the link in `index.html`).
- `vercel.json` adds `X-Robots-Tag: noindex, nofollow`. Keep it.

## Making a change
1. Edit files directly (e.g. `pages/22-core-colour.html`). To add or reorder pages, update `pages.json` too.
2. Preview locally: `npx serve .` and open the printed URL.
3. Commit and push to `main`. The GitHub Action "Deploy to Vercel" (deploy hook) publishes it in ~30–60 seconds. Check https://cupi.toastymedia.co.

## Notes
- Comments: the viewer has a Comment button, but there is no comments backend on this host, so it shows "Comments couldn't load". Ignore it, or remove the comment UI from `viewer.js`.
- No password: anyone with the link can view. The repo is private.
- Don't push secrets here.

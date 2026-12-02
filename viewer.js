/* CUPI review site: renders pages.json as a scrolling book and runs shared comments against /api/comments.
   All text from people (names, comments) is set with textContent, never as markup. */
{
  const API = "api/comments";
  const FONTS = [["anek-inter", "Option 1"], ["archivo-plex", "Option 2"], ["schibsted-sourceserif", "Option 3"]];
  const store = {
    get(k, d) { try { const v = localStorage.getItem("cupi." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("cupi." + k, JSON.stringify(v)); } catch { /* private mode: fine */ } },
  };
  const state = {
    pages: [], comments: [], open: null, draft: null, filter: "open",
    font: store.get("font", FONTS[0][0]), me: store.get("me", { name: "", team: "" }), tokens: store.get("tokens", {}),
  };
  if (!FONTS.some(([v]) => v === state.font)) state.font = FONTS[0][0];
  const $ = (s, el = document) => el.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const pagesEl = $("#pages"), tocEl = $("#toc"), panel = $("#panel");

  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2600); }
  const when = (iso) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const pageOf = (slug) => state.pages.find((p) => p.slug === slug);
  const threadsOf = (slug) => state.comments.filter((c) => !c.parent && (!slug || c.page === slug));
  const repliesOf = (id) => state.comments.filter((c) => c.parent === id);

  async function api(path, opts = {}) {
    const res = await fetch(path, { credentials: "same-origin", headers: { "content-type": "application/json", ...(opts.headers || {}) }, ...opts });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
    return data;
  }

  /* ---------- Build the book ---------- */
  function fontSeg() {
    const seg = $("#fontSeg");
    seg.replaceChildren(...FONTS.map(([v, label]) => {
      const b = el("button", "", label); b.dataset.v = v; b.setAttribute("aria-pressed", String(v === state.font));
      b.title = { "anek-inter": "Anek Latin + Inter", "archivo-plex": "Archivo SemiExpanded + IBM Plex Sans", "schibsted-sourceserif": "Schibsted Grotesk + Source Serif 4" }[v];
      b.onclick = () => { state.font = v; store.set("font", v); fontSeg(); document.querySelectorAll(".sheet iframe[src]").forEach(loadFrame); };
      return b;
    }));
  }
  const frameSrc = (slug) => `pages/${slug}.html?font=${encodeURIComponent(state.font)}`;
  function loadFrame(f) { f.src = frameSrc(f.dataset.slug); }

  function buildToc() {
    const out = [];
    let group = null;
    for (const p of state.pages) {
      if (p.group !== group) { group = p.group; out.push(el("h3", "", group)); }
      const a = el("a"); a.href = `#page-${p.num}`; a.dataset.slug = p.slug;
      a.append(el("i", "", p.num), el("span", "", p.title), el("b"));
      a.onclick = () => document.body.classList.remove("toc-open");
      out.push(a);
    }
    tocEl.replaceChildren(...out);
  }

  function buildPages() {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { const f = $("iframe", e.target); if (!f.src) loadFrame(f); }
    }, { rootMargin: "1600px 0px" });
    const current = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) {
        tocEl.querySelectorAll("a").forEach((a) => a.setAttribute("aria-current", String(a.dataset.slug === e.target.dataset.slug)));
      }
    }, { rootMargin: "-45% 0px -50% 0px" });
    pagesEl.replaceChildren(...state.pages.map((p) => {
      const s = el("section", "sheet"); s.id = `page-${p.num}`; s.dataset.slug = p.slug;
      const frame = el("div", "sheet__frame");
      const f = el("iframe"); f.dataset.slug = p.slug; f.title = `${p.num} ${p.title}`; f.setAttribute("scrolling", "no"); f.tabIndex = -1;
      const layer = el("div", "sheet__layer");
      layer.addEventListener("click", (ev) => onLayerClick(ev, p, layer));
      frame.append(f, layer);
      const label = el("div", "sheet__label"); label.append(el("span", "", `${p.num} · ${p.title}`), el("span", "", p.group));
      s.append(frame, label);
      io.observe(s); current.observe(s);
      return s;
    }));
    const fit = () => document.querySelectorAll(".sheet__frame").forEach((fr) => { $("iframe", fr).style.transform = `scale(${fr.clientWidth / 1920})`; });
    new ResizeObserver(fit).observe(pagesEl);
    fit();
  }

  /* ---------- Pins and popovers ---------- */
  function renderPins() {
    document.querySelectorAll(".sheet").forEach((s) => {
      const layer = $(".sheet__layer", s);
      layer.querySelectorAll(".pin").forEach((n) => n.remove());
      threadsOf(s.dataset.slug).forEach((c, i) => {
        if (c.resolved && state.filter === "open" && state.open !== c.id) return;
        const pin = el("button", "pin" + (c.team === "CUPI" ? " pin--cupi" : "") + (c.resolved ? " pin--resolved" : ""), String(i + 1));
        pin.style.left = c.x * 100 + "%"; pin.style.top = c.y * 100 + "%";
        pin.setAttribute("aria-label", `Comment by ${c.name}`);
        pin.onclick = (ev) => { ev.stopPropagation(); openThread(c.id); };
        layer.append(pin);
      });
      if (state.draft && state.draft.slug === s.dataset.slug) {
        const d = el("div", "pin pin--draft", "+"); d.style.left = state.draft.x * 100 + "%"; d.style.top = state.draft.y * 100 + "%"; layer.append(d);
      }
    });
    const counts = {};
    threadsOf().filter((c) => !c.resolved).forEach((c) => { counts[c.page] = (counts[c.page] || 0) + 1; });
    tocEl.querySelectorAll("a").forEach((a) => { $("b", a).textContent = counts[a.dataset.slug] ? String(counts[a.dataset.slug]) : ""; });
    $("#openCount").textContent = String(threadsOf().filter((c) => !c.resolved).length);
  }

  function closePop() { document.querySelectorAll(".pop").forEach((p) => p.remove()); state.open = null; state.draft = null; renderPins(); }

  function placePop(pop, slug, x, y) {
    const layer = $(`.sheet[data-slug="${slug}"] .sheet__layer`);
    layer.append(pop);
    const W = layer.clientWidth, H = layer.clientHeight, w = pop.offsetWidth, h = pop.offsetHeight;
    let left = x * W + 20, top = y * H - 20;
    if (left + w > W - 8) left = x * W - w - 20;
    left = Math.max(8, Math.min(left, W - w - 8));
    top = Math.max(8, Math.min(top, H - h - 8));
    pop.style.left = left + "px"; pop.style.top = top + "px";
    pop.addEventListener("click", (e) => e.stopPropagation());
  }

  function identityFields() {
    if (state.me.name && state.me.team) return null;
    const wrap = el("div", "pop__id");
    const name = el("input"); name.placeholder = "Your name"; name.maxLength = 60; name.value = state.me.name || ""; name.required = true;
    const team = el("select");
    team.append(new Option("Team", ""), new Option("CUPI", "CUPI"), new Option("Toasty", "Toasty"));
    team.value = state.me.team || "";
    wrap.append(name, team);
    wrap.read = () => {
      const n = name.value.trim(), t = team.value;
      if (!n) { name.focus(); toast("Add your name first."); return false; }
      if (!t) { team.focus(); toast("Pick your team."); return false; }
      state.me = { name: n, team: t }; store.set("me", state.me); renderMe(); return true;
    };
    return wrap;
  }

  function composer(placeholder, label, onSend) {
    const box = el("div"); box.style.display = "contents";
    const id = identityFields();
    const ta = el("textarea"); ta.placeholder = placeholder; ta.maxLength = 2000;
    const row = el("div", "pop__row");
    const cancel = el("button", "link", "Cancel"); cancel.type = "button"; cancel.onclick = closePop;
    const send = el("button", "btn", label); send.type = "button";
    send.onclick = async () => {
      if (id && !id.read()) return;
      const body = ta.value.trim(); if (!body) { ta.focus(); return; }
      send.disabled = true;
      try { await onSend(body); } catch (e) { toast(e.message); send.disabled = false; }
    };
    ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send.click(); });
    row.append(cancel, send);
    if (id) box.append(id);
    box.append(ta, row);
    setTimeout(() => (id && !state.me.name ? $("input", id) : ta).focus(), 0);
    return box;
  }

  function onLayerClick(ev, p, layer) {
    if (!document.body.classList.contains("commenting")) return;
    if (ev.target !== layer) return;
    const r = layer.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), y = Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height));
    closePop();
    state.draft = { slug: p.slug, x, y };
    renderPins();
    const pop = el("div", "pop");
    pop.append(composer(`Comment on page ${p.num}`, "Post", async (body) => {
      const { comment, token } = await api(API, { method: "POST", body: JSON.stringify({ page: p.slug, x, y, name: state.me.name, team: state.me.team, body }) });
      state.tokens[comment.id] = token; store.set("tokens", state.tokens);
      state.comments.push(comment); state.draft = null;
      openThread(comment.id); renderPanel(); toast("Comment posted.");
    }));
    placePop(pop, p.slug, x, y);
  }

  function message(c) {
    const m = el("div", "msg");
    const who = el("div", "msg__who");
    who.append(el("b", "", c.name), el("em", "tag" + (c.team === "CUPI" ? " tag--cupi" : ""), c.team), el("span", "", when(c.created)));
    if (state.tokens[c.id]) {
      const del = el("button", "msg__del", "Delete");
      del.onclick = async () => {
        try {
          await api(`${API}?id=${encodeURIComponent(c.id)}`, { method: "DELETE", headers: { "x-edit-token": state.tokens[c.id] } });
          state.comments = state.comments.filter((x) => x.id !== c.id && x.parent !== c.id);
          delete state.tokens[c.id]; store.set("tokens", state.tokens);
          if (c.parent) openThread(c.parent); else closePop();
          renderPanel(); renderPins(); toast("Deleted.");
        } catch (e) { toast(e.message); }
      };
      who.append(del);
    }
    m.append(who, el("p", "msg__body", c.body));
    return m;
  }

  function openThread(id) {
    const c = state.comments.find((x) => x.id === id); if (!c) return;
    document.querySelectorAll(".pop").forEach((p) => p.remove());
    state.draft = null; state.open = id; renderPins();
    const pop = el("div", "pop");
    const msgs = el("div", "pop__msgs");
    msgs.append(message(c), ...repliesOf(id).map(message));
    const state_ = el("div", "pop__row");
    const resolve = el("button", "link", c.resolved ? "Reopen" : "Resolve");
    resolve.onclick = async () => {
      const by = state.me.name || "";
      try {
        const { comment } = await api(`${API}?id=${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ resolved: !c.resolved, by }) });
        Object.assign(c, comment); openThread(id); renderPanel(); toast(comment.resolved ? "Resolved." : "Reopened.");
      } catch (e) { toast(e.message); }
    };
    if (c.resolved) state_.append(el("span", "pop__resolved", `Resolved${c.resolved_by ? " by " + c.resolved_by : ""}`));
    state_.append(resolve);
    pop.append(msgs, state_, composer("Reply", "Reply", async (body) => {
      const { comment, token } = await api(API, { method: "POST", body: JSON.stringify({ page: c.page, parent: id, name: state.me.name, team: state.me.team, body }) });
      state.tokens[comment.id] = token; store.set("tokens", state.tokens);
      state.comments.push(comment); openThread(id); renderPanel();
    }));
    placePop(pop, c.page, c.x, c.y);
  }

  /* ---------- Comments panel ---------- */
  function renderMe() {
    const line = $("#meLine"); line.replaceChildren();
    if (state.me.name) {
      line.append(`Commenting as ${state.me.name} (${state.me.team}) · `);
      const change = el("button", "link", "Change"); change.onclick = () => { state.me = { name: "", team: "" }; store.set("me", state.me); renderMe(); };
      line.append(change);
    } else line.textContent = "You'll be asked for your name the first time you comment.";
  }

  function renderPanel() {
    const list = $("#threads");
    const show = threadsOf().filter((c) => state.filter === "all" || (state.filter === "open" ? !c.resolved : c.resolved));
    if (!show.length) { list.replaceChildren(el("li", "empty", state.filter === "resolved" ? "No resolved comments yet." : "No open comments. Turn on Comment and click a page to add one.")); return; }
    const out = []; let last = null;
    show.sort((a, b) => a.page.localeCompare(b.page) || a.created.localeCompare(b.created)).forEach((c) => {
      if (c.page !== last) { last = c.page; const p = pageOf(c.page); out.push(el("h4", "", p ? `${p.num} · ${p.title}` : c.page)); }
      const li = el("li"); const b = el("button", "thread");
      const who = el("div", "msg__who"); who.append(el("b", "", c.name), el("em", "tag" + (c.team === "CUPI" ? " tag--cupi" : ""), c.team), el("span", "", when(c.created)));
      const n = repliesOf(c.id).length;
      b.append(who, el("p", "", c.body), el("small", "", (n ? `${n} repl${n === 1 ? "y" : "ies"}` : "No replies") + (c.resolved ? " · resolved" : "")));
      b.onclick = () => {
        const s = document.querySelector(`.sheet[data-slug="${c.page}"]`);
        s.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => openThread(c.id), 450);
        if (window.innerWidth <= 1100) togglePanel(false);
      };
      li.append(b); out.push(li);
    });
    list.replaceChildren(...out);
  }

  function togglePanel(open) {
    panel.hidden = !open; document.body.classList.toggle("panel-open", open);
    $("#panelBtn").setAttribute("aria-expanded", String(open));
    if (open) renderPanel();
    document.querySelectorAll(".sheet__frame").forEach((fr) => { $("iframe", fr).style.transform = `scale(${fr.clientWidth / 1920})`; });
  }

  function setMode(on) {
    document.body.classList.toggle("commenting", on);
    $("#modeBtn").setAttribute("aria-pressed", String(on));
    $("#modeHint").hidden = !on;
    if (!on) closePop();
  }

  async function refresh(quiet) {
    try {
      const { comments } = await api(API);
      state.comments = comments; renderPins(); if (!panel.hidden) renderPanel();
    } catch (e) { if (!quiet) toast("Comments couldn't load. Check your connection."); }
  }

  /* ---------- Wire up ---------- */
  $("#modeBtn").onclick = () => setMode(!document.body.classList.contains("commenting"));
  $("#panelBtn").onclick = () => togglePanel(panel.hidden);
  $("#panelClose").onclick = () => togglePanel(false);
  $("#menuBtn").onclick = () => { const o = !document.body.classList.contains("toc-open"); document.body.classList.toggle("toc-open", o); $("#menuBtn").setAttribute("aria-expanded", String(o)); };
  $("#filterSeg").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    state.filter = b.dataset.v; $("#filterSeg").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderPanel(); renderPins();
  };
  document.addEventListener("click", (e) => { if (!e.target.closest(".pop, .pin, .sheet__layer, .panel")) closePop(); });
  addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea, select")) { if (e.key === "Escape") closePop(); return; }
    if (e.key === "Escape") { closePop(); setMode(false); }
    else if (e.key.toLowerCase() === "c" && !e.metaKey && !e.ctrlKey) setMode(!document.body.classList.contains("commenting"));
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(true); });
  setInterval(() => { if (!document.hidden && !document.querySelector(".pop textarea:focus")) refresh(true); }, 20000);

  fetch("pages.json").then((r) => r.json()).then((data) => {
    state.pages = data.pages;
    $("#version").textContent = data.version;
    $("#pdfLink").href = data.pdf;
    document.title = `CUPI Brand Guidelines ${data.version}`;
    fontSeg(); buildToc(); buildPages(); renderMe(); renderPins(); refresh();
    if (location.hash) setTimeout(() => document.querySelector(location.hash)?.scrollIntoView(), 50);
  });
}

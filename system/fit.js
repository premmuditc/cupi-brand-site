/* CUPI · fit text (loaded on every page).
   1. Titles (.title, .opener__name, .cover__title) keep their full size unless a word would spill out of
      its column; only then they shrink, just enough to fit. Keeps "titles stay big" safe in every font option.
   2. <span data-fit> (the tagline) is sized so the text spans exactly the width CSS gives it.
   Sets <html data-fit="done"> when finished; scripts/render.mjs waits for it. */
(function () {
  var html = document.documentElement;
  html.setAttribute("data-fit", "pending");
  function shrinkToFit(el) {
    var size = parseFloat(getComputedStyle(el).fontSize), min = size * 0.5;
    while (el.scrollWidth > el.clientWidth + 1 && size > min) { size -= 2; el.style.fontSize = size + "px"; }
  }
  function spanWidth(el) {
    var target = el.getBoundingClientRect().width;
    el.style.display = "inline-block"; el.style.width = "auto"; el.style.fontSize = "100px";
    var natural = el.getBoundingClientRect().width;
    el.style.fontSize = (100 * target / natural) + "px";
    el.style.width = target + "px";
  }
  function fit() {
    document.querySelectorAll(".title, .opener__name, .cover__title").forEach(shrinkToFit);
    document.querySelectorAll("[data-fit]").forEach(spanWidth);
    html.setAttribute("data-fit", "done");
  }
  function go() { document.fonts.ready.then(fit); }
  if (document.readyState === "complete") go(); else window.addEventListener("load", go);
})();

/* CUPI · page options
   ?font=<name> loads system/fonts/options/<name>.css, which only overrides the
   --font-* tokens, so every page can be previewed in a candidate pairing (Phase 2).
   Inter (tokens.css) is the default. Nothing else is switchable: the page system is locked.
   iframe[data-src] gets its src here, carrying the same ?font= option. */
(function () {
  var font = new URLSearchParams(location.search).get("font");
  if (font && /^[a-z0-9-]+$/.test(font) && font !== "inter") {
    var me = document.currentScript && document.currentScript.src;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("fonts/options/" + font + ".css", me || location.href).href;
    document.head.appendChild(link);
    document.documentElement.setAttribute("data-font", font);
  }
  // Embedded examples (letterhead, card, signature) load from data-src so they follow the same font option.
  document.addEventListener("DOMContentLoaded", function () {
    var frames = document.querySelectorAll("iframe[data-src]");
    for (var i = 0; i < frames.length; i++) {
      frames[i].src = frames[i].getAttribute("data-src") + (font ? "?font=" + encodeURIComponent(font) : "");
    }
  });
})();

/*!
 * Offramp panel launcher (v2). One line on any page:
 *   <script src="https://offrampgold.com/embed/ask.js"
 *           data-brand="goldbuyer"     (offramp | goldbuyer | goldvsbitcoin)
 *           data-mode="launcher"       (launcher | manual)
 *           data-nudge="off"           (optional: button only, never a nudge)
 *           async></script>
 *
 * What it does
 *   - A small button, bottom right. It never covers the page on arrival.
 *   - Click: a corner panel (a bottom sheet on phones) that loads
 *     offrampgold.com/panel in an iframe. The iframe is created on first
 *     open, so pages that never open it load nothing extra.
 *   - At most one nudge a week, at a useful moment (after a calculator is
 *     used, deep into a buyer page, or a desktop exit). Dismiss it and it
 *     stays away for 90 days. goldvsbitcoin.org never nudges.
 *   - window.AskOfframp.open(view) / .close() / .setHidden(bool) for hosts.
 * Zero dependencies. Styles are injected once and prefixed.
 */
(function () {
  "use strict";
  if (window.__offrampPanel) return;
  window.__offrampPanel = true;

  var script = document.currentScript;
  var attr = function (n) { return (script && script.getAttribute(n)) || ""; };

  var BRAND = attr("data-brand").toLowerCase();
  if (BRAND === "gvb") BRAND = "goldvsbitcoin";
  if (BRAND !== "goldbuyer" && BRAND !== "goldvsbitcoin") BRAND = "offramp";
  var MODE = attr("data-mode") || "launcher";
  var NUDGE_OK = attr("data-nudge") !== "off" && BRAND !== "goldvsbitcoin";

  var host = window.location.hostname;
  var ORIGIN = host === "localhost" || host === "127.0.0.1" ? window.location.origin : "https://offrampgold.com";

  var LABEL = {
    offramp: ["What's yours worth?", "Photo, call or text"],
    goldbuyer: ["Check an offer", "Know the number first"],
    goldvsbitcoin: ["Ask a question", "Gold, silver, bitcoin"],
  }[BRAND];
  var NUDGE = {
    calc: ["Got the piece in hand? A photo of the stamp gets you a closer number.", "value"],
    buyer: ["Already have an offer? See what share of the gold it is.", "offer"],
    exit: BRAND === "goldbuyer"
      ? ["Before you go: check any offer against today's gold price.", "offer"]
      : ["Before you go: see what your gold is worth today. No email needed.", "value"],
  };

  var P = "ofp";
  var Z = 2147483000;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phone = function () { return window.innerWidth <= 700; };

  var css = [
    "." + P + "-btn{position:fixed;right:20px;bottom:20px;z-index:" + Z + ";box-sizing:border-box;display:block;margin:0;padding:11px 20px;min-height:52px;border:0;border-radius:9999px;background:#0E1A2B;color:#fff;text-align:left;cursor:pointer;box-shadow:0 12px 16px -4px rgba(16,24,40,.18),0 4px 6px -2px rgba(16,24,40,.08);font:600 15px/1.25 Inter,system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;letter-spacing:0}",
    "." + P + "-btn small{display:block;font-weight:400;font-size:12.5px;color:#BFC4CC}",
    "." + P + "-btn:hover{background:#25364D}",
    "." + P + "-btn:focus-visible,." + P + "-nudge button:focus-visible{outline:3px solid #9CBAD2;outline-offset:2px}",
    "." + P + "-wrap{position:fixed;right:20px;bottom:20px;z-index:" + (Z + 2) + ";width:392px;max-width:calc(100vw - 24px);height:640px;max-height:calc(100vh - 40px);max-height:calc(100dvh - 40px);border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 24px 48px -12px rgba(16,24,40,.32),0 0 0 1px rgba(16,24,40,.08)}",
    "." + P + "-wrap iframe{display:block;width:100%;height:100%;border:0}",
    "." + P + "-scrim{display:none;position:fixed;inset:0;z-index:" + (Z + 1) + ";background:rgba(14,26,43,.5)}",
    "." + P + "-nudge{position:fixed;right:20px;bottom:84px;z-index:" + Z + ";box-sizing:border-box;width:280px;max-width:calc(100vw - 40px);padding:14px 40px 14px 16px;border-radius:12px;background:#fff;color:#181D27;box-shadow:0 12px 16px -4px rgba(16,24,40,.14),0 0 0 1px rgba(16,24,40,.1);font:400 14px/1.45 Inter,system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;cursor:pointer}",
    "." + P + "-nudge button{position:absolute;top:2px;right:2px;width:40px;height:40px;border:0;background:none;color:#717680;font-size:20px;line-height:1;cursor:pointer}",
    "[hidden]." + P + "-btn,[hidden]." + P + "-wrap,[hidden]." + P + "-nudge{display:none}",
    "@media(max-width:700px){." + P + "-wrap{left:0;right:0;bottom:0;width:100%;max-width:none;height:88vh;height:88dvh;max-height:none;border-radius:16px 16px 0 0}." + P + "-scrim." + P + "-on{display:block}." + P + "-btn{right:14px;bottom:14px}." + P + "-nudge{right:14px;bottom:78px}}",
    "@media print{." + P + "-btn,." + P + "-wrap,." + P + "-nudge,." + P + "-scrim{display:none!important}}",
    calm ? "" : "." + P + "-wrap,." + P + "-nudge{animation:" + P + "-in .2s ease-out}@keyframes " + P + "-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}",
  ].join("");
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var btn = null, wrap = null, frame = null, scrim = null, nudgeEl = null;
  var open = false, hidden = false, opened = false;

  function show() {
    if (btn) btn.hidden = hidden || open || MODE === "manual";
    if (wrap) wrap.hidden = !open;
    if (scrim) scrim.className = P + "-scrim" + (open ? " " + P + "-on" : "");
  }

  function openPanel(view) {
    dropNudge();
    var v = typeof view === "string" && /^(value|offer|ask|contact|book)$/.test(view) ? view : "";
    if (!wrap) {
      scrim = document.createElement("div");
      scrim.addEventListener("click", closePanel);
      wrap = document.createElement("div");
      wrap.className = P + "-wrap";
      wrap.setAttribute("role", "dialog");
      wrap.setAttribute("aria-label", "Offramp: gold valuation and questions");
      frame = document.createElement("iframe");
      frame.title = "Offramp panel";
      frame.setAttribute("allow", "camera");
      frame.src = ORIGIN + "/panel?brand=" + BRAND + "&page=" + encodeURIComponent(window.location.pathname.slice(0, 120)) + (v ? "&view=" + v : "");
      frame.addEventListener("load", function () { if (open) frame.focus(); });
      wrap.appendChild(frame);
      document.body.appendChild(scrim);
      document.body.appendChild(wrap);
    } else if (v && !open) {
      // Reopened from a nudge or a page button that asks for a specific step.
      frame.src = frame.src.replace(/&view=\w+/, "") + "&view=" + v;
    }
    open = true;
    opened = true;
    show();
    try { frame.focus(); } catch (e) {}
  }

  function closePanel() {
    if (!open) return;
    open = false;
    show();
    if (btn && !btn.hidden) btn.focus();
  }

  // Messages from the panel. Only our own iframe, only our origin.
  window.addEventListener("message", function (e) {
    if (e.origin !== ORIGIN || !frame || e.source !== frame.contentWindow) return;
    var d = e.data || {};
    if (d.source !== "offramp-panel") return;
    if (d.type === "close") closePanel();
    if (d.type === "go" && d.to === "consult") window.location.assign("/consult");
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) closePanel(); });

  /* ── the one nudge ── */
  var WEEK = 7 * 864e5, QUIET = 90 * 864e5;
  function memory() {
    try { return JSON.parse(localStorage.getItem("offramp_panel") || "{}") || {}; } catch (e) { return {}; }
  }
  function remember(patch) {
    try {
      var m = memory();
      for (var k in patch) m[k] = patch[k];
      localStorage.setItem("offramp_panel", JSON.stringify(m));
    } catch (e) {}
  }
  function dropNudge() {
    if (nudgeEl) { nudgeEl.remove(); nudgeEl = null; }
  }
  function nudge(kind) {
    if (!NUDGE_OK || hidden || open || opened || nudgeEl || MODE === "manual") return;
    var m = memory(), now = Date.now();
    if ((m.shown && now - m.shown < WEEK) || (m.dismissed && now - m.dismissed < QUIET)) return;
    var n = NUDGE[kind];
    nudgeEl = document.createElement("div");
    nudgeEl.className = P + "-nudge";
    nudgeEl.setAttribute("role", "status");
    nudgeEl.textContent = n[0];
    var x = document.createElement("button");
    x.type = "button";
    x.setAttribute("aria-label", "Dismiss");
    x.textContent = "\u00d7";
    x.addEventListener("click", function (e) { e.stopPropagation(); remember({ dismissed: Date.now() }); dropNudge(); });
    nudgeEl.appendChild(x);
    nudgeEl.addEventListener("click", function () { openPanel(n[1]); });
    document.body.appendChild(nudgeEl);
    remember({ shown: now });
  }

  function watch() {
    if (!NUDGE_OK) return;
    var path = window.location.pathname;
    // After a calculator is used: a few quiet seconds after the last input.
    var timer = null;
    document.addEventListener("input", function (e) {
      if (!/calculator|\/prices\/|gold-price/.test(window.location.pathname)) return;
      if (e.target && e.target.closest && e.target.closest("." + P + "-wrap")) return;
      clearTimeout(timer);
      timer = setTimeout(function () { nudge("calc"); }, 4000);
    }, true);
    // Deep into a buyer comparison page.
    if (BRAND === "goldbuyer" && /^\/(states|metros|reviews)\//.test(path)) {
      var onScroll = function () {
        var d = document.documentElement;
        if ((window.scrollY + window.innerHeight) / d.scrollHeight > 0.6) {
          window.removeEventListener("scroll", onScroll);
          nudge("buyer");
        }
      };
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    // Desktop exit: the pointer leaves through the top of the window.
    var arrived = Date.now();
    document.addEventListener("mouseout", function (e) {
      if (phone() || e.relatedTarget || e.clientY > 0 || Date.now() - arrived < 15000) return;
      nudge("exit");
    });
  }

  function mount() {
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = P + "-btn";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.appendChild(document.createTextNode(LABEL[0]));
    var sub = document.createElement("small");
    sub.textContent = LABEL[1];
    btn.appendChild(sub);
    btn.addEventListener("click", function () { openPanel(); });
    document.body.appendChild(btn);
    show();
    watch();
  }

  window.AskOfframp = {
    open: openPanel,
    close: closePanel,
    setHidden: function (h) { hidden = !!h; if (hidden) { dropNudge(); if (open) { open = false; } } show(); },
  };

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();

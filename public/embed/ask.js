/*!
 * Offramp panel launcher (v4). One line on any page:
 *   <script src="https://offrampgold.com/embed/ask.js"
 *           data-brand="goldbuyer"     (offramp | goldbuyer | goldvsbitcoin)
 *           data-mode="launcher"       (launcher | manual)
 *           data-nudge="off"           (optional: button only, never a nudge)
 *           async></script>
 *
 *           data-phone="off"           (optional: the site has its own phone bar,
 *                                       so no floating button on phones)
 *
 * What it does
 *   - A small button, bottom right, once the visitor has scrolled past the
 *     first screen. It never covers the page on arrival.
 *   - Click: "Talk with a live person" beside the estimate, the offer check
 *     and the chat. A centered window on a computer or tablet, a sheet from the bottom on a
 *     phone. It loads offrampgold.com/panel in an iframe created on first
 *     open, so pages that never open it load nothing extra.
 *   - At most one nudge a week, at a useful moment (after a calculator is
 *     used, or deep into a buyer page). Never on arrival or exit. Dismiss it and it
 *     stays away for 90 days. goldvsbitcoin.org never nudges.
 *   - window.AskOfframp.open(view, {karat, mark, photo}) / .close() / .setHidden(bool) for hosts.
 *   - On phones the open sheet locks the page behind it, clears the home
 *     indicator, and shrinks to the space above the keyboard.
 *   - Tells the host page what happened with a DOM event, "offramp-panel",
 *     whose detail is { event, props }. The launcher itself sends nothing
 *     anywhere; a host that wants the numbers listens and records them.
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

  var PHONE_OFF = attr("data-phone") === "off";

  var LABEL = {
    offramp: ["Talk with a live person", "Or estimate a piece"],
    goldbuyer: ["Check an offer", "Or talk with a person"],
    goldvsbitcoin: ["Ask a question", "Answers with their sources"],
  }[BRAND];
  // ground, hover, text on it, paper, line
  var SKIN = {
    offramp: ["#5A1F24", "#74282F", "#fff", "#F8F5EE", "#D9CFBD", "#1D1B18"],
    goldbuyer: ["#1F4A3A", "#2B6350", "#fff", "#F6F7F3", "#CDD4C8", "#17201C"],
    goldvsbitcoin: ["#1E3556", "#2C4B78", "#fff", "#FAFAF7", "#D3D6DA", "#14181F"],
  }[BRAND];
  var NUDGE = {
    calc: ["Got the piece in hand? A photo of the stamp gets you a closer number.", "value"],
    buyer: ["Already have an offer? See what share of the gold it is.", "offer"],
  };

  var P = "ofp";
  var Z = 2147483000;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var FONT = "Inter,system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  var css = [
    "." + P + "-btn{position:fixed;right:24px;bottom:24px;z-index:" + Z + ";box-sizing:border-box;display:block;margin:0;padding:11px 20px;min-height:54px;border:0;border-radius:2px;background:" + SKIN[0] + ";color:" + SKIN[2] + ";text-align:left;cursor:pointer;box-shadow:0 10px 24px -8px rgba(20,18,15,.38);font:500 15.5px/1.3 " + FONT + ";letter-spacing:0}",
    "." + P + "-btn small{display:block;font-weight:400;font-size:13px;color:rgba(255,255,255,.82)}",
    "." + P + "-btn:hover{background:" + SKIN[1] + "}",
    "." + P + "-btn:focus-visible,." + P + "-nudge button:focus-visible{outline:2px solid " + SKIN[0] + ";outline-offset:3px}",
    "." + P + "-wrap{position:fixed;inset:0;margin:auto;z-index:" + (Z + 2) + ";width:min(960px,calc(100vw - 48px));height:min(680px,calc(100vh - 48px));height:min(680px,calc(100dvh - 48px));border-radius:2px;overflow:hidden;background:" + SKIN[3] + ";box-shadow:0 40px 90px -24px rgba(20,18,15,.6)}",
    "." + P + "-wrap iframe{display:block;width:100%;height:100%;border:0;background:" + SKIN[3] + "}",
    "." + P + "-scrim{display:none;position:fixed;inset:0;z-index:" + (Z + 1) + ";background:rgba(29,27,24,.62)}",
    "." + P + "-scrim." + P + "-on{display:block}",
    "." + P + "-nudge{position:fixed;right:24px;bottom:92px;z-index:" + Z + ";box-sizing:border-box;width:290px;max-width:calc(100vw - 40px);padding:15px 44px 15px 17px;border:1px solid " + SKIN[4] + ";border-radius:2px;background:" + SKIN[3] + ";color:" + SKIN[5] + ";box-shadow:0 10px 24px -10px rgba(20,18,15,.3);font:400 15px/1.45 " + FONT + ";cursor:pointer}",
    "." + P + "-nudge button{position:absolute;top:0;right:0;width:44px;height:44px;border:0;background:none;color:inherit;font-size:20px;line-height:1;cursor:pointer}",
    "[hidden]." + P + "-btn,[hidden]." + P + "-wrap,[hidden]." + P + "-nudge{display:none}",
    "@media(max-width:767px){." + P + "-wrap{inset:auto 0 0 0;margin:0;box-sizing:border-box;width:100%;height:92vh;height:92dvh;padding-bottom:env(safe-area-inset-bottom)}." + P + "-btn{right:14px;bottom:calc(14px + env(safe-area-inset-bottom));min-height:48px;padding:13px 18px}." + P + "-btn small{display:none}." + P + "-nudge{right:14px;bottom:calc(74px + env(safe-area-inset-bottom))}}",
    "@media print{." + P + "-btn,." + P + "-wrap,." + P + "-nudge,." + P + "-scrim{display:none!important}}",
    calm ? "" : "." + P + "-wrap,." + P + "-nudge{animation:" + P + "-in .22s ease-out}." + P + "-scrim{animation:" + P + "-fade .22s ease-out}@keyframes " + P + "-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes " + P + "-fade{from{opacity:0}to{opacity:1}}",
  ].join("");
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var btn = null, wrap = null, frame = null, scrim = null, nudgeEl = null;
  var open = false, hidden = false, opened = false;
  var openedAt = 0, sentPath = "", lockedOverflow = null;
  var from = null; // what to give the focus back to
  // The first screen belongs to the page: the button appears once the visitor
  // has scrolled a little, so it never sits on the page's own buttons.
  var revealed = true;
  var phone = function () { return window.matchMedia && window.matchMedia("(max-width:767px)").matches; };

  /** Tell the host page what happened. No names, no typed text: only which step and where. */
  function say(event, props) {
    try {
      var detail = { event: event, props: props || {} };
      detail.props.site = BRAND;
      detail.props.page = window.location.pathname.slice(0, 120);
      window.dispatchEvent(new CustomEvent("offramp-panel", { detail: detail }));
    } catch (e) {}
  }
  function post(msg) {
    try { msg.source = "offramp-launcher"; frame.contentWindow.postMessage(msg, ORIGIN); } catch (e) {}
  }

  /* While the panel is open the page behind it doesn't scroll or take the
     focus. On a phone the sheet stays inside what the keyboard leaves. */
  function lock(on) {
    var el = document.documentElement;
    var kids = document.body.children;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i] === wrap || kids[i] === scrim || /^(SCRIPT|STYLE|LINK)$/.test(kids[i].tagName)) continue;
      if (on && !kids[i].inert) { kids[i].inert = true; kids[i].setAttribute("data-ofp-inert", ""); }
      else if (!on && kids[i].hasAttribute("data-ofp-inert")) { kids[i].inert = false; kids[i].removeAttribute("data-ofp-inert"); }
    }
    if (on) {
      if (lockedOverflow === null) lockedOverflow = el.style.overflow;
      el.style.overflow = "hidden";
    } else if (lockedOverflow !== null) {
      el.style.overflow = lockedOverflow;
      lockedOverflow = null;
    }
  }
  function fit() {
    if (!wrap) return;
    var vv = window.visualViewport;
    if (!open || !phone() || !vv) { wrap.style.height = ""; wrap.style.bottom = ""; return; }
    var hiddenBelow = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    // Not while the page is pinch-zoomed: the visible area shrinks then too, with no keyboard.
    if (hiddenBelow > 80 && Math.abs((vv.scale || 1) - 1) < 0.01) {
      // Keyboard is up: use everything that is still visible.
      wrap.style.bottom = hiddenBelow + "px";
      wrap.style.height = Math.round(vv.height) + "px";
    } else {
      wrap.style.height = "";
      wrap.style.bottom = "";
    }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", fit);
    window.visualViewport.addEventListener("scroll", fit);
  }

  function show() {
    if (btn) btn.hidden = hidden || open || MODE === "manual" || !revealed || (PHONE_OFF && phone());
    if (wrap) wrap.hidden = !open;
    if (scrim) scrim.className = P + "-scrim" + (open ? " " + P + "-on" : "");
  }

  /** What was already picked on the page: a karat, a kind of mark, or "start with a photo". */
  function picked(o) {
    var r = {};
    if (o && typeof o === "object") {
      if (/^(10k|14k|18k|22k|24k|not-sure)$/.test(o.karat || "")) r.karat = o.karat;
      if (o.mark === "other" || o.mark === "plated") r.mark = o.mark;
      if (o.photo === true) r.photo = true;
    }
    return r;
  }

  function openPanel(view, via, options) {
    dropNudge();
    if (!open) from = document.activeElement;
    var path = window.location.pathname.slice(0, 120);
    var v = typeof view === "string" && /^(value|offer|ask|contact|book|save)$/.test(view) ? view : "";
    var o = picked(options);
    if (!wrap) {
      scrim = document.createElement("div");
      scrim.addEventListener("click", closePanel);
      wrap = document.createElement("div");
      wrap.className = P + "-wrap";
      wrap.setAttribute("role", "dialog");
      wrap.setAttribute("aria-modal", "true");
      wrap.setAttribute("aria-label", "Talk with a live person at Offramp");
      frame = document.createElement("iframe");
      frame.title = "Talk with a live person, estimate a piece, or ask a question";
      frame.setAttribute("allow", "camera; clipboard-write");
      frame.src = ORIGIN + "/panel?brand=" + BRAND + "&page=" + encodeURIComponent(path) + (v ? "&view=" + v : "") +
        (o.karat ? "&karat=" + o.karat : "") + (o.mark ? "&mark=" + o.mark : "") + (o.photo ? "&photo=1" : "");
      sentPath = path;
      frame.addEventListener("load", function () { if (open) frame.focus(); });
      wrap.appendChild(frame);
      document.body.appendChild(scrim);
      document.body.appendChild(wrap);
    } else {
      // Already loaded: ask the panel to move, so nothing the person typed is lost.
      if (v) post({ type: "view", view: v, karat: o.karat, mark: o.mark, photo: o.photo });
      if (path !== sentPath) { post({ type: "page", page: path }); sentPath = path; }
    }
    if (!open) {
      openedAt = Date.now();
      say("panel_opened", { via: typeof via === "string" ? via : "page", view: v || "default", first_open: !opened });
    }
    open = true;
    opened = true;
    show();
    lock(true);
    fit();
    try { frame.focus(); } catch (e) {}
  }

  function closePanel() {
    if (!open) return;
    open = false;
    show();
    lock(false);
    fit();
    say("panel_closed", { seconds_open: Math.round((Date.now() - openedAt) / 1000) });
    // Back to whatever opened it, or to the button if that has gone.
    var to = from && from !== document.body && document.contains(from) ? from : btn && !btn.hidden ? btn : null;
    if (to && to.focus) to.focus({ preventScroll: true });
    from = null;
  }

  // Messages from the panel. Only our own iframe, only our origin.
  window.addEventListener("message", function (e) {
    if (e.origin !== ORIGIN || !frame || e.source !== frame.contentWindow) return;
    var d = e.data || {};
    if (d.source !== "offramp-panel") return;
    if (d.type === "close") closePanel();
    if (d.type === "go" && d.to === "consult") window.location.assign(ORIGIN + "/consult");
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
    if (PHONE_OFF && phone()) return;
    var n = NUDGE[kind];
    nudgeEl = document.createElement("div");
    nudgeEl.className = P + "-nudge";
    nudgeEl.setAttribute("role", "status");
    nudgeEl.textContent = n[0];
    var x = document.createElement("button");
    x.type = "button";
    x.setAttribute("aria-label", "Dismiss");
    x.textContent = "\u00d7";
    x.addEventListener("click", function (e) { e.stopPropagation(); remember({ dismissed: Date.now() }); dropNudge(); say("nudge_dismissed", { kind: kind }); });
    nudgeEl.appendChild(x);
    nudgeEl.addEventListener("click", function () { say("nudge_clicked", { kind: kind }); openPanel(n[1], "nudge"); });
    document.body.appendChild(nudgeEl);
    remember({ shown: now });
    say("nudge_shown", { kind: kind });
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
    btn.addEventListener("click", function () { openPanel("", "button"); });
    document.body.appendChild(btn);
    if (window.matchMedia) window.matchMedia("(max-width:767px)").addEventListener("change", show);
    if (document.documentElement.scrollHeight > window.innerHeight + 400 && window.scrollY < 200) {
      revealed = false;
      var onFirstScroll = function () {
        if (window.scrollY < 200) return;
        window.removeEventListener("scroll", onFirstScroll);
        revealed = true;
        show();
      };
      window.addEventListener("scroll", onFirstScroll, { passive: true });
    }
    show();
    watch();
  }

  window.AskOfframp = {
    open: function (view, options) { openPanel(view, "page", options); },
    close: closePanel,
    setHidden: function (h) { hidden = !!h; if (hidden) { dropNudge(); if (open) closePanel(); } show(); },
  };

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();

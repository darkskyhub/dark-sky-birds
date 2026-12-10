/* Dark Sky Hub - install guide.
   Shows phone visitors how to put this app on their home screen.
   - Android / Chrome: catches the browser's install prompt and shows an "Install app" button.
   - iPhone / iPad: Apple allows no automatic prompt, so it shows the three steps
     (Share > Add to Home Screen > Add).
   - Never shows when the app is already running from the home screen.
   - "Not now" hides it for 7 days (remembered on the device).
   Settings come from the script tag: data-app, data-key, data-icon, data-accent, data-accent-text,
   data-panel, data-text, data-muted, data-font. */
(function () {
  "use strict";
  var script = document.currentScript;
  if (!script || window.__dshInstallLoaded) return;
  window.__dshInstallLoaded = true;

  var ds = script.dataset || {};
  var APP = ds.app || "this app";
  var KEY = "dsh-install-" + (ds.key || "app");
  var ICON = ds.icon || "";
  var SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
  var theme = {
    accent: ds.accent || "#e8a04a",
    accentText: ds.accentText || "#140e06",
    panel: ds.panel || "#12161f",
    text: ds.text || "#f3efe4",
    muted: ds.muted || "#b8b0a2",
    font: ds.font || '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  };

  /* Capture Chrome/Edge/Samsung's install prompt as early as possible. */
  var deferredPrompt = window.__dshInstallPrompt || null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    window.__dshInstallPrompt = e;
    if (host && (mode === "android-wait" || mode === "android-manual")) show("android");
  });
  window.addEventListener("appinstalled", function () {
    store(KEY + "-installed", "1");
    hide();
  });

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function isStandalone() {
    try {
      if (window.navigator.standalone === true) return true;
      var modes = ["standalone", "fullscreen", "minimal-ui"];
      for (var i = 0; i < modes.length; i++) {
        if (window.matchMedia && window.matchMedia("(display-mode: " + modes[i] + ")").matches) return true;
      }
    } catch (e) {}
    return false;
  }

  var ua = navigator.userAgent || "";
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var isInAppBrowser = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|Twitter|TikTok/i.test(ua);

  function dismissedRecently() {
    var t = parseInt(read(KEY + "-dismissed") || "0", 10);
    return t && Date.now() - t < SEVEN_DAYS;
  }

  /* ---------- drawing ---------- */
  var host = null, root = null, mode = null;

  var SHARE_IOS =
    '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H16"/></svg>';
  var PLUS_SQUARE =
    '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  var DOTS =
    '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';

  function css() {
    return (
      ":host{all:initial}" +
      "*{box-sizing:border-box;font-family:" + theme.font + "}" +
      ".wrap{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;display:flex;justify-content:center;padding:0 10px calc(10px + env(safe-area-inset-bottom,0px));pointer-events:none}" +
      ".sheet{pointer-events:auto;width:100%;max-width:440px;background:" + theme.panel + ";color:" + theme.text + ";border:1px solid rgba(255,255,255,.14);border-radius:18px;box-shadow:0 12px 40px rgba(0,0,0,.55);padding:16px 16px 14px;animation:up .28s ease-out}" +
      "@keyframes up{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}" +
      "@media (prefers-reduced-motion:reduce){.sheet{animation:none}}" +
      ".top{display:flex;align-items:center;gap:12px}" +
      ".icon{width:48px;height:48px;border-radius:12px;flex:none;object-fit:cover;background:#000}" +
      ".title{font-size:19px;font-weight:700;line-height:1.2;margin:0}" +
      ".sub{font-size:14px;line-height:1.35;color:" + theme.muted + ";margin:3px 0 0}" +
      ".x{margin-left:auto;flex:none;width:40px;height:40px;border-radius:20px;border:0;background:rgba(255,255,255,.08);color:" + theme.text + ";font-size:22px;line-height:1;cursor:pointer}" +
      "ol{list-style:none;margin:14px 0 4px;padding:0;display:grid;gap:8px}" +
      "li{display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.05);border-radius:12px;padding:8px 12px;font-size:16px;line-height:1.3}" +
      ".n{flex:none;width:26px;height:26px;border-radius:13px;background:" + theme.accent + ";color:" + theme.accentText + ";font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center}" +
      ".t{flex:1}" +
      ".t b{font-weight:700}" +
      ".g{flex:none;color:" + theme.accent + ";display:flex}" +
      ".note{font-size:13px;line-height:1.35;color:" + theme.muted + ";margin:10px 2px 0}" +
      ".btns{display:flex;gap:10px;margin-top:14px}" +
      "button.primary{flex:1;min-height:50px;border:0;border-radius:12px;background:" + theme.accent + ";color:" + theme.accentText + ";font-size:18px;font-weight:700;cursor:pointer}" +
      "button.secondary{flex:none;min-height:50px;padding:0 18px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:transparent;color:" + theme.text + ";font-size:16px;cursor:pointer}" +
      "button.wide{flex:1}"
    );
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function step(n, html, icon) {
    return '<li><span class="n">' + n + '</span><span class="t">' + html + '</span>' + (icon ? '<span class="g">' + icon + "</span>" : "") + "</li>";
  }

  function header(sub) {
    return (
      '<div class="top">' +
      (ICON ? '<img class="icon" src="' + esc(ICON) + '" alt="">' : "") +
      '<div><p class="title">Install ' + esc(APP) + '</p><p class="sub">' + sub + "</p></div>" +
      '<button class="x" type="button" aria-label="Close" data-close>&times;</button></div>'
    );
  }

  function iosBody() {
    var safariNote = "";
    if (isIOS && /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua)) {
      safariNote = '<p class="note">Can\u2019t see Share? Open this page in Safari, then follow the steps.</p>';
    } else if (isInAppBrowser) {
      safariNote = '<p class="note">Can\u2019t see Share? Open this page in Safari (or Chrome), then follow the steps.</p>';
    }
    return (
      header("Put it on your Home Screen so it opens like an app.") +
      "<ol>" +
      step(1, "Tap the <b>Share</b> button", SHARE_IOS) +
      step(2, "Tap <b>Add to Home Screen</b>", PLUS_SQUARE) +
      step(3, "Tap <b>Add</b>") +
      "</ol>" + safariNote +
      '<div class="btns"><button class="secondary wide" type="button" data-close>Not now</button></div>'
    );
  }

  function androidBody(canPrompt) {
    if (canPrompt) {
      return (
        header("Put it on your home screen so it opens like an app.") +
        '<div class="btns"><button class="primary" type="button" data-install>Install app</button>' +
        '<button class="secondary" type="button" data-close>Not now</button></div>'
      );
    }
    return (
      header("Put it on your home screen so it opens like an app.") +
      "<ol>" +
      step(1, "Tap the <b>menu</b> (\u22ee) at the top of your browser", DOTS) +
      step(2, "Tap <b>Install app</b> or <b>Add to Home screen</b>") +
      step(3, "Tap <b>Install</b>") +
      "</ol>" +
      '<div class="btns"><button class="secondary wide" type="button" data-close>Not now</button></div>'
    );
  }

  function ensureHost() {
    if (host && host.isConnected) return;
    host = document.createElement("div");
    host.id = "dsh-install-guide";
    host.setAttribute("data-dsh-install", "");
    root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    document.body.appendChild(host);
  }

  function show(kind) {
    mode = kind;
    ensureHost();
    var body = kind === "ios" ? iosBody() : androidBody(kind === "android" && !!deferredPrompt);
    root.innerHTML = "<style>" + css() + '</style><div class="wrap"><div class="sheet" role="dialog" aria-modal="false" aria-label="Install ' + esc(APP) + '">' + body + "</div></div>";
    var closes = root.querySelectorAll("[data-close]");
    for (var i = 0; i < closes.length; i++) closes[i].addEventListener("click", dismiss);
    var btn = root.querySelector("[data-install]");
    if (btn) btn.addEventListener("click", install);
  }

  function hide() {
    if (host && host.parentNode) host.parentNode.removeChild(host);
    host = null; root = null;
  }

  function dismiss() {
    store(KEY + "-dismissed", String(Date.now()));
    hide();
  }

  function install() {
    var p = deferredPrompt;
    if (!p) { show("android-manual"); return; }
    deferredPrompt = null;
    window.__dshInstallPrompt = null;
    try {
      p.prompt();
      p.userChoice.then(function (c) {
        if (c && c.outcome === "accepted") { store(KEY + "-installed", "1"); hide(); }
        else dismiss();
      }).catch(function () { hide(); });
    } catch (e) { show("android-manual"); }
  }

  /* Some apps are React pages that hydrate the whole document; wait until that is done. */
  function whenHydrated(cb) {
    var start = Date.now();
    var sawPending = false;
    (function tick() {
      var t = window.$_TSR;
      if (t && !t.hydrated) sawPending = true;
      if (!t || t.hydrated || Date.now() - start > 4000) return setTimeout(cb, sawPending ? 300 : 0);
      setTimeout(tick, 100);
    })();
  }

  function start() {
    if (isStandalone()) return;
    if (read(KEY + "-installed") === "1") return;
    if (dismissedRecently()) return;
    if (!document.body) return;
    if (isIOS) return whenHydrated(function () { show("ios"); });
    if (isAndroid) {
      return whenHydrated(function () {
        if (deferredPrompt) return show("android");
        mode = "android-wait";
        setTimeout(function () {
          if (mode !== "android-wait") return;
          if (deferredPrompt) show("android");
          else show("android-manual");
        }, 2500);
      });
    }
    /* Desktop: leave the page alone. */
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

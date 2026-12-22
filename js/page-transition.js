/**
 * Endfield-inspired high-FPS directional page & language transition controller.
 * Load synchronously in <head> right after /css/page-transition.css so
 * incoming transitions paint an obsidian backdrop before frame 0.
 */
(function () {
  "use strict";

  const TX_STORAGE_KEY = "ef_page_tx_v1";
  const LANG_STORAGE_KEY = "simon_portfolio_lang";
  const TX_MAX_AGE_MS = 4000;
  const COVER_MS = 240;
  const SETTLE_MS = 45;
  const REVEAL_MS = 300;
  const LANG_SWAP_MS = 100;
  const LANG_IN_MS = 230;
  const LANG_PILL_MS = 560;

  const ROUTES = [
    {
      match: (p) => p === "/" || p === "/index.html",
      order: 1,
      code: "01 // HOME",
      label: { "zh-Hant": "個人主頁與檔案", en: "PORTFOLIO // DOSSIER" }
    },
    {
      match: (p) => p === "/blog" || p === "/blog/" || p === "/blog/index.html",
      order: 2,
      code: "02 // BLOG",
      label: { "zh-Hant": "技術網誌與筆記", en: "TECHNICAL ARCHIVE" }
    },
    {
      match: (p) => p === "/tools" || p === "/tools/" || p === "/tools/index.html",
      order: 3,
      code: "03 // TOOLS",
      label: { "zh-Hant": "實用網頁工具箱", en: "WEBAPP TOOLS LAB" }
    },
    {
      match: (p) => p.startsWith("/tools/log-viewer"),
      order: 4,
      code: "TOOL-01 // LOG",
      label: { "zh-Hant": "Log 檔案檢視與篩選", en: "LOCAL LOG READER" }
    },
    {
      match: (p) => p.startsWith("/tools/sbc-log-viewer"),
      order: 4,
      code: "TOOL-02 // SBC",
      label: { "zh-Hant": "SBC 日誌分析器", en: "SBC LOG ANALYZER" }
    },
    {
      match: (p) => p.startsWith("/tools/kmb-eta"),
      order: 4,
      code: "TOOL-03 // KMB",
      label: { "zh-Hant": "九巴 / 龍運實時到站", en: "KMB & LWB LIVE ETA" }
    }
  ];

  function prefersReducedMotion() {
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (_) {
      return false;
    }
  }

  function getLang() {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "en" || saved === "zh-Hant") return saved;
    } catch (_) {
      // Ignore storage errors
    }
    const docLang = (document.documentElement.lang || "").toLowerCase();
    return docLang.startsWith("en") ? "en" : "zh-Hant";
  }

  function resolveRoute(pathname, fallbackLabel) {
    const clean = (pathname || "/").replace(/\/+/g, "/");
    for (let i = 0; i < ROUTES.length; i++) {
      if (ROUTES[i].match(clean)) {
        const lang = getLang();
        return {
          order: ROUTES[i].order,
          code: ROUTES[i].code,
          label: ROUTES[i].label[lang] || ROUTES[i].label["zh-Hant"]
        };
      }
    }
    if (clean.startsWith("/tools/")) {
      const seg = clean.replace(/^\/tools\//, "").replace(/\/.*$/, "") || "TOOL";
      return {
        order: 4,
        code: `TOOL // ${seg.toUpperCase()}`,
        label: fallbackLabel || seg.toUpperCase()
      };
    }
    return {
      order: 2,
      code: "ROUTE // PAGE",
      label: fallbackLabel || clean
    };
  }

  function readPendingTx() {
    try {
      const raw = sessionStorage.getItem(TX_STORAGE_KEY);
      if (!raw) return null;
      sessionStorage.removeItem(TX_STORAGE_KEY);
      const data = JSON.parse(raw);
      if (!data || typeof data.ts !== "number") return null;
      if (Date.now() - data.ts > TX_MAX_AGE_MS) return null;
      return data;
    } catch (_) {
      return null;
    }
  }

  function writePendingTx(payload) {
    try {
      sessionStorage.setItem(TX_STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function clearEnteringFlag() {
    document.documentElement.classList.remove("ef-tx-entering");
  }

  function setBusy(busy) {
    document.documentElement.classList.toggle("ef-tx-busy", !!busy);
  }

  // Synchronous <head> check so incoming navigation paints covered on frame 0
  const reduced = prefersReducedMotion();
  const incomingTx = !reduced ? readPendingTx() : null;
  let safetyTimer = null;

  if (incomingTx) {
    document.documentElement.classList.add("ef-tx-entering");
    window.__EF_TX_HANDOFF__ = true;
    safetyTimer = window.setTimeout(() => {
      clearEnteringFlag();
      setBusy(false);
    }, 2400);
  }

  let overlayEl = null;
  let panelEl = null;
  let codeEl = null;
  let labelEl = null;
  let langBeamEl = null;
  let langPillEl = null;
  let langPillValEl = null;
  let isTransitioning = false;
  let revealTimers = [];
  let langToken = 0;
  let langTimers = [];
  let activeBeamAnim = null;

  function clearRevealTimers() {
    while (revealTimers.length) {
      window.clearTimeout(revealTimers.pop());
    }
  }

  function clearLangTimers() {
    while (langTimers.length) {
      window.clearTimeout(langTimers.pop());
    }
  }

  function ensureOverlay() {
    if (overlayEl && overlayEl.isConnected) return overlayEl;

    const el = document.createElement("div");
    el.id = "ef-page-tx";
    el.className = "ef-page-tx";
    el.setAttribute("aria-hidden", "true");
    el.setAttribute("data-dir", "forward");
    el.innerHTML =
      '<div class="ef-tx-panel">' +
        '<div class="ef-tx-edge ef-tx-edge-left">' +
          '<span class="ef-tx-edge-hazard"></span>' +
          '<span class="ef-tx-edge-line"></span>' +
          '<span class="ef-tx-edge-glow"></span>' +
        '</div>' +
        '<div class="ef-tx-edge ef-tx-edge-right">' +
          '<span class="ef-tx-edge-hazard"></span>' +
          '<span class="ef-tx-edge-line"></span>' +
          '<span class="ef-tx-edge-glow"></span>' +
        '</div>' +
        '<div class="ef-tx-hud">' +
          '<span class="ef-tx-reticle tl"></span>' +
          '<span class="ef-tx-reticle tr"></span>' +
          '<span class="ef-tx-reticle bl"></span>' +
          '<span class="ef-tx-reticle br"></span>' +
          '<div class="ef-tx-eyebrow">ROUTE TRANSFER // SALIRE.STREAM</div>' +
          '<div class="ef-tx-heading">' +
            '<span class="ef-tx-tri"></span>' +
            '<span class="ef-tx-code"></span>' +
          '</div>' +
          '<div class="ef-tx-label"></div>' +
          '<div class="ef-tx-track"><div class="ef-tx-bar"></div></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(el);
    overlayEl = el;
    panelEl = el.querySelector(".ef-tx-panel");
    codeEl = el.querySelector(".ef-tx-code");
    labelEl = el.querySelector(".ef-tx-label");
    return el;
  }

  function ensureLangUi() {
    if (!langBeamEl || !langBeamEl.isConnected) {
      const beam = document.createElement("div");
      beam.id = "ef-lang-beam";
      beam.className = "ef-lang-beam";
      beam.setAttribute("aria-hidden", "true");
      document.body.appendChild(beam);
      langBeamEl = beam;
    }
    if (!langPillEl || !langPillEl.isConnected) {
      const pill = document.createElement("div");
      pill.id = "ef-lang-pill";
      pill.className = "ef-lang-pill";
      pill.setAttribute("aria-hidden", "true");
      pill.innerHTML =
        '<span class="ef-lang-pill-tri"></span>' +
        '<span class="ef-lang-pill-tag">LOCALE //</span>' +
        '<span class="ef-lang-pill-val"></span>';
      document.body.appendChild(pill);
      langPillEl = pill;
      langPillValEl = pill.querySelector(".ef-lang-pill-val");
    }
  }

  function afterTransformEnd(target, fallbackMs, cb) {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      target.removeEventListener("transitionend", onEnd);
      cb();
    };
    const onEnd = (e) => {
      if (e.target === target && e.propertyName === "transform") finish();
    };
    target.addEventListener("transitionend", onEnd);
    revealTimers.push(window.setTimeout(finish, fallbackMs));
  }

  function resetOverlay() {
    clearRevealTimers();
    if (safetyTimer) {
      window.clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    clearEnteringFlag();
    setBusy(false);
    isTransitioning = false;
    if (overlayEl) {
      overlayEl.classList.remove("is-active", "is-covering", "is-covered", "is-filling", "is-revealing");
    }
  }

  function playDirectSubpageEnter() {
    if (prefersReducedMotion()) return;
    const pageType = (document.body && document.body.getAttribute("data-page")) || "";
    if (pageType !== "blog" && pageType !== "tools") return;
    const heroInner = document.querySelector(".subpage-hero .container");
    if (!heroInner) return;
    heroInner.classList.add("ef-subpage-enter");
    heroInner.addEventListener(
      "animationend",
      () => heroInner.classList.remove("ef-subpage-enter"),
      { once: true }
    );
  }

  function playEnterAnimation(tx) {
    const el = ensureOverlay();
    const dir = tx.dir === "backward" ? "backward" : "forward";
    const fallback = resolveRoute(window.location.pathname);

    setBusy(true);
    el.setAttribute("data-dir", dir);
    if (codeEl) codeEl.textContent = tx.code || fallback.code;
    if (labelEl) labelEl.textContent = tx.label || fallback.label;

    el.classList.remove("is-covering", "is-filling", "is-revealing");
    el.classList.add("is-active", "is-covered");
    clearEnteringFlag();
    if (safetyTimer) {
      window.clearTimeout(safetyTimer);
      safetyTimer = null;
    }

    // Complete scaleX progress bar cleanly, then slide cached shutter off at 60/120fps
    window.requestAnimationFrame(() => {
      el.classList.add("is-filling");
      revealTimers.push(
        window.setTimeout(() => {
          el.classList.remove("is-covered");
          el.classList.add("is-revealing");

          afterTransformEnd(panelEl, REVEAL_MS + 90, () => {
            el.classList.remove("is-active", "is-filling", "is-revealing");
            setBusy(false);
            isTransitioning = false;
          });
        }, SETTLE_MS)
      );
    });
  }

  function shouldInterceptLink(link, event) {
    if (!link || event.defaultPrevented) return false;
    if (event.button !== 0) return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (link.hasAttribute("download")) return false;
    if (link.hasAttribute("data-no-transition")) return false;

    const targetAttr = (link.getAttribute("target") || "").trim().toLowerCase();
    if (targetAttr && targetAttr !== "_self") return false;

    const rawHref = (link.getAttribute("href") || "").trim();
    if (!rawHref || rawHref.startsWith("#")) return false;
    if (/^(mailto:|tel:|javascript:|data:|blob:)/i.test(rawHref)) return false;

    let url;
    try {
      url = new URL(link.href, window.location.href);
    } catch (_) {
      return false;
    }

    if (url.origin !== window.location.origin) return false;

    const norm = (p) => (p.replace(/\/index\.html$/i, "/") || "/").replace(/\/+$/, "") || "/";
    if (norm(url.pathname) === norm(window.location.pathname) && url.search === window.location.search) {
      return false;
    }

    return url;
  }

  function navigateWithTransition(url, anchorEl) {
    if (prefersReducedMotion()) {
      window.location.assign(url.href);
      return;
    }
    if (isTransitioning) return;
    isTransitioning = true;
    setBusy(true);

    const currentInfo = resolveRoute(window.location.pathname);
    const linkText = anchorEl ? (anchorEl.textContent || "").trim().replace(/\s+/g, " ").slice(0, 32) : "";
    const targetInfo = resolveRoute(url.pathname, linkText);

    const dir = targetInfo.order < currentInfo.order ? "backward" : "forward";
    const el = ensureOverlay();

    el.setAttribute("data-dir", dir);
    if (codeEl) codeEl.textContent = targetInfo.code;
    if (labelEl) labelEl.textContent = targetInfo.label;

    el.classList.remove("is-covered", "is-filling", "is-revealing");
    el.classList.add("is-active");

    writePendingTx({
      ts: Date.now(),
      dir,
      code: targetInfo.code,
      label: targetInfo.label
    });

    const drawer = document.getElementById("mobile-drawer");
    if (drawer) drawer.classList.remove("open");

    // Double rAF guarantees frame 0 commits offscreen before GPU transform begins (no sync reflow)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        el.classList.add("is-covering");
        afterTransformEnd(panelEl, COVER_MS + 90, () => {
          window.location.assign(url.href);
        });
      });
    });

    // Safety unlock in case navigation is cancelled by the user or browser
    revealTimers.push(window.setTimeout(resetOverlay, 3500));
  }

  function switchLang(nextLang, swapFn, triggerBtn) {
    if (prefersReducedMotion()) {
      if (typeof swapFn === "function") swapFn();
      return;
    }

    const token = ++langToken;
    clearLangTimers();
    ensureLangUi();

    const target = document.getElementById("app") || document.querySelector("main") || document.body;
    const label = nextLang === "en" ? "ENGLISH" : "繁體中文";

    if (triggerBtn) {
      triggerBtn.classList.remove("ef-lang-btn-pulse");
      window.requestAnimationFrame(() => {
        triggerBtn.classList.add("ef-lang-btn-pulse");
      });
    }

    // Drive scan beam on the compositor thread via WAAPI (instant start, clean cancel on rapid clicks)
    if (activeBeamAnim) {
      activeBeamAnim.cancel();
      activeBeamAnim = null;
    }
    if (typeof langBeamEl.animate === "function") {
      activeBeamAnim = langBeamEl.animate(
        [
          { transform: "scaleX(0)", opacity: 1, offset: 0 },
          { transform: "scaleX(1)", opacity: 1, offset: 0.56 },
          { transform: "scaleX(1)", opacity: 0, offset: 1 }
        ],
        { duration: 420, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "none" }
      );
      activeBeamAnim.onfinish = () => {
        activeBeamAnim = null;
      };
    } else {
      langBeamEl.classList.remove("is-running", "is-fading");
      window.requestAnimationFrame(() => {
        if (token !== langToken) return;
        langBeamEl.classList.add("is-running");
      });
    }

    if (langPillValEl) langPillValEl.textContent = label;
    langPillEl.classList.add("is-visible");

    // Pure opacity dip on main content (zero transform / layout cost)
    target.classList.remove("ef-lang-target-in");
    target.classList.add("ef-lang-target-out");

    langTimers.push(
      window.setTimeout(() => {
        if (token !== langToken) return;
        if (typeof swapFn === "function") swapFn();
        target.classList.remove("ef-lang-target-out");
        target.classList.add("ef-lang-target-in");

        // Schedule cleanup strictly after adding ef-lang-target-in so rAF never races ahead
        langTimers.push(
          window.setTimeout(() => {
            if (token !== langToken) return;
            target.classList.remove("ef-lang-target-in");
          }, LANG_IN_MS + 40)
        );
      }, LANG_SWAP_MS)
    );

    langTimers.push(
      window.setTimeout(() => {
        if (token !== langToken) return;
        langPillEl.classList.remove("is-visible");
        langBeamEl.classList.remove("is-running", "is-fading");
      }, LANG_PILL_MS)
    );
  }

  document.addEventListener("DOMContentLoaded", () => {
    // Pre-mount shutter and lang UI offscreen so first click has zero DOM/texture stall
    if (!reduced) {
      ensureOverlay();
      ensureLangUi();
    }

    if (incomingTx) {
      playEnterAnimation(incomingTx);
    } else if (!reduced) {
      playDirectSubpageEnter();
    }

    document.addEventListener("click", (event) => {
      if (prefersReducedMotion()) return;
      const link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
      const url = shouldInterceptLink(link, event);
      if (!url) return;
      event.preventDefault();
      navigateWithTransition(url, link);
    });
  });

  // Always clear transition state when restored from browser Back/Forward cache (bfcache)
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      resetOverlay();
    }
  });

  window.EFPageTransition = {
    navigate(href, opts) {
      try {
        const url = new URL(href, window.location.href);
        if (url.origin !== window.location.origin) {
          window.location.assign(href);
          return;
        }
        navigateWithTransition(url, opts && opts.anchor ? opts.anchor : null);
      } catch (_) {
        window.location.assign(href);
      }
    },
    switchLang,
    reset: resetOverlay
  };
})();

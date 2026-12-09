/**
 * Main interactive engine for Li Chun Ming (Simon) Portfolio
 * Features: Bilingual i18n (zh-Hant / en), Endfield tactical canvas,
 * interactive Mission Log, project filters, live GitHub API telemetry,
 * scroll-spy, and one-click clipboard copy.
 */
(function () {
  "use strict";

  const GITHUB_USER = "salire123";
  const STORAGE_LANG_KEY = "simon_portfolio_lang";

  const state = {
    lang: resolveInitialLang(),
    activeMissionIndex: 0,
    activeProjectFilter: "all",
    liveGithub: {
      synced: false,
      publicRepos: null,
      starsByRepo: {}
    }
  };

  function resolveInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get("lang");
    if (paramLang === "en") return "en";
    if (paramLang === "zh" || paramLang === "zh-Hant" || paramLang === "zh-HK" || paramLang === "zh-TW") {
      return "zh-Hant";
    }
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY);
      if (saved === "en" || saved === "zh-Hant") return saved;
    } catch (_) {
      // Ignore storage access errors
    }
    return "zh-Hant";
  }

  function getDict() {
    return window.I18N_DATA[state.lang] || window.I18N_DATA["zh-Hant"];
  }

  function getNested(obj, path) {
    return path.split(".").reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : null), obj);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* --------------------------------------------------------------------------
     BILINGUAL RENDERING
     -------------------------------------------------------------------------- */
  function applyLanguage(lang) {
    state.lang = lang === "en" ? "en" : "zh-Hant";
    try {
      localStorage.setItem(STORAGE_LANG_KEY, state.lang);
    } catch (_) {
      // Ignore storage access errors
    }

    const dict = getDict();
    document.documentElement.lang = state.lang;
    document.documentElement.setAttribute("data-lang", state.lang);
    document.title = dict.meta.title;

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute("content", dict.meta.description);

    // Update static data-i18n nodes
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = getNested(dict, key);
      if (typeof val === "string") {
        el.textContent = val;
      }
    });

    // Update language toggle indicators
    document.querySelectorAll("[data-lang-opt]").forEach((chip) => {
      chip.classList.toggle("is-active", chip.getAttribute("data-lang-opt") === state.lang);
    });

    const mobileLangLabel = document.getElementById("mobile-lang-label");
    if (mobileLangLabel) {
      mobileLangLabel.textContent = state.lang === "zh-Hant" ? "SWITCH TO ENGLISH" : "切換至繁體中文";
    }

    // Re-render dynamic sections
    renderOperatorSection(dict);
    renderExperienceSection(dict);
    renderSkillsSection(dict);
    renderProjectsSection(dict);
    updateGithubSyncBadge(dict);
  }

  function renderOperatorSection(dict) {
    // Stats strip
    const statsEl = document.getElementById("operator-stats");
    if (statsEl) {
      statsEl.innerHTML = dict.operator.stats
        .map((s) => {
          const val =
            s.dynamicKey === "publicRepos" && state.liveGithub.publicRepos !== null
              ? `${state.liveGithub.publicRepos}`
              : s.value;
          return `
            <div class="stat-card">
              <div class="stat-val">${escapeHtml(val)}</div>
              <div class="stat-label">${escapeHtml(s.label)}</div>
            </div>
          `;
        })
        .join("");
    }

    // Language proficiency bars
    const langEl = document.getElementById("language-bars");
    if (langEl) {
      langEl.innerHTML = dict.operator.languages
        .map(
          (item) => `
          <div class="lang-bar-item">
            <div class="lang-bar-head">
              <span>${escapeHtml(item.name)}</span>
              <span class="lang-level">${escapeHtml(item.level)}</span>
            </div>
            <div class="lang-track">
              <div class="lang-fill" style="width: ${Number(item.pct)}%"></div>
            </div>
          </div>
        `
        )
        .join("");
    }

    // Education list
    const eduEl = document.getElementById("education-list");
    if (eduEl) {
      eduEl.innerHTML = dict.operator.education
        .map(
          (ed) => `
          <div class="edu-item">
            <div class="edu-meta">
              <span>${escapeHtml(ed.code)} // ${escapeHtml(ed.period)}</span>
              <span class="edu-status">${escapeHtml(ed.status)}</span>
            </div>
            <div class="edu-degree">${escapeHtml(ed.degree)}</div>
            <div class="edu-school">${escapeHtml(ed.school)}</div>
          </div>
        `
        )
        .join("");
    }

    // Certifications
    const certEl = document.getElementById("cert-grid");
    if (certEl) {
      certEl.innerHTML = dict.operator.certs
        .map(
          (c) => `
          <div class="cert-card">
            <div class="cert-top">
              <span class="cert-code">${escapeHtml(c.code)}</span>
              <span class="cert-issuer">${escapeHtml(c.issuer)}</span>
            </div>
            <div class="cert-name">${escapeHtml(c.name)}</div>
            <div class="cert-desc">${escapeHtml(c.desc)}</div>
          </div>
        `
        )
        .join("");
    }
  }

  function renderExperienceSection(dict) {
    const tabsEl = document.getElementById("mission-tabs");
    const detailEl = document.getElementById("mission-detail");
    if (!tabsEl || !detailEl) return;

    const list = dict.experience.list;
    if (state.activeMissionIndex >= list.length) state.activeMissionIndex = 0;

    tabsEl.innerHTML = list
      .map(
        (item, idx) => `
        <button
          type="button"
          class="mission-tab ${idx === state.activeMissionIndex ? "is-active" : ""}"
          role="tab"
          aria-selected="${idx === state.activeMissionIndex ? "true" : "false"}"
          data-mission-idx="${idx}"
        >
          <div class="mt-top">
            <span class="mt-code">${escapeHtml(item.code)}</span>
            <span class="mt-period">${escapeHtml(item.period)}</span>
          </div>
          <div class="mt-role">${escapeHtml(item.role)}</div>
          <div class="mt-company">${escapeHtml(item.company)}</div>
        </button>
      `
      )
      .join("");

    tabsEl.querySelectorAll(".mission-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeMissionIndex = Number(btn.getAttribute("data-mission-idx"));
        renderExperienceSection(getDict());
      });
    });

    const active = list[state.activeMissionIndex];
    detailEl.innerHTML = `
      <div class="md-header">
        <div>
          <div class="md-badges">
            <span class="md-status">${escapeHtml(active.code)} · ${escapeHtml(active.status)}</span>
            <span class="md-period">${escapeHtml(active.period)} // ${escapeHtml(active.location)}</span>
          </div>
          <h3 class="md-role">${escapeHtml(active.role)}</h3>
          <div class="md-company">${escapeHtml(active.company)}</div>
        </div>
      </div>
      <p class="md-summary">${escapeHtml(active.summary)}</p>
      <ul class="md-list">
        ${active.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
      </ul>
      <div class="tag-row">
        ${active.tags.map((t) => `<span class="tech-tag">${escapeHtml(t)}</span>`).join("")}
      </div>
    `;
  }

  function renderSkillsSection(dict) {
    const gridEl = document.getElementById("skills-grid");
    if (!gridEl) return;

    gridEl.innerHTML = dict.skills.categories
      .map(
        (cat) => `
        <article class="skill-card">
          <div class="skill-top">
            <span class="skill-id">${escapeHtml(cat.id)}</span>
            <span class="skill-sub">${escapeHtml(cat.nameEn)}</span>
          </div>
          <h3 class="skill-name">${escapeHtml(cat.name)}</h3>
          <p class="skill-desc">${escapeHtml(cat.desc)}</p>
          <div class="skill-chips">
            ${cat.items.map((skill) => `<span class="skill-chip">${escapeHtml(skill)}</span>`).join("")}
          </div>
        </article>
      `
      )
      .join("");
  }

  function renderProjectsSection(dict) {
    const filterEl = document.getElementById("project-filters");
    const gridEl = document.getElementById("projects-grid");
    if (!filterEl || !gridEl) return;

    filterEl.innerHTML = dict.projects.filters
      .map(
        (f) => `
        <button
          type="button"
          class="filter-btn ${state.activeProjectFilter === f.key ? "is-active" : ""}"
          role="tab"
          aria-selected="${state.activeProjectFilter === f.key ? "true" : "false"}"
          data-filter-key="${escapeHtml(f.key)}"
        >
          ${escapeHtml(f.label)}
        </button>
      `
      )
      .join("");

    filterEl.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeProjectFilter = btn.getAttribute("data-filter-key");
        renderProjectsSection(getDict());
      });
    });

    const filtered = dict.projects.items.filter(
      (item) => state.activeProjectFilter === "all" || item.category === state.activeProjectFilter
    );

    gridEl.innerHTML = filtered
      .map((proj) => {
        const liveStars = state.liveGithub.starsByRepo[proj.repo];
        const stars = typeof liveStars === "number" ? liveStars : proj.stars;
        const starBadge = stars > 0 ? `<span class="proj-star">&#9733; ${stars}</span>` : "";
        const repoUrl = `https://github.com/${GITHUB_USER}/${encodeURIComponent(proj.repo)}`;
        return `
          <article class="project-card ${proj.featured ? "is-featured" : ""}">
            <div>
              <div class="proj-top">
                <span class="proj-code">${escapeHtml(proj.code)} // ${escapeHtml(proj.year)}</span>
                <div class="proj-meta">
                  <span>${escapeHtml(proj.language)}</span>
                  ${starBadge}
                </div>
              </div>
              <h3 class="proj-title">${escapeHtml(proj.title)}</h3>
              <div class="proj-repo-name">${escapeHtml(GITHUB_USER)}/${escapeHtml(proj.repo)}</div>
              <p class="proj-desc">${escapeHtml(proj.desc)}</p>
            </div>
            <div class="proj-foot">
              <div class="tag-row">
                ${proj.tags.map((t) => `<span class="tech-tag">${escapeHtml(t)}</span>`).join("")}
              </div>
              <a href="${repoUrl}" target="_blank" rel="noopener noreferrer" class="proj-link">
                <span>${escapeHtml(dict.projects.viewRepo)}</span>
                <span>&rarr;</span>
              </a>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function updateGithubSyncBadge(dict) {
    const textEl = document.getElementById("gh-sync-text");
    if (!textEl) return;
    textEl.textContent = state.liveGithub.synced ? dict.projects.syncLive : dict.projects.syncCached;
  }

  /* --------------------------------------------------------------------------
     LIVE GITHUB API TELEMETRY (GRACEFUL FALLBACK)
     -------------------------------------------------------------------------- */
  async function syncGithubTelemetry() {
    try {
      const [userRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${GITHUB_USER}`, { headers: { Accept: "application/vnd.github+json" } }),
        fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=50`, {
          headers: { Accept: "application/vnd.github+json" }
        })
      ]);

      if (!userRes.ok || !reposRes.ok) return;

      const userData = await userRes.json();
      const reposData = await reposRes.json();

      if (typeof userData.public_repos === "number") {
        state.liveGithub.publicRepos = userData.public_repos;
      }

      if (Array.isArray(reposData)) {
        reposData.forEach((r) => {
          if (r && r.name) {
            state.liveGithub.starsByRepo[r.name] = r.stargazers_count || 0;
          }
        });
      }

      state.liveGithub.synced = true;
      const dict = getDict();
      renderOperatorSection(dict);
      renderProjectsSection(dict);
      updateGithubSyncBadge(dict);
    } catch (_) {
      // Silently keep baked-in real snapshot data when offline or rate-limited
    }
  }

  /* --------------------------------------------------------------------------
     BOOT SEQUENCE & REALTIME HK CLOCK
     -------------------------------------------------------------------------- */
  function runBootSequence() {
    const overlay = document.getElementById("boot-overlay");
    const bar = document.getElementById("boot-bar-fill");
    const pct = document.getElementById("boot-pct");
    const status = document.getElementById("boot-status");
    if (!overlay || !bar || !pct) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      overlay.classList.add("is-done");
      return;
    }

    let progress = 0;
    const stepTimer = window.setInterval(() => {
      progress = Math.min(100, progress + 22);
      bar.style.width = `${progress}%`;
      pct.textContent = `${String(progress).padStart(2, "0")}%`;
      if (progress >= 100) {
        window.clearInterval(stepTimer);
        if (status) status.textContent = getDict().boot.ready;
        window.setTimeout(() => {
          overlay.classList.add("is-done");
        }, 180);
      }
    }, 95);
  }

  function startHkClock() {
    const el = document.getElementById("hud-clock");
    if (!el) return;

    const tick = () => {
      try {
        const now = new Date();
        const formatter = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Hong_Kong",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false
        });
        el.textContent = `HKT UTC+8 // ${formatter.format(now)}`;
      } catch (_) {
        el.textContent = "HKT UTC+8 // ONLINE";
      }
    };
    tick();
    window.setInterval(tick, 1000);
  }

  /* --------------------------------------------------------------------------
     ENDFIELD TACTICAL HERO CANVAS
     -------------------------------------------------------------------------- */
  function initHeroCanvas() {
    const canvas = document.getElementById("hero-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let nodes = [];
    const mouse = { x: -9999, y: -9999 };

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(54, Math.max(22, Math.floor((width * height) / 26000)));
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        accent: i % 5 === 0
      }));
    }

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural crosshairs
      ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(width * 0.74, height * 0.44, Math.min(width, height) * 0.28, 0, Math.PI * 2);
      ctx.stroke();

      // Update & draw nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!reducedMotion) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;
        }

        // Connect nearby nodes
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = n.x - m.x;
          const dy = n.y - m.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 150) {
            const alpha = (1 - dist / 150) * 0.18;
            ctx.strokeStyle =
              n.accent || m.accent
                ? `rgba(255, 250, 0, ${alpha * 1.15})`
                : `rgba(255, 255, 255, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }

        // Mouse tactical link
        const md = Math.hypot(n.x - mouse.x, n.y - mouse.y);
        if (md < 180) {
          ctx.strokeStyle = `rgba(255, 250, 0, ${(1 - md / 180) * 0.32})`;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }

        ctx.fillStyle = n.accent ? "#fffa00" : "rgba(255, 255, 255, 0.55)";
        ctx.fillRect(n.x - 1.5, n.y - 1.5, n.accent ? 4 : 3, n.accent ? 4 : 3);
      }

      if (!reducedMotion) {
        window.requestAnimationFrame(drawFrame);
      }
    }

    resize();
    drawFrame();

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener(
      "mousemove",
      (e) => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
      },
      { passive: true }
    );
  }

  /* --------------------------------------------------------------------------
     SCROLL-SPY, REVEAL, NAV & CLIPBOARD
     -------------------------------------------------------------------------- */
  function initScrollAndNav() {
    const topNav = document.getElementById("top-nav");
    const sections = Array.from(document.querySelectorAll("main > section[id]"));
    const navLinks = Array.from(document.querySelectorAll(".nav-link[data-section]"));
    const railDots = Array.from(document.querySelectorAll(".rail-dot[data-section]"));

    const onScroll = () => {
      if (topNav) {
        topNav.classList.toggle("scrolled", window.scrollY > 24);
      }

      const scrollMid = window.scrollY + window.innerHeight * 0.35;
      let activeId = sections[0]?.id || "home";
      for (const sec of sections) {
        if (scrollMid >= sec.offsetTop) {
          activeId = sec.id;
        }
      }

      navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("data-section") === activeId));
      railDots.forEach((a) => a.classList.toggle("active", a.getAttribute("data-section") === activeId));
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Scroll reveal observer
    const revealEls = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      revealEls.forEach((el) => io.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }

    // Mobile drawer
    const drawer = document.getElementById("mobile-drawer");
    const openBtn = document.getElementById("mobile-menu-btn");
    const closeBtn = document.getElementById("mobile-close-btn");

    const setDrawer = (open) => {
      if (!drawer) return;
      drawer.classList.toggle("open", open);
      drawer.setAttribute("aria-hidden", open ? "false" : "true");
      if (openBtn) openBtn.setAttribute("aria-expanded", open ? "true" : "false");
    };

    if (openBtn) openBtn.addEventListener("click", () => setDrawer(true));
    if (closeBtn) closeBtn.addEventListener("click", () => setDrawer(false));
    if (drawer) {
      drawer.addEventListener("click", (e) => {
        if (e.target === drawer) setDrawer(false);
      });
      drawer.querySelectorAll(".mobile-link").forEach((link) => {
        link.addEventListener("click", () => setDrawer(false));
      });
    }
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setDrawer(false);
    });
  }

  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    window.clearTimeout(toast._hideTimer);
    toast._hideTimer = window.setTimeout(() => {
      toast.classList.remove("show");
    }, 2200);
  }

  function initClipboardAndButtons() {
    // Language switchers
    const toggleLang = () => {
      applyLanguage(state.lang === "zh-Hant" ? "en" : "zh-Hant");
    };

    const langBtn = document.getElementById("lang-toggle");
    if (langBtn) langBtn.addEventListener("click", toggleLang);

    const mobileLangBtn = document.getElementById("mobile-lang-toggle");
    if (mobileLangBtn) mobileLangBtn.addEventListener("click", toggleLang);

    // Copy buttons
    document.querySelectorAll(".copy-trigger").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const value = btn.getAttribute("data-copy");
        if (!value) return;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(value);
          } else {
            const ta = document.createElement("textarea");
            ta.value = value;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
          }
          showToast(`${getDict().contact.copied}: ${value}`);
        } catch (_) {
          showToast(value);
        }
      });
    });

    // Avatar graceful fallback
    const avatar = document.getElementById("operator-avatar");
    if (avatar) {
      avatar.addEventListener("error", () => {
        avatar.src =
          "data:image/svg+xml," +
          encodeURIComponent(
            `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'>
              <rect width='120' height='120' fill='#18181b'/>
              <rect x='8' y='8' width='104' height='104' fill='none' stroke='#fffa00' stroke-width='2' stroke-opacity='0.6'/>
              <text x='60' y='69' text-anchor='middle' font-family='monospace' font-weight='700' font-size='34' fill='#fffa00'>SL</text>
            </svg>`
          );
      });
    }

    // Current year
    const yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  /* --------------------------------------------------------------------------
     INITIALIZE
     -------------------------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", () => {
    applyLanguage(state.lang);
    initClipboardAndButtons();
    initScrollAndNav();
    initHeroCanvas();
    startHkClock();
    runBootSequence();
    syncGithubTelemetry();
  });
})();

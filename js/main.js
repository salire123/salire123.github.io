/**
 * Shared interactive engine for salire.stream:
 *  - Home  (/)       : Portfolio, Hero Canvas, Mission Log, GitHub Live Sync
 *  - Blog  (/blog/)  : Markdown Blog Hub & Full-Page Reader (./blog/{title}/zh.md, en.md, img/)
 *  - Tools (/tools/) : WebApp Tools Hub (./tools/tools.json)
 */
(function () {
  "use strict";

  const GITHUB_USER = "salire123";
  const STORAGE_LANG_KEY = "simon_portfolio_lang";
  const PAGE_TYPE = (document.body && document.body.getAttribute("data-page")) || "home";

  const state = {
    lang: resolveInitialLang(),
    activeMissionIndex: 0,
    activeProjectFilter: "all",
    activeBlogFilter: "all",
    blogSearchQuery: "",
    activeBlogSlug: null,
    blogPosts: [],
    toolsList: [],
    liveGithub: {
      synced: false,
      publicRepos: null,
      starsByRepo: {}
    }
  };

  const FALLBACK_BLOG_POSTS = [
    {
      slug: "test-first-blog",
      code: "LOG-01",
      date: "2026-12-09",
      category: "notes",
      tags: ["Test", "Markdown", "Bilingual"],
      title: {
        "zh-Hant": "第一篇測試網誌：Markdown 與圖片載入測試",
        en: "Test First Blog: Markdown & Image Pipeline Check"
      },
      summary: {
        "zh-Hant": "測試 salire.stream/blog 網誌系統的繁英切換、Markdown 程式碼區塊、表格與 ./img/ 圖片載入功能。",
        en: "First test post verifying bilingual zh/en switching, Markdown formatting, tables, code blocks, and ./img/ asset loading."
      },
      files: { "zh-Hant": "zh.md", en: "en.md" }
    },
    {
      slug: "welcome-endfield-portfolio",
      code: "LOG-02",
      date: "2026-12-09",
      category: "notes",
      tags: ["GitHub Pages", "Markdown", "Portfolio"],
      title: {
        "zh-Hant": "個人網站與 Markdown 技術網誌啟用說明",
        en: "Launching My Portfolio & Markdown Blog System"
      },
      summary: {
        "zh-Hant": "記錄如何以純靜態架構在 GitHub Pages 運作雙語 Markdown 網誌，以及 ./blog/{title}/ 目錄的撰寫規範。",
        en: "How this static GitHub Pages portfolio renders bilingual Markdown articles using the ./blog/{title}/ folder convention."
      },
      files: { "zh-Hant": "zh.md", en: "en.md" }
    },
    {
      slug: "ms-teams-sbc-notes",
      code: "LOG-03",
      date: "2026-12-09",
      category: "cloud",
      tags: ["Microsoft Teams", "AudioCodes SBC", "Voice"],
      title: {
        "zh-Hant": "企業 Microsoft Teams 與 AudioCodes SBC 維運筆記（範例）",
        en: "Enterprise Microsoft Teams & AudioCodes SBC Notes (Template)"
      },
      summary: {
        "zh-Hant": "示範技術文章排版、架構圖引用（./img/）與程式碼區塊效果的範例筆記，可直接替換為你的實戰心得。",
        en: "A sample technical article showcasing inline diagrams from ./img/, callouts, tables, and code blocks ready for your own write-ups."
      },
      files: { "zh-Hant": "zh.md", en: "en.md" }
    }
  ];

  const FALLBACK_TOOLS = [
    {
      id: "log-viewer",
      code: "TOOL-01",
      status: "ready",
      url: "/tools/log-viewer/",
      tags: ["Log Analysis", "Client-Side", "Zero Upload"],
      title: {
        "zh-Hant": "Log 檔案檢視與篩選工具",
        en: "Local Log File Reader & Filter"
      },
      desc: {
        "zh-Hant": "純瀏覽器端執行的日誌分析工具，支援拖曳載入 .log / .txt 檔案、依 ERROR / WARN / INFO 級別快速篩選、關鍵字或 Regex 搜尋與匯出結果（檔案絕不上傳至伺服器）。",
        en: "100% browser-local log analyzer supporting drag-and-drop .log / .txt loading, ERROR/WARN/INFO severity filters, keyword/regex search, and filtered export with zero server uploads."
      }
    },
    {
      id: "network-diag-slot",
      code: "TOOL-02",
      status: "planned",
      url: "",
      tags: ["MS Teams", "AudioCodes SBC", "Telemetry"],
      title: {
        "zh-Hant": "通訊與網路診斷解析器（預留模組）",
        en: "Voice / Network Report Parser (Planned)"
      },
      desc: {
        "zh-Hant": "預留給未來的雲端與語音通訊輔助工具（例如 Teams 網路評估報告可視化、SIP / SBC 日誌快速分析等）。",
        en: "Reserved module for upcoming cloud and unified communications utilities such as Teams network report visualizers and SBC/SIP diagnostic helpers."
      }
    },
    {
      id: "custom-webapp-slot",
      code: "TOOL-03",
      status: "slot",
      url: "",
      tags: ["Extensible", "./tools/{name}/"],
      title: {
        "zh-Hant": "擴充工具插槽（新增你的下一個 WebApp）",
        en: "Open WebApp Slot (Add Your Next Tool)"
      },
      desc: {
        "zh-Hant": "只需於 ./tools/{tool-name}/ 放入獨立的 HTML/JS 網頁應用，並在 ./tools/tools.json 新增一筆設定即可自動上架至工具箱。",
        en: "Drop any standalone HTML/JS web app into ./tools/{tool-name}/ and add one entry in ./tools/tools.json to publish it automatically in this hub."
      }
    }
  ];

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

  function icon(name, size, extraClass) {
    return window.IBMIcons && typeof window.IBMIcons.render === "function"
      ? window.IBMIcons.render(name, size, extraClass)
      : "";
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
      // Ignore storage errors
    }

    const dict = getDict();
    document.documentElement.lang = state.lang;
    document.documentElement.setAttribute("data-lang", state.lang);

    if (PAGE_TYPE === "blog") {
      document.title = dict.meta.blogTitle || dict.meta.title;
    } else if (PAGE_TYPE === "tools") {
      document.title = dict.meta.toolsTitle || dict.meta.title;
    } else {
      document.title = dict.meta.title;
    }

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute("content", dict.meta.description);

    // Update static data-i18n text nodes
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = getNested(dict, key);
      if (typeof val === "string") {
        el.textContent = val;
      }
    });

    // Update placeholder and aria-label attributes
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      const val = getNested(dict, key);
      if (typeof val === "string") {
        el.setAttribute("placeholder", val);
      }
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria-label");
      const val = getNested(dict, key);
      if (typeof val === "string") {
        el.setAttribute("aria-label", val);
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

    // Re-render page-specific dynamic blocks
    if (PAGE_TYPE === "home") {
      renderOperatorSection(dict);
      renderExperienceSection(dict);
      renderSkillsSection(dict);
      renderProjectsSection(dict);
      updateGithubSyncBadge(dict);
    } else if (PAGE_TYPE === "blog") {
      renderBlogSection(dict);
      if (state.activeBlogSlug) {
        openBlogPost(state.activeBlogSlug, { updateUrl: false });
      }
    } else if (PAGE_TYPE === "tools") {
      renderToolsSection(dict);
    }
  }

  /* --------------------------------------------------------------------------
     HOME PAGE RENDERERS
     -------------------------------------------------------------------------- */
  function renderOperatorSection(dict) {
    const statsEl = document.getElementById("operator-stats");
    if (statsEl) {
      statsEl.innerHTML = dict.operator.stats
        .map((s, idx) => {
          const val =
            s.dynamicKey === "publicRepos" && state.liveGithub.publicRepos !== null
              ? `${state.liveGithub.publicRepos}`
              : s.value;
          return `
            <div class="stat-card">
              <div class="stat-idx">${String(idx + 1).padStart(2, "0")}</div>
              <div class="stat-val">${escapeHtml(val)}</div>
              <div class="stat-label">${escapeHtml(s.label)}</div>
            </div>
          `;
        })
        .join("");
    }

    const langEl = document.getElementById("language-bars");
    if (langEl) {
      langEl.innerHTML = dict.operator.languages
        .map(
          (item) => `
          <div class="lang-bar-item">
            <div class="lang-bar-head">
              <span>${escapeHtml(item.name)}</span>
              <span class="lang-level">${escapeHtml(item.level)} · ${Number(item.pct)}%</span>
            </div>
            <div class="lang-track">
              <div class="lang-fill" style="width: ${Number(item.pct)}%"></div>
            </div>
          </div>
        `
        )
        .join("");
    }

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
            <span class="md-period">${escapeHtml(active.period)} // <span class="md-loc">${icon("location", 16)}<span>${escapeHtml(active.location)}</span></span></span>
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

    const SKILL_ICONS = {
      "CAT-01": "cloud",
      "CAT-02": "headset",
      "CAT-03": "code",
      "CAT-04": "database"
    };

    gridEl.innerHTML = dict.skills.categories
      .map((cat) => {
        const ic = SKILL_ICONS[cat.id] || "terminal";
        return `
        <article class="skill-card">
          <div class="skill-head-row">
            <div class="skill-icon-box">${icon(ic, 24)}</div>
            <div class="skill-top-meta">
              <span class="skill-id">${escapeHtml(cat.id)}</span>
              <span class="skill-sub">${escapeHtml(cat.nameEn)}</span>
            </div>
          </div>
          <h3 class="skill-name">${escapeHtml(cat.name)}</h3>
          <p class="skill-desc">${escapeHtml(cat.desc)}</p>
          <div class="skill-chips">
            ${cat.items.map((skill) => `<span class="skill-chip">${escapeHtml(skill)}</span>`).join("")}
          </div>
        </article>
      `;
      })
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
        const starBadge = stars > 0 ? `<span class="proj-star">${icon("star-filled", 16)}<span>${stars}</span></span>` : "";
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
              <div class="proj-repo-name">${icon("branch", 16)}<span>${escapeHtml(GITHUB_USER)}/${escapeHtml(proj.repo)}</span></div>
              <p class="proj-desc">${escapeHtml(proj.desc)}</p>
            </div>
            <div class="proj-foot">
              <div class="tag-row">
                ${proj.tags.map((t) => `<span class="tech-tag">${escapeHtml(t)}</span>`).join("")}
              </div>
              <a href="${repoUrl}" target="_blank" rel="noopener noreferrer" class="proj-link">
                <span>${escapeHtml(dict.projects.viewRepo)}</span>
                ${icon("arrow-up-right", 16, "ibm-icon--arrow-ne")}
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
     DEDICATED BLOG PAGE (/blog/)
     -------------------------------------------------------------------------- */
  async function loadBlogManifest() {
    try {
      const res = await fetch("/blog/posts.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("Failed to load blog manifest");
      const posts = await res.json();
      state.blogPosts = Array.isArray(posts) ? posts : FALLBACK_BLOG_POSTS;
    } catch (_) {
      state.blogPosts = FALLBACK_BLOG_POSTS;
    }
    renderBlogSection(getDict());
    checkBlogRoute(true);
  }

  function renderBlogSection(dict) {
    const filterEl = document.getElementById("blog-filters");
    const gridEl = document.getElementById("blog-grid");
    if (!filterEl || !gridEl) return;

    filterEl.innerHTML = dict.blog.filters
      .map(
        (f) => `
        <button
          type="button"
          class="filter-btn ${state.activeBlogFilter === f.key ? "is-active" : ""}"
          role="tab"
          aria-selected="${state.activeBlogFilter === f.key ? "true" : "false"}"
          data-blog-filter="${escapeHtml(f.key)}"
        >
          ${escapeHtml(f.label)}
        </button>
      `
      )
      .join("");

    filterEl.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeBlogFilter = btn.getAttribute("data-blog-filter");
        renderBlogSection(getDict());
        if (state.activeBlogSlug) {
          closeBlogReader(true);
        }
      });
    });

    const posts = state.blogPosts.length ? state.blogPosts : FALLBACK_BLOG_POSTS;
    const q = state.blogSearchQuery.trim().toLowerCase();

    const filtered = posts.filter((p) => {
      if (state.activeBlogFilter !== "all" && p.category !== state.activeBlogFilter) return false;
      if (!q) return true;
      const hay = [
        p.slug,
        p.code,
        p.title && p.title["zh-Hant"],
        p.title && p.title.en,
        p.summary && p.summary["zh-Hant"],
        p.summary && p.summary.en,
        ...(p.tags || [])
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    const countEl = document.getElementById("blog-count");
    if (countEl) {
      countEl.textContent = `${String(filtered.length).padStart(2, "0")} ${dict.blog.postCountUnit || "POSTS"}`;
    }

    if (!filtered.length) {
      gridEl.innerHTML = `<div class="dossier-panel">${escapeHtml(dict.blog.empty)}</div>`;
      return;
    }

    gridEl.innerHTML = filtered
      .map((post) => {
        const title = (post.title && (post.title[state.lang] || post.title["zh-Hant"] || post.title.en)) || post.slug;
        const summary =
          (post.summary && (post.summary[state.lang] || post.summary["zh-Hant"] || post.summary.en)) || "";
        const mdFile = (post.files && post.files[state.lang]) || (state.lang === "en" ? "en.md" : "zh.md");
        return `
          <article class="blog-card">
            <div>
              <div class="blog-card-top">
                <span class="blog-code">${escapeHtml(post.code || "LOG")}</span>
                <span class="blog-date">${escapeHtml(post.date || "")}</span>
              </div>
              <h3 class="blog-card-title">${escapeHtml(title)}</h3>
              <div class="blog-card-path">${icon("document", 16)}<span>./blog/${escapeHtml(post.slug)}/${escapeHtml(mdFile)}</span></div>
              <p class="blog-card-summary">${escapeHtml(summary)}</p>
            </div>
            <div class="blog-card-foot">
              <div class="tag-row">
                ${(post.tags || []).map((t) => `<span class="blog-tag">${escapeHtml(t)}</span>`).join("")}
              </div>
              <button type="button" class="blog-read-btn" data-open-post="${escapeHtml(post.slug)}">
                <span>${escapeHtml(dict.blog.readArticle)}</span>
                ${icon("arrow-right", 16, "ibm-icon--arrow-right")}
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    gridEl.querySelectorAll("[data-open-post]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openBlogPost(btn.getAttribute("data-open-post"), { updateUrl: true });
      });
    });
  }

  const VIEW_EXIT_MS = 170;
  let blogViewToken = 0;
  let blogTocScrollHandler = null;

  function teardownBlogToc() {
    if (blogTocScrollHandler) {
      window.removeEventListener("scroll", blogTocScrollHandler);
      blogTocScrollHandler = null;
    }
    const shell = document.getElementById("blog-reader-shell");
    const aside = document.getElementById("blog-toc-aside");
    const nav = document.getElementById("blog-toc-nav");
    const mobileWrap = document.getElementById("blog-toc-mobile");
    const mobileList = document.getElementById("blog-toc-mobile-list");
    const mobileToggle = document.getElementById("blog-toc-toggle");
    if (shell) shell.classList.remove("no-toc");
    if (aside) aside.classList.add("is-hidden");
    if (nav) nav.innerHTML = "";
    if (mobileWrap) mobileWrap.classList.add("is-hidden");
    if (mobileList) {
      mobileList.classList.add("is-hidden");
      mobileList.innerHTML = "";
    }
    if (mobileToggle) mobileToggle.setAttribute("aria-expanded", "false");
  }

  function enhanceBlogReader(contentEl, dict) {
    if (!contentEl) return;
    teardownBlogToc();

    const copyLabel = (dict.blog && dict.blog.copyCode) || "COPY";
    const copiedLabel = (dict.blog && dict.blog.copiedCode) || "COPIED";

    const setCopyButton = (btn, iconName, label) => {
      const labelEl = btn.querySelector(".md-code-copy-label");
      if (labelEl) {
        labelEl.textContent = label;
        const svgEl = btn.querySelector(".ibm-icon");
        const nextSvg = icon(iconName, 16);
        if (svgEl && nextSvg) {
          svgEl.outerHTML = nextSvg;
        }
      } else {
        const nextSvg = icon(iconName, 16);
        btn.innerHTML = nextSvg
          ? `${nextSvg}<span class="md-code-copy-label">${escapeHtml(label)}</span>`
          : escapeHtml(label);
      }
    };

    contentEl.querySelectorAll("[data-copy-code]").forEach((btn) => {
      setCopyButton(btn, "copy", copyLabel);
      btn.addEventListener("click", async () => {
        const block = btn.closest(".md-code-block");
        const codeEl = block ? block.querySelector("pre code") : null;
        if (!codeEl) return;
        const text = codeEl.textContent || "";
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
          } else {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
          }
          setCopyButton(btn, "checkmark", copiedLabel);
          btn.classList.add("is-copied");
          window.clearTimeout(btn._copyTimer);
          btn._copyTimer = window.setTimeout(() => {
            setCopyButton(btn, "copy", copyLabel);
            btn.classList.remove("is-copied");
          }, 1800);
        } catch (_) {
          setCopyButton(btn, "copy", copyLabel);
          btn.classList.remove("is-copied");
        }
      });
    });

    const shell = document.getElementById("blog-reader-shell");
    const aside = document.getElementById("blog-toc-aside");
    const nav = document.getElementById("blog-toc-nav");
    const mobileWrap = document.getElementById("blog-toc-mobile");
    const mobileList = document.getElementById("blog-toc-mobile-list");
    const mobileToggle = document.getElementById("blog-toc-toggle");
    if (!shell || !aside || !nav) return;

    const headings = Array.from(contentEl.querySelectorAll("h2[id], h3[id]"));
    if (headings.length < 2) {
      shell.classList.add("no-toc");
      return;
    }

    const items = headings.map((h) => {
      const clone = h.cloneNode(true);
      clone.querySelectorAll(".md-heading-anchor").forEach((a) => a.remove());
      return {
        id: h.id,
        level: h.tagName === "H3" ? 3 : 2,
        text: (clone.textContent || "").trim()
      };
    });

    const tocHtml = items
      .map(
        (it) =>
          `<a class="blog-toc-link is-level-${it.level}" href="#${escapeHtml(it.id)}" data-toc-target="${escapeHtml(
            it.id
          )}">${escapeHtml(it.text)}</a>`
      )
      .join("");

    shell.classList.remove("no-toc");
    aside.classList.remove("is-hidden");
    nav.innerHTML = tocHtml;

    if (mobileWrap && mobileList) {
      mobileWrap.classList.remove("is-hidden");
      mobileList.innerHTML = tocHtml;
      mobileList.querySelectorAll("[data-toc-target]").forEach((link) => {
        link.addEventListener("click", () => {
          mobileList.classList.add("is-hidden");
          if (mobileToggle) mobileToggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    const allLinks = Array.from(document.querySelectorAll("#blog-toc-nav [data-toc-target], #blog-toc-mobile-list [data-toc-target]"));
    const updateActive = () => {
      let activeId = headings[0].id;
      const atBottom =
        window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom) {
        activeId = headings[headings.length - 1].id;
      } else {
        for (let i = 0; i < headings.length; i++) {
          if (headings[i].getBoundingClientRect().top <= 120) {
            activeId = headings[i].id;
          }
        }
      }
      allLinks.forEach((a) => {
        const isActive = a.getAttribute("data-toc-target") === activeId;
        a.classList.toggle("is-active", isActive);
        if (isActive) {
          a.setAttribute("aria-current", "location");
        } else {
          a.removeAttribute("aria-current");
        }
      });
    };

    blogTocScrollHandler = updateActive;
    window.addEventListener("scroll", blogTocScrollHandler, { passive: true });
    updateActive();
  }

  function swapBlogViews(hideEl, showEl, options) {
    const token = ++blogViewToken;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const instant = !!(options && options.instant) || reduced;

    hideEl.classList.remove("blog-view-enter", "blog-view-exit");
    showEl.classList.remove("blog-view-enter", "blog-view-exit");

    if (instant || hideEl.classList.contains("is-hidden")) {
      hideEl.classList.add("is-hidden");
      if (showEl.classList.contains("is-hidden")) {
        showEl.classList.remove("is-hidden");
        if (!reduced && !instant) {
          void showEl.offsetWidth;
          showEl.classList.add("blog-view-enter");
          showEl.addEventListener("animationend", () => showEl.classList.remove("blog-view-enter"), { once: true });
        }
      }
      if (options && options.onSwapped) options.onSwapped();
      return;
    }

    hideEl.classList.add("blog-view-exit");
    window.setTimeout(() => {
      if (token !== blogViewToken) return;
      hideEl.classList.remove("blog-view-exit");
      hideEl.classList.add("is-hidden");
      showEl.classList.remove("is-hidden");
      void showEl.offsetWidth;
      showEl.classList.add("blog-view-enter");
      showEl.addEventListener("animationend", () => showEl.classList.remove("blog-view-enter"), { once: true });
      if (options && options.onSwapped) options.onSwapped();
    }, VIEW_EXIT_MS);
  }

  async function openBlogPost(slug, opts) {
    const listView = document.getElementById("blog-list-view");
    const readerView = document.getElementById("blog-reader-view");
    const contentEl = document.getElementById("blog-reader-content");
    const codeEl = document.getElementById("blog-reader-code");
    const dateEl = document.getElementById("blog-reader-date");
    const fileEl = document.getElementById("blog-reader-file");
    if (!listView || !readerView || !contentEl) return;

    const posts = state.blogPosts.length ? state.blogPosts : FALLBACK_BLOG_POSTS;
    const post = posts.find((p) => p.slug === slug);
    if (!post) return;

    const dict = getDict();
    const isSameOpenPost = state.activeBlogSlug === slug && !readerView.classList.contains("is-hidden");
    state.activeBlogSlug = slug;

    const mdFile = (post.files && post.files[state.lang]) || (state.lang === "en" ? "en.md" : "zh.md");
    const fallbackFile = state.lang === "en" ? "zh.md" : "en.md";
    const basePath = `/blog/${post.slug}/`;
    const postTitle = (post.title && (post.title[state.lang] || post.title["zh-Hant"])) || post.slug;

    document.title = `${postTitle} // ${dict.meta.blogTitle}`;
    if (codeEl) codeEl.textContent = post.code || "LOG";
    if (dateEl) dateEl.textContent = post.date || "";
    if (fileEl) fileEl.textContent = `.${basePath}${mdFile}`;

    if (opts && opts.updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set("post", slug);
      window.history.pushState({ slug }, "", url.toString());
    }

    if (!isSameOpenPost) {
      teardownBlogToc();
      contentEl.innerHTML = `<p class="mono-tag">${escapeHtml(dict.blog.loading)}</p>`;
      swapBlogViews(listView, readerView, {
        instant: opts && opts.instant,
        onSwapped: () => window.scrollTo({ top: 0, behavior: "smooth" })
      });
    }

    try {
      let res = await fetch(`${basePath}${mdFile}`, { cache: "no-cache" });
      if (!res.ok) {
        res = await fetch(`${basePath}${fallbackFile}`, { cache: "no-cache" });
        if (res.ok && fileEl) fileEl.textContent = `.${basePath}${fallbackFile}`;
      }
      if (!res.ok) throw new Error("Markdown not found");
      const mdText = await res.text();
      if (state.activeBlogSlug !== slug) return;
      if (window.MarkdownRenderer) {
        contentEl.innerHTML = window.MarkdownRenderer.render(mdText, basePath);
        enhanceBlogReader(contentEl, dict);
      } else {
        contentEl.textContent = mdText;
        teardownBlogToc();
      }
    } catch (_) {
      if (state.activeBlogSlug !== slug) return;
      teardownBlogToc();
      contentEl.innerHTML = `<blockquote>${escapeHtml(dict.blog.loadError)}</blockquote>`;
    }
  }

  function closeBlogReader(updateUrl, opts) {
    const listView = document.getElementById("blog-list-view");
    const readerView = document.getElementById("blog-reader-view");
    if (!listView || !readerView) return;

    teardownBlogToc();
    state.activeBlogSlug = null;
    document.title = getDict().meta.blogTitle || getDict().meta.title;

    if (updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.delete("post");
      window.history.pushState({}, "", url.pathname + (url.search ? url.search : ""));
    }

    if (!readerView.classList.contains("is-hidden")) {
      swapBlogViews(readerView, listView, {
        instant: opts && opts.instant,
        onSwapped: () => {
          if (window.scrollY > 240) {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }
      });
    } else {
      listView.classList.remove("is-hidden");
    }
  }

  function checkBlogRoute(isInitial) {
    const readerView = document.getElementById("blog-reader-view");
    const isReaderOpen = !!(readerView && !readerView.classList.contains("is-hidden"));
    const params = new URLSearchParams(window.location.search);
    const postParam = params.get("post");
    if (postParam) {
      if (isReaderOpen && state.activeBlogSlug === postParam) return;
      openBlogPost(postParam, { updateUrl: false, instant: !!isInitial });
      return;
    }
    const hash = window.location.hash || "";
    if (hash.startsWith("#post/")) {
      const slug = decodeURIComponent(hash.slice("#post/".length));
      if (isReaderOpen && state.activeBlogSlug === slug) return;
      openBlogPost(slug, { updateUrl: false, instant: !!isInitial });
      return;
    }
    if (/^#sec-\d+$/.test(hash) && isReaderOpen && state.activeBlogSlug) {
      return;
    }
    closeBlogReader(false, { instant: !!isInitial });
  }

  function initBlogControls() {
    const searchEl = document.getElementById("blog-search");
    const clearBtn = document.getElementById("blog-search-clear");
    const syncClearBtn = () => {
      if (clearBtn && searchEl) {
        clearBtn.classList.toggle("is-hidden", !(searchEl.value || "").length);
      }
    };
    if (searchEl) {
      syncClearBtn();
      searchEl.addEventListener("input", (e) => {
        state.blogSearchQuery = e.target.value || "";
        syncClearBtn();
        renderBlogSection(getDict());
      });
    }
    if (clearBtn && searchEl) {
      clearBtn.addEventListener("click", () => {
        searchEl.value = "";
        state.blogSearchQuery = "";
        syncClearBtn();
        renderBlogSection(getDict());
        searchEl.focus();
      });
    }

    const backBtn = document.getElementById("blog-back-btn");
    if (backBtn) {
      backBtn.addEventListener("click", () => closeBlogReader(true));
    }

    const tocToggle = document.getElementById("blog-toc-toggle");
    const tocMobileList = document.getElementById("blog-toc-mobile-list");
    if (tocToggle && tocMobileList) {
      tocToggle.addEventListener("click", () => {
        const willOpen = tocMobileList.classList.contains("is-hidden");
        tocMobileList.classList.toggle("is-hidden", !willOpen);
        tocToggle.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });
    }

    window.addEventListener("popstate", () => checkBlogRoute(false));
  }

  /* --------------------------------------------------------------------------
     DEDICATED TOOLS PAGE (/tools/)
     -------------------------------------------------------------------------- */
  async function loadToolsManifest() {
    try {
      const res = await fetch("/tools/tools.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("Failed to load tools manifest");
      const list = await res.json();
      state.toolsList = Array.isArray(list) ? list : FALLBACK_TOOLS;
    } catch (_) {
      state.toolsList = FALLBACK_TOOLS;
    }
    renderToolsSection(getDict());
  }

  function renderToolsSection(dict) {
    const gridEl = document.getElementById("tools-grid");
    if (!gridEl) return;

    const list = state.toolsList.length ? state.toolsList : FALLBACK_TOOLS;

    const TOOL_ICONS = {
      "log-viewer": "document-view",
      "sbc-log-viewer": "activity",
      "kmb-eta": "bus"
    };

    gridEl.innerHTML = list
      .map((tool) => {
        const title = (tool.title && (tool.title[state.lang] || tool.title["zh-Hant"] || tool.title.en)) || tool.id;
        const desc = (tool.desc && (tool.desc[state.lang] || tool.desc["zh-Hant"] || tool.desc.en)) || "";
        const status = tool.status || "planned";
        const ic = TOOL_ICONS[tool.id] || (status === "slot" ? "add" : "terminal");
        const isReady = status === "ready" && tool.url;
        const statusText =
          status === "ready"
            ? dict.tools.readyLabel
            : status === "slot"
            ? dict.tools.slotLabel
            : dict.tools.plannedLabel;

        const toolHref = isReady
          ? tool.url.startsWith("/") || /^https?:/i.test(tool.url)
            ? tool.url
            : `/${tool.url}`
          : "";

        const actionHtml = isReady
          ? `<a href="${escapeHtml(toolHref)}" class="tool-launch-btn">
               <span>${escapeHtml(dict.tools.launchBtn)}</span>
               ${icon("launch", 16, "ibm-icon--arrow-ne")}
             </a>`
          : `<div class="tool-slot-badge">${escapeHtml(statusText)} // ./tools/</div>`;

        return `
          <article class="tool-card is-${escapeHtml(status)}">
            <div>
              <div class="tool-head-row">
                <div class="tool-icon-box">${icon(ic, 24)}</div>
                <div class="tool-top-meta">
                  <span class="tool-code">${escapeHtml(tool.code || "TOOL")}</span>
                  <span class="tool-status status-${escapeHtml(status)}">${escapeHtml(statusText)}</span>
                </div>
              </div>
              <h3 class="tool-name">${escapeHtml(title)}</h3>
              <p class="tool-desc">${escapeHtml(desc)}</p>
            </div>
            <div class="tool-foot">
              <div class="tag-row">
                ${(tool.tags || []).map((t) => `<span class="tech-tag">${escapeHtml(t)}</span>`).join("")}
              </div>
              ${actionHtml}
            </div>
          </article>
        `;
      })
      .join("");
  }

  /* --------------------------------------------------------------------------
     LIVE GITHUB API TELEMETRY (HOME PAGE)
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
      // Keep baked-in snapshot if offline or rate-limited
    }
  }

  /* --------------------------------------------------------------------------
     BOOT SEQUENCE, CLOCK & HERO CANVAS (HOME PAGE)
     -------------------------------------------------------------------------- */
  function runBootSequence() {
    const overlay = document.getElementById("boot-overlay");
    const bar = document.getElementById("boot-bar-fill");
    const pct = document.getElementById("boot-pct");
    const status = document.getElementById("boot-status");
    if (!overlay || !bar || !pct) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || window.__EF_TX_HANDOFF__) {
      overlay.classList.add("is-done");
      return;
    }

    let progress = 0;
    const stepTimer = window.setInterval(() => {
      progress = Math.min(100, progress + 25);
      bar.style.width = `${progress}%`;
      pct.textContent = `${String(progress).padStart(2, "0")}%`;
      if (progress >= 100) {
        window.clearInterval(stepTimer);
        if (status) status.textContent = getDict().boot.ready;
        window.setTimeout(() => {
          overlay.classList.add("is-done");
        }, 160);
      }
    }, 90);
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
      if (document.documentElement.classList.contains("ef-tx-busy")) {
        if (!reducedMotion) {
          window.requestAnimationFrame(drawFrame);
        }
        return;
      }

      ctx.clearRect(0, 0, width, height);

      ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(width * 0.74, height * 0.44, Math.min(width, height) * 0.28, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!reducedMotion) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;
        }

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
     SHARED NAV, SCROLL-SPY & UTILITIES
     -------------------------------------------------------------------------- */
  function initScrollAndNav() {
    const topNav = document.getElementById("top-nav");
    const sections = Array.from(document.querySelectorAll("main > section[id]"));
    const railDots = Array.from(document.querySelectorAll(".rail-dot[data-section]"));

    const onScroll = () => {
      if (topNav) {
        topNav.classList.toggle("scrolled", window.scrollY > 24);
      }

      if (railDots.length && sections.length) {
        const scrollMid = window.scrollY + window.innerHeight * 0.35;
        let activeId = sections[0].id;
        for (const sec of sections) {
          if (scrollMid >= sec.offsetTop) {
            activeId = sec.id;
          }
        }
        railDots.forEach((a) => a.classList.toggle("active", a.getAttribute("data-section") === activeId));
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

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
        { threshold: 0.08 }
      );
      revealEls.forEach((el) => io.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }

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

  function initSharedControls() {
    let pendingLang = null;
    const toggleLang = (e) => {
      const nextLang = (pendingLang || state.lang) === "zh-Hant" ? "en" : "zh-Hant";
      pendingLang = nextLang;
      const btn = e && e.currentTarget ? e.currentTarget : null;
      const runSwap = () => {
        pendingLang = null;
        applyLanguage(nextLang);
      };
      if (window.EFPageTransition && typeof window.EFPageTransition.switchLang === "function") {
        window.EFPageTransition.switchLang(nextLang, runSwap, btn);
      } else {
        runSwap();
      }
    };

    const langBtn = document.getElementById("lang-toggle");
    if (langBtn) langBtn.addEventListener("click", toggleLang);

    const mobileLangBtn = document.getElementById("mobile-lang-toggle");
    if (mobileLangBtn) mobileLangBtn.addEventListener("click", toggleLang);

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
          const svgEl = btn.querySelector(".ibm-icon");
          const checkSvg = icon("checkmark", 16);
          if (svgEl && checkSvg) {
            svgEl.outerHTML = checkSvg;
          }
          btn.classList.add("is-copied");
          window.clearTimeout(btn._copyTimer);
          btn._copyTimer = window.setTimeout(() => {
            const curSvg = btn.querySelector(".ibm-icon");
            const copySvg = icon("copy", 16);
            if (curSvg && copySvg) {
              curSvg.outerHTML = copySvg;
            }
            btn.classList.remove("is-copied");
          }, 1800);
          showToast(`${getDict().contact.copied}: ${value}`);
        } catch (_) {
          showToast(value);
        }
      });
    });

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

    const yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  /* --------------------------------------------------------------------------
     BOOTSTRAP
     -------------------------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", () => {
    applyLanguage(state.lang);
    initSharedControls();
    initScrollAndNav();

    if (PAGE_TYPE === "home") {
      initHeroCanvas();
      startHkClock();
      runBootSequence();
      syncGithubTelemetry();
    } else if (PAGE_TYPE === "blog") {
      initBlogControls();
      loadBlogManifest();
    } else if (PAGE_TYPE === "tools") {
      loadToolsManifest();
    }
  });
})();

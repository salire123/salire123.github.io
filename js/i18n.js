/**
 * Bilingual content dictionary (Traditional Chinese / English)
 * Data sourced from CV, LinkedIn, and GitHub (salire123)
 */
window.I18N_DATA = {
  "zh-Hant": {
    meta: {
      title: "Li Chun Ming (Simon) // 雲端工程師個人主頁",
      blogTitle: "技術網誌 // Li Chun Ming (Simon)",
      toolsTitle: "實用網頁工具箱 // Li Chun Ming (Simon)",
      description: "Li Chun Ming (Simon) — 雲端工程師、人工智能與教育科技學士，專注於 Microsoft Teams、AudioCodes SBC、Azure / GCP 及自動化方案。"
    },
    boot: {
      status: "正在初始化通訊協議 // SALIRE123.GITHUB.IO",
      ready: "終端驗證完成"
    },
    nav: {
      brandSub: "CLOUD OPS // HKG",
      home: "首頁",
      operator: "個人檔案",
      experience: "工作經歷",
      skills: "技術矩陣",
      projects: "開源專案",
      blog: "技術網誌",
      tools: "工具箱",
      contact: "聯絡方式",
      langSwitch: "EN"
    },
    hero: {
      protocolTag: "PROTOCOL // PORTFOLIO V4.0",
      statusOnline: "系統在線 // 可接受合作與職位機會",
      eyebrow: "雲端工程師 · 人工智能與教育科技學士",
      nameMain: "LI CHUN MING",
      nameAlias: "SIMON",
      subtitle: "具備逾兩年雲端通訊架構與企業協作工具實戰經驗，專精於 Microsoft Teams 部署、AudioCodes SBC 語音通訊維運，以及結合 AI 與自動化腳本提升企業運作效率。",
      ctaPrimary: "檢視開源專案",
      ctaSecondary: "聯絡我",
      cardHeader: "OPERATOR ID // 0750-6311",
      cardRole: "CLOUD ENGINEER",
      cardLoc: "香港 // HKG",
      cardEdu: "香港教育大學 BSc(Hons)",
      cardCert: "Azure AI & Azure 認證",
      cardStatusLabel: "當前職位",
      cardStatusVal: "SDS-TechGlobal Limited",
      bottomLabel: "CLOUD · VOICE · AI SYSTEMS",
      bottomSub: "AZURE / GCP / MS TEAMS / AUDIOCODES SBC / PYTHON",
      bottomCta: "探索任務檔案"
    },
    operator: {
      index: "02",
      code: "OPERATOR // DOSSIER",
      title: "個人檔案與學歷",
      lead: "積極主動的雲端工程師，結合數據中心管理基礎與人工智能學位背景，專注打造穩定、高效能的企業通訊與雲端基礎設施。",
      bioP1: "擁有超過兩年強化企業通訊基礎設施及協作工具的實務經驗。曾主導超過 100 名員工規模的 Microsoft Teams 導入與客製化配置，並負責管理與維護 AudioCodes Session Border Controller (SBC)，顯著提升語音通話品質並降低系統停機時間。",
      bioP2: "畢業於香港教育大學人工智能與教育科技理學士（榮譽）學位，並持有職業訓練局雲端系統及數據中心管理高級文憑，持續將雲端架構、Python 自動化與 AI 應用融入實際工程場景。",
      stats: [
        { value: "2+", label: "年雲端與 IT 實戰經驗" },
        { value: "100+", label: "企業協作支援用戶規模" },
        { value: "2x", label: "Microsoft Azure 官方認證" },
        { value: "17+", label: "GitHub 公開程式碼庫", dynamicKey: "publicRepos" }
      ],
      langTitle: "語言能力",
      languages: [
        { name: "粵語 (Cantonese)", level: "母語", pct: 100 },
        { name: "普通話 (Mandarin)", level: "中等", pct: 72 },
        { name: "英語 (English)", level: "基礎應用", pct: 55 }
      ],
      eduTitle: "學歷背景",
      education: [
        {
          code: "EDU-02",
          period: "2024 – 2026",
          degree: "人工智能與教育科技理學士（榮譽）",
          degreeEn: "Bachelor of Science (Honours): Artificial Intelligence and Educational Technology",
          school: "香港教育大學 (The Education University of Hong Kong)",
          status: "已畢業"
        },
        {
          code: "EDU-01",
          period: "2021 – 2023",
          degree: "雲端系統及數據中心管理高級文憑",
          degreeEn: "Higher Diploma: Cloud and Data Centre Administration",
          school: "職業訓練局 (Vocational Training Council)",
          status: "已完成"
        }
      ],
      certTitle: "專業認證",
      certs: [
        {
          code: "AI-900",
          issuer: "MICROSOFT CERTIFIED",
          name: "Azure AI Fundamentals",
          desc: "涵蓋機器學習核心概念、電腦視覺、自然語言處理及生成式 AI 雲端服務。"
        },
        {
          code: "AZ-900",
          issuer: "MICROSOFT CERTIFIED",
          name: "Azure Fundamentals",
          desc: "涵蓋雲端運算架構、Azure 核心服務、網路安全、合規性與成本管理。"
        }
      ]
    },
    experience: {
      index: "03",
      code: "MISSION // LOG",
      title: "工作經歷",
      subtitle: "選取部署紀錄以檢視各階段職責與成果摘要。",
      list: [
        {
          id: "dep-03",
          code: "DEP-03",
          status: "進行中",
          period: "09/2024 – 現在",
          role: "雲端工程師（兼職）",
          roleSub: "Cloud Engineer (Part-Time)",
          company: "SDS-TechGlobal Limited",
          location: "香港",
          summary: "在修讀學士學位期間持續支援企業雲端協作環境與語音閘道系統，確保跨部門通訊穩定運作。",
          highlights: [
            "針對不同部門需求客製化設定 Microsoft Teams，簡化內部溝通流程並提升團隊協作效率。",
            "提供及時且可靠的 IT 技術支援，快速排查並解決各類技術故障，保障業務不中斷。",
            "持續監控與維護 AudioCodes Session Border Controller (SBC)，優化語音通話品質並有效降低停機時間。"
          ],
          tags: ["Microsoft Teams", "AudioCodes SBC", "Enterprise IT Support", "Voice Monitoring"]
        },
        {
          id: "dep-02",
          code: "DEP-02",
          status: "已完成",
          period: "07/2023 – 08/2024",
          role: "雲端工程師（全職）",
          roleSub: "Cloud Engineer (Full-Time)",
          company: "SDS-TechGlobal Limited",
          location: "香港",
          summary: "負責企業級 Microsoft Teams 導入專案、SBC 語音基礎架構建置及端對端 IT 維運。",
          highlights: [
            "規劃並實施 Microsoft Teams 協作平台，為超過 100 名員工建立無縫的日常溝通與會議環境。",
            "提供端對端 IT 技術支援，涵蓋硬體、軟體與企業網路問題排查，確保營運順暢。",
            "架設並管理 AudioCodes Session Border Controller (SBC)，全面強化公司語音通訊基礎設施。"
          ],
          tags: ["Microsoft Teams Deployment", "AudioCodes SBC", "100+ Users", "Network & Hardware Ops"]
        },
        {
          id: "dep-01",
          code: "DEP-01",
          status: "已完成",
          period: "10/2022 – 06/2023",
          role: "初級資訊科技技術員",
          roleSub: "Junior IT Technician",
          company: "白沙灣遊艇會有限公司 (The Hebe Haven Yacht Club Limited)",
          location: "香港",
          summary: "參與新辦公分部網路基礎建設、日常技術支援與全公司電腦資產清點管理。",
          highlights: [
            "參與建置新辦公分部的網路基礎設施，確保分部順利投入運作。",
            "排查並解決各類現場技術問題，包括網路連線異常、終端設備與列印系統故障。",
            "建立並維護詳盡的公司電腦設備與 IT 資產清冊，提升資產追蹤透明度。"
          ],
          tags: ["Branch Network Setup", "IT Asset Inventory", "Troubleshooting", "Helpdesk"]
        }
      ]
    },
    skills: {
      index: "04",
      code: "TECHNICAL // ARSENAL",
      title: "核心技術矩陣",
      subtitle: "橫跨雲端平台、企業語音通訊、程式開發與系統維運的實戰技能組合。",
      categories: [
        {
          id: "CAT-01",
          name: "雲端運算平台",
          nameEn: "CLOUD COMPUTING",
          desc: "熟悉主流公有雲服務部署、雲端架構規劃與日常維運。",
          items: ["Microsoft Azure", "Google Cloud Platform (GCP)", "Cloud Web App Deployment", "Data Centre Administration"]
        },
        {
          id: "CAT-02",
          name: "企業語音與協作",
          nameEn: "VOICE & UNIFIED COMMS",
          desc: "專精企業級語音閘道及微軟協作生態系設定、監控與除錯。",
          items: ["Microsoft Teams", "AudioCodes SBC", "Ribbon Communications", "Call Quality & Telemetry"]
        },
        {
          id: "CAT-03",
          name: "程式開發與自動化",
          nameEn: "PROGRAMMING & WEB",
          desc: "透過 Python、PowerShell 及網頁技術打造自動化腳本與全端應用。",
          items: ["Python", "HTML / CSS", "TypeScript (Basic)", "JavaScript", "PowerShell", "Flask"]
        },
        {
          id: "CAT-04",
          name: "資料庫與系統維運",
          nameEn: "DATA & INFRASTRUCTURE",
          desc: "具備 Linux 作業系統操作、關聯式資料庫概念及企業網路故障排除能力。",
          items: ["Linux", "SQL", "Database Principles", "Enterprise Networking", "IT Asset Management"]
        }
      ]
    },
    projects: {
      index: "05",
      code: "FIELD // ARCHIVE",
      title: "GitHub 開源與技術專案",
      subtitle: "精選自 github.com/salire123 的實作專案，涵蓋網路評估分析、全端微服務、AI 提示詞工程與自動化工具。",
      syncLabel: "GITHUB API 狀態",
      syncLive: "已同步即時數據",
      syncCached: "已載入檔案快照",
      viewRepo: "前往 REPO",
      viewAllGithub: "瀏覽全部 GITHUB 專案",
      filters: [
        { key: "all", label: "全部專案" },
        { key: "cloud-ai", label: "雲端 / AI" },
        { key: "web-app", label: "網頁與應用" },
        { key: "automation", label: "自動化腳本" }
      ],
      items: [
        {
          code: "ARC-01",
          repo: "MS_Teams_network_assessment_report",
          title: "MS Teams 網路評估報表自動化",
          category: "cloud-ai",
          language: "Python",
          year: "2025",
          stars: 0,
          featured: true,
          desc: "針對 Microsoft Teams 網路評估數據所開發的 Python 自動化解析與報表產生工具，將原始網路診斷資料轉換為結構化分析結果，直接對應企業語音通訊維運需求。",
          tags: ["Python", "MS Teams", "Network Analytics"]
        },
        {
          code: "ARC-02",
          repo: "INR4087_group_Project",
          title: "微服務社群媒體全端平台",
          category: "web-app",
          language: "Python",
          year: "2025",
          stars: 0,
          featured: true,
          desc: "採用微服務架構與 Python Flask 打造的全端社群平台，具備會員註冊驗證、多媒體貼文發佈、留言按讚、瀏覽歷程追蹤與數據分析模組。",
          tags: ["Python", "Flask", "Microservices", "Analytics"]
        },
        {
          code: "ARC-03",
          repo: "Chatgpt-Prompt-by-salire",
          title: "ChatGPT 提示詞工程指南",
          category: "cloud-ai",
          language: "Prompt / Docs",
          year: "2026",
          stars: 10,
          featured: true,
          desc: "獲 10+ Stars 的實戰提示詞集合，收錄 Stable Diffusion 繪圖提示生成、角色扮演框架與結構化 AI 對話模板。",
          tags: ["Prompt Engineering", "GenAI", "Stable Diffusion"]
        },
        {
          code: "ARC-04",
          repo: "dsh-rimlist",
          title: "dsh-rimlist 模組管理器",
          category: "web-app",
          language: "JavaScript",
          year: "2026",
          stars: 0,
          featured: false,
          desc: "專為 RimWorld 打造的模組管理工具，內建每次寫入前自動備份 ModsConfig.xml 的安全保護機制與雙語使用文件。",
          tags: ["JavaScript", "Tooling", "Backup Safety"]
        },
        {
          code: "ARC-05",
          repo: "talk-with-chat-gpt-webui",
          title: "Talk-With-ChatGPT WebUI",
          category: "cloud-ai",
          language: "Python",
          year: "2023",
          stars: 3,
          featured: false,
          desc: "整合 OpenAI GPT API 的對話網頁介面，支援連續上下文記憶機制，提供流暢的自然語言互動體驗。",
          tags: ["Python", "OpenAI API", "WebUI"]
        },
        {
          code: "ARC-06",
          repo: "mihoyo-daily-Check-in-app-script",
          title: "Google Apps Script 自動簽到與 Discord 通知",
          category: "automation",
          language: "JavaScript",
          year: "2023",
          stars: 0,
          featured: false,
          desc: "部署於 Google Apps Script 的雲端排程腳本，自動執行每日簽到流程並透過 Discord Webhook 即時回報執行狀態。",
          tags: ["Google Apps Script", "Automation", "Discord Webhook"]
        },
        {
          code: "ARC-07",
          repo: "my-setup",
          title: "Windows 開發環境備份與一鍵還原腳本",
          category: "automation",
          language: "PowerShell",
          year: "2023",
          stars: 0,
          featured: false,
          desc: "透過 export.ps1 與 run.ps1 兩組 PowerShell 腳本，快速匯出本機環境配置並自動安裝必要工具，縮短重灌與佈署時間。",
          tags: ["PowerShell", "Windows Ops", "IaC"]
        },
        {
          code: "ARC-08",
          repo: "officepcsetupscript",
          title: "企業辦公電腦自動化部署腳本",
          category: "automation",
          language: "PowerShell",
          year: "2023",
          stars: 0,
          featured: false,
          desc: "專為辦公室環境設計的 PowerShell 5.1+ 自動化初始化工具，批次安裝常用辦公軟體與標準系統設定。",
          tags: ["PowerShell", "IT Deployment", "Endpoint"]
        }
      ]
    },
    blog: {
      index: "02",
      code: "SALIRE.STREAM // BLOG",
      title: "技術網誌與筆記",
      subtitle: "以 Markdown 撰寫的繁英雙語技術紀錄，每篇文章存放於 ./blog/{title}/ 並搭配獨立 ./img/ 圖庫。",
      readArticle: "閱讀全文",
      postCountUnit: "篇文章",
      onThisPage: "本頁目錄",
      copyCode: "複製",
      copiedCode: "已複製",
      backToList: "返回文章列表",
      closeReader: "關閉閱讀器",
      searchPlaceholder: "搜尋關鍵字或標籤...",
      clearSearch: "清除搜尋",
      indexCode: "檔案索引 // INDEX",
      featuredBadge: "最新精選 // LATEST",
      colMeta: "編號 / 日期",
      colEntry: "文章標題與摘要",
      tagsTitle: "主題標籤",
      resetFilters: "清除篩選",
      activeFilterPrefix: "已篩選",
      readTimePrefix: "約 ",
      readTimeUnit: " 分鐘閱讀",
      copyLink: "複製連結",
      copiedLink: "已複製連結",
      backToTop: "回到頂部",
      prevPost: "上一篇",
      nextPost: "下一篇",
      allPostsLabel: "全部技術文章",
      allPostsSub: "返回技術網誌索引",
      bilingualBadge: "繁中 / EN 雙語",
      loading: "正在載入 Markdown 文章...",
      loadError: "無法載入此文章（若於本機直接以 file:// 開啟，請透過本機 HTTP 伺服器或 GitHub Pages 瀏覽）。",
      empty: "目前沒有符合條件的文章。",
      folderHint: "文章目錄規範：./blog/{title}/zh.md · en.md · img/",
      filters: [
        { key: "all", label: "全部文章" },
        { key: "cloud", label: "雲端與通訊" },
        { key: "notes", label: "系統與筆記" }
      ]
    },
    tools: {
      index: "03",
      code: "SALIRE.STREAM // TOOLS",
      title: "實用網頁工具箱",
      subtitle: "集中放置自製純前端 WebApp 小工具（如 Log 檢視器、診斷分析器等），所有運算皆於瀏覽器本地執行。",
      launchBtn: "啟動工具",
      plannedLabel: "規劃中",
      slotLabel: "預留插槽",
      readyLabel: "可用",
      extNote: "擴充方式：於 ./tools/{tool-name}/ 建立獨立頁面並登記於 ./tools/tools.json"
    },
    contact: {
      index: "06",
      code: "COMMS // TERMINAL",
      title: "建立通訊連線",
      lead: "歡迎就雲端工程、企業通訊架構（MS Teams / SBC）、AI 應用或職位機會與我聯繫。",
      emailLabel: "電子郵件",
      phoneLabel: "聯絡電話（香港）",
      linkedinLabel: "LINKEDIN 檔案",
      githubLabel: "GITHUB 主頁",
      copyBtn: "複製",
      copied: "已複製到剪貼簿",
      openBtn: "開啟連結",
      directMailBtn: "發送電子郵件",
      footerLeft: "LI CHUN MING (SIMON) // CLOUD ENGINEERING PORTFOLIO",
      footerRight: "ENDFIELD-INSPIRED TACTICAL INTERFACE · DEPLOYED ON GITHUB PAGES"
    }
  },

  "en": {
    meta: {
      title: "Li Chun Ming (Simon) // Cloud Engineer Portfolio",
      blogTitle: "Blog // Li Chun Ming (Simon)",
      toolsTitle: "WebApp Tools // Li Chun Ming (Simon)",
      description: "Li Chun Ming (Simon) — Proactive Cloud Engineer and AI & Educational Technology graduate specializing in Microsoft Teams, AudioCodes SBC, Azure/GCP, and automation."
    },
    boot: {
      status: "INITIALIZING PROTOCOL // SALIRE123.GITHUB.IO",
      ready: "TERMINAL VERIFIED"
    },
    nav: {
      brandSub: "CLOUD OPS // HKG",
      home: "HOME",
      operator: "OPERATOR",
      experience: "MISSION LOG",
      skills: "ARSENAL",
      projects: "ARCHIVE",
      blog: "BLOG",
      tools: "TOOLS",
      contact: "COMMS",
      langSwitch: "繁中"
    },
    hero: {
      protocolTag: "PROTOCOL // PORTFOLIO V4.0",
      statusOnline: "SYSTEM ONLINE // OPEN TO OPPORTUNITIES",
      eyebrow: "CLOUD ENGINEER · BSc(Hons) AI & EDUCATIONAL TECHNOLOGY",
      nameMain: "LI CHUN MING",
      nameAlias: "SIMON",
      subtitle: "Proactive Cloud Engineer with 2+ years of hands-on experience strengthening enterprise communication infrastructure — from 100+ user Microsoft Teams rollouts and AudioCodes SBC operations to AI and automation engineering.",
      ctaPrimary: "EXPLORE PROJECTS",
      ctaSecondary: "CONTACT TERMINAL",
      cardHeader: "OPERATOR ID // 0750-6311",
      cardRole: "CLOUD ENGINEER",
      cardLoc: "HONG KONG // HKG",
      cardEdu: "EdUHK BSc(Hons) Graduate",
      cardCert: "Azure AI & Azure Certified",
      cardStatusLabel: "CURRENT DEPLOYMENT",
      cardStatusVal: "SDS-TechGlobal Limited",
      bottomLabel: "CLOUD · VOICE · AI SYSTEMS",
      bottomSub: "AZURE / GCP / MS TEAMS / AUDIOCODES SBC / PYTHON",
      bottomCta: "ACCESS DOSSIER"
    },
    operator: {
      index: "02",
      code: "OPERATOR // DOSSIER",
      title: "PROFILE & CREDENTIALS",
      lead: "Bridging cloud infrastructure administration, unified voice engineering, and applied artificial intelligence to build resilient enterprise systems.",
      bioP1: "Proactive Cloud Engineer with over two years of experience enhancing communication infrastructure and collaboration tools. Implemented and customized Microsoft Teams to enable seamless collaboration for 100+ employees, and managed AudioCodes Session Border Controller (SBC) systems to maximize call quality and minimize downtime.",
      bioP2: "Graduated with a Bachelor of Science (Honours) in Artificial Intelligence and Educational Technology from The Education University of Hong Kong, building on a Higher Diploma in Cloud and Data Centre Administration from VTC.",
      stats: [
        { value: "2+", label: "Years Cloud & IT Experience" },
        { value: "100+", label: "Workforce Enabled on Teams" },
        { value: "2x", label: "Microsoft Azure Certified" },
        { value: "17+", label: "Public GitHub Repositories", dynamicKey: "publicRepos" }
      ],
      langTitle: "LANGUAGE PROFICIENCY",
      languages: [
        { name: "Cantonese", level: "Native", pct: 100 },
        { name: "Mandarin", level: "Moderate", pct: 72 },
        { name: "English", level: "Basic", pct: 55 }
      ],
      eduTitle: "EDUCATION RECORD",
      education: [
        {
          code: "EDU-02",
          period: "2024 – 2026",
          degree: "Bachelor of Science (Honours): Artificial Intelligence and Educational Technology",
          degreeEn: "The Education University of Hong Kong (EdUHK)",
          school: "The Education University of Hong Kong",
          status: "GRADUATED"
        },
        {
          code: "EDU-01",
          period: "2021 – 2023",
          degree: "Higher Diploma: Cloud and Data Centre Administration",
          degreeEn: "Vocational Training Council (VTC)",
          school: "Vocational Training Council",
          status: "COMPLETED"
        }
      ],
      certTitle: "CERTIFICATIONS",
      certs: [
        {
          code: "AI-900",
          issuer: "MICROSOFT CERTIFIED",
          name: "Azure AI Fundamentals",
          desc: "Validated foundation in machine learning workloads, computer vision, NLP, and generative AI services on Azure."
        },
        {
          code: "AZ-900",
          issuer: "MICROSOFT CERTIFIED",
          name: "Azure Fundamentals",
          desc: "Validated mastery of cloud concepts, core Azure architecture, security, compliance, and cloud governance."
        }
      ]
    },
    experience: {
      index: "03",
      code: "MISSION // LOG",
      title: "CAREER DEPLOYMENTS",
      subtitle: "Select a deployment node to inspect responsibilities, operational scope, and engineering impact.",
      list: [
        {
          id: "dep-03",
          code: "DEP-03",
          status: "ACTIVE",
          period: "09/2024 – PRESENT",
          role: "Cloud Engineer (Part-Time)",
          roleSub: "SDS-TechGlobal Limited",
          company: "SDS-TechGlobal Limited",
          location: "Hong Kong",
          summary: "Sustaining multi-department Microsoft Teams customization, enterprise voice reliability, and rapid IT incident resolution alongside BSc(Hons) studies.",
          highlights: [
            "Customized Microsoft Teams settings to streamline communication and teamwork across multiple departments.",
            "Delivered timely IT support, resolving most technical issues rapidly to maintain operational continuity.",
            "Monitored and maintained AudioCodes Session Border Controller (SBC), improving call quality and reducing downtime."
          ],
          tags: ["Microsoft Teams", "AudioCodes SBC", "Enterprise IT Support", "Voice Monitoring"]
        },
        {
          id: "dep-02",
          code: "DEP-02",
          status: "COMPLETED",
          period: "07/2023 – 08/2024",
          role: "Cloud Engineer (Full-Time)",
          roleSub: "SDS-TechGlobal Limited",
          company: "SDS-TechGlobal Limited",
          location: "Hong Kong",
          summary: "Led end-to-end Microsoft Teams deployment for 100+ staff, AudioCodes SBC setup, and comprehensive infrastructure support.",
          highlights: [
            "Implemented Microsoft Teams across the organization, enabling seamless communication for a workforce of over 100 employees.",
            "Provided end-to-end IT support, troubleshooting hardware, software, and network issues to keep daily operations running smoothly.",
            "Set up and managed AudioCodes Session Border Controller (SBC) for a resilient communication infrastructure."
          ],
          tags: ["Microsoft Teams Deployment", "AudioCodes SBC", "100+ Users", "Network & Hardware Ops"]
        },
        {
          id: "dep-01",
          code: "DEP-01",
          status: "COMPLETED",
          period: "10/2022 – 06/2023",
          role: "Junior IT Technician",
          roleSub: "The Hebe Haven Yacht Club Limited",
          company: "The Hebe Haven Yacht Club Limited",
          location: "Hong Kong",
          summary: "Deployed branch office network infrastructure, resolved frontline technical incidents, and maintained full hardware inventory.",
          highlights: [
            "Built and configured network infrastructure for a new office branch.",
            "Troubleshot and resolved diverse technical issues including connectivity, workstation, and printing problems.",
            "Maintained a detailed inventory of all company computer assets for lifecycle tracking."
          ],
          tags: ["Branch Network Setup", "IT Asset Inventory", "Troubleshooting", "Helpdesk"]
        }
      ]
    },
    skills: {
      index: "04",
      code: "TECHNICAL // ARSENAL",
      title: "CAPABILITY MATRIX",
      subtitle: "Cross-disciplinary engineering toolkit spanning cloud platforms, enterprise voice infrastructure, scripting, and data systems.",
      categories: [
        {
          id: "CAT-01",
          name: "Cloud Computing",
          nameEn: "INFRASTRUCTURE",
          desc: "Deploying, managing, and optimizing cloud services and web applications across major hyperscalers.",
          items: ["Microsoft Azure", "Google Cloud Platform (GCP)", "Cloud Web App Development", "Data Centre Administration"]
        },
        {
          id: "CAT-02",
          name: "Voice & Unified Comms",
          nameEn: "TELECOM & COLLAB",
          desc: "Enterprise voice routing, SBC administration, and large-scale collaboration platform rollout.",
          items: ["Microsoft Teams", "AudioCodes SBC", "Ribbon Communications", "Call Quality & Telemetry"]
        },
        {
          id: "CAT-03",
          name: "Development & Scripting",
          nameEn: "CODE & AUTOMATION",
          desc: "Automating operational workflows, building full-stack web tools, and integrating AI APIs.",
          items: ["Python", "HTML / CSS", "TypeScript (Basic)", "JavaScript", "PowerShell", "Flask"]
        },
        {
          id: "CAT-04",
          name: "Data & Systems",
          nameEn: "OPS & STORAGE",
          desc: "Linux system operations, relational SQL design, branch networking, and IT asset governance.",
          items: ["Linux", "SQL", "Database Principles", "Enterprise Networking", "IT Asset Management"]
        }
      ]
    },
    projects: {
      index: "05",
      code: "FIELD // ARCHIVE",
      title: "GITHUB PROJECTS",
      subtitle: "Selected repositories from github.com/salire123 spanning Teams network analytics, microservices web apps, prompt engineering, and endpoint automation.",
      syncLabel: "GITHUB API TELEMETRY",
      syncLive: "LIVE METRICS SYNCED",
      syncCached: "SNAPSHOT LOADED",
      viewRepo: "OPEN REPO",
      viewAllGithub: "VIEW ALL ON GITHUB",
      filters: [
        { key: "all", label: "ALL" },
        { key: "cloud-ai", label: "CLOUD / AI" },
        { key: "web-app", label: "WEB & APPS" },
        { key: "automation", label: "AUTOMATION" }
      ],
      items: [
        {
          code: "ARC-01",
          repo: "MS_Teams_network_assessment_report",
          title: "MS Teams Network Assessment Reporter",
          category: "cloud-ai",
          language: "Python",
          year: "2025",
          stars: 0,
          featured: true,
          desc: "Automated Python pipeline that ingests Microsoft Teams network assessment telemetry and outputs structured diagnostic reports for voice & collaboration engineering.",
          tags: ["Python", "MS Teams", "Network Analytics"]
        },
        {
          code: "ARC-02",
          repo: "INR4087_group_Project",
          title: "Microservices Social Media Platform",
          category: "web-app",
          language: "Python",
          year: "2025",
          stars: 0,
          featured: true,
          desc: "Full-stack microservices application built with Python Flask supporting authentication, multimedia posts, commenting, liking, history tracking, and analytics.",
          tags: ["Python", "Flask", "Microservices", "Analytics"]
        },
        {
          code: "ARC-03",
          repo: "Chatgpt-Prompt-by-salire",
          title: "ChatGPT Prompt Engineering Collection",
          category: "cloud-ai",
          language: "Prompt / Docs",
          year: "2026",
          stars: 10,
          featured: true,
          desc: "10+ star curated prompt library covering Stable Diffusion prompt synthesis, structured persona design, and productive LLM conversation patterns.",
          tags: ["Prompt Engineering", "GenAI", "Stable Diffusion"]
        },
        {
          code: "ARC-04",
          repo: "dsh-rimlist",
          title: "dsh-rimlist Mod Manager",
          category: "web-app",
          language: "JavaScript",
          year: "2026",
          stars: 0,
          featured: false,
          desc: "RimWorld mod management tool featuring automatic pre-write ModsConfig.xml backups, clean workflow controls, and bilingual documentation.",
          tags: ["JavaScript", "Tooling", "Backup Safety"]
        },
        {
          code: "ARC-05",
          repo: "talk-with-chat-gpt-webui",
          title: "Talk-With-ChatGPT WebUI",
          category: "cloud-ai",
          language: "Python",
          year: "2023",
          stars: 3,
          featured: false,
          desc: "Interactive conversational web application powered by OpenAI's GPT API with persistent multi-turn dialogue memory.",
          tags: ["Python", "OpenAI API", "WebUI"]
        },
        {
          code: "ARC-06",
          repo: "mihoyo-daily-Check-in-app-script",
          title: "Serverless Daily Check-in & Discord Notifier",
          category: "automation",
          language: "JavaScript",
          year: "2023",
          stars: 0,
          featured: false,
          desc: "Scheduled Google Apps Script automation that handles daily check-ins in the cloud and dispatches real-time status alerts via Discord webhooks.",
          tags: ["Google Apps Script", "Automation", "Discord Webhook"]
        },
        {
          code: "ARC-07",
          repo: "my-setup",
          title: "Windows Dev Environment Backup & Restore",
          category: "automation",
          language: "PowerShell",
          year: "2023",
          stars: 0,
          featured: false,
          desc: "Dual PowerShell scripts (export.ps1 & run.ps1) automating Windows workstation configuration backup, tool installation, and rapid restoration.",
          tags: ["PowerShell", "Windows Ops", "IaC"]
        },
        {
          code: "ARC-08",
          repo: "officepcsetupscript",
          title: "Office PC Provisioning Script",
          category: "automation",
          language: "PowerShell",
          year: "2023",
          stars: 0,
          featured: false,
          desc: "PowerShell 5.1+ endpoint automation script designed to standardize software installation and system configurations for office workstations.",
          tags: ["PowerShell", "IT Deployment", "Endpoint"]
        }
      ]
    },
    blog: {
      index: "02",
      code: "SALIRE.STREAM // BLOG",
      title: "MARKDOWN BLOG",
      subtitle: "Bilingual technical write-ups authored in Markdown under ./blog/{title}/ with dedicated ./img/ asset folders.",
      readArticle: "READ ARTICLE",
      postCountUnit: "POSTS",
      onThisPage: "ON THIS PAGE",
      copyCode: "COPY",
      copiedCode: "COPIED",
      backToList: "BACK TO POSTS",
      closeReader: "CLOSE READER",
      searchPlaceholder: "Search posts...",
      clearSearch: "Clear search",
      indexCode: "ARCHIVE // INDEX",
      featuredBadge: "LATEST // FEATURED",
      colMeta: "CODE / DATE",
      colEntry: "ENTRY / SUMMARY",
      tagsTitle: "FILTER BY TAG",
      resetFilters: "RESET",
      activeFilterPrefix: "FILTERED",
      readTimePrefix: "",
      readTimeUnit: " MIN READ",
      copyLink: "COPY LINK",
      copiedLink: "LINK COPIED",
      backToTop: "BACK TO TOP",
      prevPost: "PREVIOUS",
      nextPost: "NEXT",
      allPostsLabel: "ALL ARTICLES",
      allPostsSub: "Return to blog index",
      bilingualBadge: "BILINGUAL MD",
      loading: "LOADING MARKDOWN DISPATCH...",
      loadError: "Unable to fetch this Markdown file (if opening locally via file://, please preview over HTTP or GitHub Pages).",
      empty: "No articles match this filter yet.",
      folderHint: "STRUCTURE: ./blog/{title}/zh.md · en.md · img/",
      filters: [
        { key: "all", label: "ALL POSTS" },
        { key: "cloud", label: "CLOUD & VOICE" },
        { key: "notes", label: "NOTES" }
      ]
    },
    tools: {
      index: "03",
      code: "SALIRE.STREAM // TOOLS",
      title: "WEBAPP TOOLS LAB",
      subtitle: "Dedicated hub for lightweight browser-based utilities such as log file readers and operational diagnostic apps.",
      launchBtn: "LAUNCH TOOL",
      plannedLabel: "PLANNED",
      slotLabel: "OPEN SLOT",
      readyLabel: "ONLINE",
      extNote: "EXTENDABLE: Add a folder under ./tools/{tool-name}/ and register it in ./tools/tools.json"
    },
    contact: {
      index: "06",
      code: "COMMS // TERMINAL",
      title: "ESTABLISH CONNECTION",
      lead: "Available for Cloud Engineering, Unified Communications (MS Teams / SBC), AI solutions, and technical collaborations.",
      emailLabel: "EMAIL DISPATCH",
      phoneLabel: "DIRECT LINE (HK)",
      linkedinLabel: "LINKEDIN PROFILE",
      githubLabel: "GITHUB PROFILE",
      copyBtn: "COPY",
      copied: "COPIED TO CLIPBOARD",
      openBtn: "OPEN LINK",
      directMailBtn: "SEND EMAIL",
      footerLeft: "LI CHUN MING (SIMON) // CLOUD ENGINEERING PORTFOLIO",
      footerRight: "ENDFIELD-INSPIRED TACTICAL INTERFACE · DEPLOYED ON GITHUB PAGES"
    }
  }
};

(function (root) {
  'use strict';

  const STORAGE_LANG_KEY = 'simon_portfolio_lang';

  const DICT = {
    'zh-Hant': {
      pageTitle: 'SBC 日誌分析器 (AudioCodes / Ribbon)',
      backTools: '← 工具箱',
      backToolsTitle: '返回實用網頁工具箱',
      brandTitle: 'SBC 日誌分析器',
      fileMetaEmpty: '未載入日誌檔案（支援 AudioCodes / Ribbon 日誌拖放或點擊開啟）',
      openLog: '📂 開啟日誌',
      demoAc: '⚡ 範例: AudioCodes',
      demoAcTitle: '載入 AudioCodes 範例日誌',
      demoRibbon: '⚡ 範例: Ribbon',
      demoRibbonTitle: '載入 Ribbon SBC 範例日誌',
      layoutAria: '檢視模式',
      layoutSplit: 'FLOW + RAW',
      layoutFlow: '僅 FLOW',
      layoutRaw: '僅 RAW',
      langSwitch: 'EN',
      langSwitchTitle: 'Switch to English',
      themeTitle: '切換介面主題',
      themeEndfieldDark: '⚡ 終末地 · 工業暗黑',
      themeEndfieldLight: '🟨 終末地 · 協議純白',
      themeBaStyle: '💠 碧藍檔案 · BA Style',
      themeDark: '🌙 深邃夜空',
      themeMidnight: '💻 極客終端',
      themeOcean: '🌊 海洋藍調',
      themeLight: '☀️ 明亮辦公',
      themeWarm: '📜 護眼暖紙',
      searchPlaceholder: '搜尋號碼 / Call-ID / SID / IP / 介面...',
      clearSearchTitle: '清除搜尋',
      filterAll: '全部',
      filterCalls: 'Call',
      filterRedirects: 'Redirects',
      filterRefer: 'Refer',
      filterReg: 'Registers',
      filterOptions: 'Options',
      filterSub: 'Subscribes',
      filterTrunk: 'Trunk',
      filterFail: '異常/告警',
      sessionsTitle: '會話列表',
      sessionsCount: '{n} 條',
      emptySessionsLine1: '請開啟或拖入 AudioCodes / Ribbon SBC 日誌檔案',
      emptySessionsLine2: '也可點擊上方範例按鈕快速體驗',
      noMatchSessions: '沒有匹配的會話，請調整篩選條件或切換至「全部」',
      sessionMsgCount: '{n} 訊息',
      splitterFlowTitle: '拖曳調整會話列表寬度',
      splitterLadderTitle: '拖曳調整時序圖與詳情高度',
      splitterMainTitle: '拖曳調整 FLOW 與 RAW 寬度',
      ladderTitle: 'FLOW 時序圖',
      ladderSubtitleEmpty: '請選擇左側會話',
      mergeIpCols: '合併同 IP 埠口列',
      showInlineEvents: '顯示路由/媒體事件',
      ladderEmpty: '選擇左側會話後，在此顯示 SIP 呼叫流程圖',
      tabSip: 'SIP / Trunk 詳情',
      tabCdr: 'CDR 話單 & 媒體品質',
      tabEvents: 'SBC 內部事件',
      jumpRaw: '定位到 RAW ↗',
      jumpRawTitle: '在右側 RAW 面板中定位',
      copySip: '複製 SIP',
      copySipTitle: '複製目前 SIP 訊息原文',
      copiedSip: '✓ 已複製',
      detailEmpty: '點擊時序圖中的任意 SIP 訊息查看 Header 與 SDP 詳情',
      rawTitle: 'RAW 原始日誌',
      rawLinesCount: '{n} 行',
      rawLinesFiltered: '顯示 {showing} / {total} 行',
      rawOnlySid: '僅看當前 SID',
      rawOnlySidTitle: '僅顯示目前選中會話 (SID) 的原始日誌列',
      rawSearchPlaceholder: 'RAW 搜尋關鍵字...',
      rawPrevTitle: '上一個匹配',
      rawNextTitle: '下一個匹配',
      dropTitle: '放開滑鼠以載入 AudioCodes / Ribbon SBC 日誌',
      dropSubtitle: '所有解析均在本地瀏覽器中完成，不會上傳至外部伺服器',
      vendorRibbon: 'Ribbon SBC 日誌',
      vendorAudioCodes: 'AudioCodes SBC 日誌',
      vendorUnknown: '未知格式日誌',
      vendorShortGeneric: '通用',
      fileMetaLoaded: '[{vendor}] {fileName} · {lines} 行 · {calls} 通話 / {sessions} 會話 ({ms}ms)',
      demoAcFileName: 'AudioCodes 範例日誌 (Demo)',
      demoRibbonFileName: 'Ribbon 範例日誌 (Demo)',
      seqTimeCol: '時間 / 間隔',
      seqEmptyMsgs: '此會話暫無 SIP 訊息',
      trunkDirOut: 'SBC/GW 發送 PSTN 信令 → {remote} ({ifName} · {transport})',
      trunkDirIn: 'SBC/GW 收到 PSTN 信令 ← {remote} ({ifName} · {transport})',
      rawLineSingle: 'RAW 第 {line} 行',
      rawLineRange: 'RAW 第 {start}-{end} 行',
      trunkCardTitle: 'Trunk / ISDN 信令參數',
      trunkEventLabel: '信令事件',
      trunkChannelLabel: 'Trunk / B-Channel',
      trunkPartiesLabel: '主叫 / 被叫號碼',
      trunkCauseLabel: '原因碼 (Cause)',
      rawLogLineTitle: '原始日誌行',
      detailSelectPrompt: '點擊上方時序圖中的任意 SIP 或 Trunk 訊息查看詳細資訊',
      sipDirIn: '收到來自 {remote} → 介面 #{ifId} ({ifName} / {transport})',
      sipDirOut: '發送至 {remote} ← 介面 #{ifId} ({ifName} / {transport})',
      mediaStreamTitle: '媒體流 ({type})',
      mediaAddrLabel: '媒體位址',
      mediaProtoLabel: '傳輸協議',
      mediaCodecLabel: '編碼格式',
      secInfoTitle: 'SRTP 加密 & ICE 資訊',
      iceCandidates: '候選位址 {n} 條',
      sipRawTitle: 'SIP 報文原文',
      noSessionSelected: '未選擇會話',
      noCdrRecords: '目前會話無 CALL_END / MEDIA_END 話單統計記錄（如 OPTIONS 或未結束通話）',
      cdrTrunkLabel: 'Trunk / 通道',
      cdrIpGroupLabel: 'IP Group / 介面',
      cdrGwMediaLabel: '閘道媒體 (RTP)',
      cdrCardGwTitle: '閘道 CDR 話單 Leg #{leg} ({orig})',
      cdrCardTitle: 'CDR 話單 Leg #{leg} ({orig})',
      cdrSrcDstLabel: '來源 → 目的',
      cdrPartiesLabel: '主叫 / 被叫',
      cdrSetupConnLabel: '建立 / 接通時間',
      cdrNotConnected: '未接通',
      cdrRelDurLabel: '釋放時間 / 時長',
      cdrDurationSec: '{sec} 秒',
      cdrTermReasonLabel: '掛斷原因',
      cdrBeforeMapLabel: '變換前 SrcURI',
      mediaReportTitle: '媒體品質報告 Leg #{leg} (CID {cid})',
      mediaTranscodeLabel: '編碼 / 轉碼',
      mediaLocalRtpLabel: '本端 RTP',
      mediaRemoteRtpLabel: '遠端 / Latched RTP',
      mediaPacketsLabel: '收發封包數 (In / Out)',
      mediaLossLabel: '遺失封包 (Local / Remote)',
      mediaDelayJitterLabel: '延遲 / 抖動',
      eventsEmpty: '暫無擷取到的 SBC 內部關鍵事件',
      rawJumpCallTitle: '點擊跳轉至此通話',
      rawJumpSessionTitle: '點擊跳轉至此會話',
      'event.routeMatch': '路由匹配',
      'event.trunkRoute': 'Trunk 路由',
      'event.gwDirection': '閘道呼叫方向',
      'event.routeFail': '路由結束/未匹配',
      'event.classify': '來源分類',
      'event.manip': '號碼/主機變換',
      'event.manipNum': '號碼變換',
      'event.targetAddr': '目標位址',
      'event.nat': 'NAT 轉換',
      'event.natMap': 'NAT 映射',
      'event.media': '媒體/通道',
      'event.mediaRes': '媒體/資源',
      'event.warn': '告警/異常',
      'event.syslogWarn': 'Syslog 告警',
      'status.connected': '已接通 · {dur}s',
      'status.cancelled': '未接聽 / CANCEL',
      'status.ongoing': '進行中 / 未完成',
      'status.regOk': '200 註冊成功',
      'status.regAuth': '401/407 鑑權',
    },
    en: {
      pageTitle: 'SBC Log Analyzer (AudioCodes / Ribbon)',
      backTools: '← Tools',
      backToolsTitle: 'Back to Web Tools Hub',
      brandTitle: 'SBC Log Analyzer',
      fileMetaEmpty: 'No log loaded (drag & drop or open an AudioCodes / Ribbon log)',
      openLog: '📂 Open Log',
      demoAc: '⚡ Demo: AudioCodes',
      demoAcTitle: 'Load AudioCodes sample log',
      demoRibbon: '⚡ Demo: Ribbon',
      demoRibbonTitle: 'Load Ribbon SBC sample log',
      layoutAria: 'View Layout',
      layoutSplit: 'FLOW + RAW',
      layoutFlow: 'FLOW Only',
      layoutRaw: 'RAW Only',
      langSwitch: '中文',
      langSwitchTitle: '切換至繁體中文',
      themeTitle: 'Switch UI Theme',
      themeEndfieldDark: '⚡ Endfield · Industrial Dark',
      themeEndfieldLight: '🟨 Endfield · Protocol Light',
      themeBaStyle: '💠 Blue Archive · BA Style',
      themeDark: '🌙 Deep Night',
      themeMidnight: '💻 Hacker Terminal',
      themeOcean: '🌊 Ocean Blue',
      themeLight: '☀️ Clean Light',
      themeWarm: '📜 Warm Paper',
      searchPlaceholder: 'Search number / Call-ID / SID / IP / interface...',
      clearSearchTitle: 'Clear search',
      filterAll: 'All',
      filterCalls: 'Calls',
      filterRedirects: 'Redirects',
      filterRefer: 'Refer',
      filterReg: 'Registers',
      filterOptions: 'Options',
      filterSub: 'Subscribes',
      filterTrunk: 'Trunk',
      filterFail: 'Errors / Alerts',
      sessionsTitle: 'Sessions',
      sessionsCount: '{n}',
      emptySessionsLine1: 'Open or drop an AudioCodes / Ribbon SBC log file',
      emptySessionsLine2: 'Or click a Demo button above to try immediately',
      noMatchSessions: 'No matching sessions. Adjust filters or switch to "All".',
      sessionMsgCount: '{n} msgs',
      splitterFlowTitle: 'Drag to resize session list width',
      splitterLadderTitle: 'Drag to resize ladder & detail height',
      splitterMainTitle: 'Drag to resize FLOW & RAW width',
      ladderTitle: 'FLOW Ladder',
      ladderSubtitleEmpty: 'Select a session on the left',
      mergeIpCols: 'Merge IP Ports',
      showInlineEvents: 'Show Route/Media Events',
      ladderEmpty: 'Select a session on the left to view its SIP call flow diagram',
      tabSip: 'SIP / Trunk Detail',
      tabCdr: 'CDR & Media Quality',
      tabEvents: 'SBC Events',
      jumpRaw: 'Jump to RAW ↗',
      jumpRawTitle: 'Locate in the RAW log pane',
      copySip: 'Copy SIP',
      copySipTitle: 'Copy raw SIP message',
      copiedSip: '✓ Copied',
      detailEmpty: 'Click any SIP or Trunk message in the ladder to inspect headers & SDP',
      rawTitle: 'RAW Log',
      rawLinesCount: '{n} lines',
      rawLinesFiltered: 'Showing {showing} / {total} lines',
      rawOnlySid: 'Current SID Only',
      rawOnlySidTitle: 'Show only raw log lines for the selected session (SID)',
      rawSearchPlaceholder: 'Search RAW log...',
      rawPrevTitle: 'Previous match',
      rawNextTitle: 'Next match',
      dropTitle: 'Drop file to load AudioCodes / Ribbon SBC log',
      dropSubtitle: '100% browser-local parsing — files are never uploaded',
      vendorRibbon: 'Ribbon SBC Log',
      vendorAudioCodes: 'AudioCodes SBC Log',
      vendorUnknown: 'Unknown Log Format',
      vendorShortGeneric: 'Generic',
      fileMetaLoaded: '[{vendor}] {fileName} · {lines} lines · {calls} calls / {sessions} sessions ({ms}ms)',
      demoAcFileName: 'AudioCodes Sample Log (Demo)',
      demoRibbonFileName: 'Ribbon Sample Log (Demo)',
      seqTimeCol: 'Time / Delta',
      seqEmptyMsgs: 'No SIP messages in this session',
      trunkDirOut: 'SBC/GW sent PSTN signaling → {remote} ({ifName} · {transport})',
      trunkDirIn: 'SBC/GW received PSTN signaling ← {remote} ({ifName} · {transport})',
      rawLineSingle: 'RAW Line {line}',
      rawLineRange: 'RAW Lines {start}-{end}',
      trunkCardTitle: 'Trunk / ISDN Signaling Parameters',
      trunkEventLabel: 'Signaling Event',
      trunkChannelLabel: 'Trunk / B-Channel',
      trunkPartiesLabel: 'Calling / Called',
      trunkCauseLabel: 'Cause Code',
      rawLogLineTitle: 'Raw Log Line',
      detailSelectPrompt: 'Click any SIP or Trunk message in the ladder above for details',
      sipDirIn: 'Received from {remote} → Interface #{ifId} ({ifName} / {transport})',
      sipDirOut: 'Sent to {remote} ← Interface #{ifId} ({ifName} / {transport})',
      mediaStreamTitle: 'Media Stream ({type})',
      mediaAddrLabel: 'Media Address',
      mediaProtoLabel: 'Transport',
      mediaCodecLabel: 'Codecs',
      secInfoTitle: 'SRTP & ICE Info',
      iceCandidates: '{n} candidates',
      sipRawTitle: 'Raw SIP Message',
      noSessionSelected: 'No session selected',
      noCdrRecords: 'No CALL_END / MEDIA_END CDR records for this session (e.g. OPTIONS or active call)',
      cdrTrunkLabel: 'Trunk / Channel',
      cdrIpGroupLabel: 'IP Group / Interface',
      cdrGwMediaLabel: 'Gateway Media (RTP)',
      cdrCardGwTitle: 'Gateway CDR Leg #{leg} ({orig})',
      cdrCardTitle: 'CDR Record Leg #{leg} ({orig})',
      cdrSrcDstLabel: 'Source → Destination',
      cdrPartiesLabel: 'Caller / Callee',
      cdrSetupConnLabel: 'Setup / Connect Time',
      cdrNotConnected: 'Not Connected',
      cdrRelDurLabel: 'Release Time / Duration',
      cdrDurationSec: '{sec}s',
      cdrTermReasonLabel: 'Termination Reason',
      cdrBeforeMapLabel: 'Pre-Manip SrcURI',
      mediaReportTitle: 'Media Quality Report Leg #{leg} (CID {cid})',
      mediaTranscodeLabel: 'Codec / Transcoding',
      mediaLocalRtpLabel: 'Local RTP',
      mediaRemoteRtpLabel: 'Remote / Latched RTP',
      mediaPacketsLabel: 'Packets (In / Out)',
      mediaLossLabel: 'Packet Loss (Local / Remote)',
      mediaDelayJitterLabel: 'Delay / Jitter',
      eventsEmpty: 'No internal SBC key events extracted',
      rawJumpCallTitle: 'Click to jump to this call',
      rawJumpSessionTitle: 'Click to jump to this session',
      'event.routeMatch': 'Route Match',
      'event.trunkRoute': 'Trunk Route',
      'event.gwDirection': 'GW Direction',
      'event.routeFail': 'Route Failed',
      'event.classify': 'Classification',
      'event.manip': 'Number/Host Manip',
      'event.manipNum': 'Number Manip',
      'event.targetAddr': 'Target Addr',
      'event.nat': 'NAT Translation',
      'event.natMap': 'NAT Mapping',
      'event.media': 'Media / Channel',
      'event.mediaRes': 'Media / Resource',
      'event.warn': 'Alert / Error',
      'event.syslogWarn': 'Syslog Alert',
      'status.connected': 'Connected · {dur}s',
      'status.cancelled': 'No Answer / CANCEL',
      'status.ongoing': 'In Progress',
      'status.regOk': '200 Registered',
      'status.regAuth': '401/407 Auth',
    },
  };

  function resolveInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const p = params.get('lang');
      if (p === 'en') return 'en';
      if (p === 'zh' || p === 'zh-Hant' || p === 'zh-HK' || p === 'zh-TW') return 'zh-Hant';
    } catch (_) {
      // ignore
    }
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY);
      if (saved === 'en' || saved === 'zh-Hant') return saved;
    } catch (_) {
      // ignore
    }
    return 'zh-Hant';
  }

  let currentLang = resolveInitialLang();

  function getLang() {
    return currentLang;
  }

  function setLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'zh-Hant';
    try {
      localStorage.setItem(STORAGE_LANG_KEY, currentLang);
    } catch (_) {
      // ignore
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = currentLang;
      document.documentElement.setAttribute('data-lang', currentLang);
    }
    return currentLang;
  }

  function t(key, vars) {
    const table = DICT[currentLang] || DICT['zh-Hant'];
    let str = table[key] !== undefined ? table[key] : (DICT['zh-Hant'][key] !== undefined ? DICT['zh-Hant'][key] : key);
    if (vars) {
      for (const k of Object.keys(vars)) {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
      }
    }
    return str;
  }

  function applyDom(doc) {
    const rootDoc = doc || document;
    rootDoc.title = t('pageTitle');
    rootDoc.documentElement.lang = currentLang;
    rootDoc.documentElement.setAttribute('data-lang', currentLang);

    rootDoc.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      el.textContent = t(key);
    });
    rootDoc.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      el.setAttribute('placeholder', t(key));
    });
    rootDoc.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      el.setAttribute('title', t(key));
    });
    rootDoc.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      el.setAttribute('aria-label', t(key));
    });
  }

  root.SbcI18n = {
    getLang,
    setLang,
    t,
    applyDom,
  };
}(typeof window !== 'undefined' ? window : globalThis));

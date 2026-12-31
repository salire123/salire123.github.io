(function (root) {
  'use strict';

  const STORAGE_LANG_KEY = 'simon_portfolio_lang';

  const DICT = {
    'zh-Hant': {
      pageTitle: 'Web 磁力連結 / Torrent 下載與播放器',
      backTools: '工具箱',
      backToolsTitle: '返回實用網頁工具箱',
      brandTitle: 'WEB MAGNET / TORRENT',
      brandSubtitleInit: '純瀏覽器 WebRTC P2P 下載與串流預覽 // ZERO UPLOAD',
      statusEngineLoading: '引擎載入中',
      statusEngineReady: 'WEBRTC 就緒',
      statusEngineActive: '{n} 進行中',
      statusEngineError: '引擎錯誤',
      trackersBtn: 'Trackers',
      trackersBtnTitle: '管理預設 WebSocket (wss://) Trackers 與設定',
      layoutAria: '檢視模式',
      layoutSplit: '雙欄',
      layoutQueue: '清單',
      layoutDetail: '詳情',
      langSwitch: 'EN',
      langSwitchTitle: 'Switch to English',
      themeTitle: '切換介面主題',
      themeEndfieldDark: '終末地 · 工業暗黑',
      themeEndfieldLight: '終末地 · 協議純白',
      themeBaStyle: '碧藍檔案 · BA Style',
      themeDark: '深邃夜空',
      themeMidnight: '極客終端',
      themeOcean: '海洋藍調',
      themeLight: '明亮辦公',
      themeWarm: '護眼暖紙',

      statTorrents: '任務',
      statPeers: 'Peers',
      statDl: '下載',
      statUl: '上傳',
      statDone: '已下載',
      statProtocol: 'WEBTORRENT V2 · WEBRTC',

      webrtcNoticeTitle: '瀏覽器 WebRTC 限制說明：',
      webrtcNoticeBody: '本工具完全在瀏覽器本地透過 WebTorrent（WebRTC + wss:// Trackers / HTTP Web Seeds）運作。傳統桌面 BT 客戶端（TCP/uTP）若沒有同時啟用 WebRTC 或提供 Web Seed，瀏覽器通常無法直接連線；此外亦建議於 HTTPS 網站環境使用。',
      dismissBtn: '收合',
      showNoticeBtn: 'WebRTC 說明',
      fileProtoWarningTitle: '偵測到 file:// 本機檔案協定：',
      fileProtoWarningBody: '瀏覽器在 file:// 下會限制 WebRTC、Fetch 與 Blob 下載功能。請透過 HTTPS（例如 GitHub Pages）或本機 HTTP 伺服器（如 python3 -m http.server）開啟本工具。',
      cryptoWarningTitle: '偵測到非安全來源（缺少 Web Crypto API）：',
      cryptoWarningBody: '目前網址為純 HTTP 區網位址，瀏覽器會停用 window.crypto.subtle 與 Service Worker，導致 WebTorrent 出現 "no web crypto support"。請改用 https://（如 salire.stream）、http://localhost（可用 SSH 轉發），或在 Chrome 設定 chrome://flags/#unsafely-treat-insecure-origin-as-secure。',

      addPanelTitle: '新增磁力 / TORRENT',
      addInputPlaceholder: '貼上 magnet:?、40/64 字元 Info Hash 或 https://...torrent',
      addBtn: '加入',
      pickTorrentFile: '開啟本地 .torrent 檔案或拖放到視窗',
      demoLabel: '測試範例',
      demoBtnTitle: '載入合法的 Creative Commons WebTorrent 範例',

      errEmptyInput: '請輸入 Magnet 連結、40/64 字元 Info Hash 或 HTTP/HTTPS 的 .torrent 網址。',
      errInvalidInput: '格式不正確。支援：magnet:?xt=urn:btih:...、40 位 HEX（SHA-1）/ 64 位 HEX（SHA-256）Info Hash，或 http(s):// .torrent 連結。',
      errUnsafeUrl: '出於安全考量，僅允許 magnet:、http:// 或 https:// 協定連結。',
      errEngineUnavailable: 'WebTorrent 引擎尚未就緒或 CDN 載入失敗，請檢查網路連線並重新整理頁面。',
      errNotTorrentFile: '請選擇 .torrent 副檔名的檔案。',
      errDuplicateTorrent: '此種子已在目前的下載清單中。',
      errAddFailed: '無法新增種子：{msg}',
      errZipUnavailable: 'JSZip 函式庫尚未載入，請改用單檔下載。',
      errZipNoFiles: '目前沒有已選取且完成的檔案可打包為 ZIP。',
      errZipTooLarge: '總檔案大小超過建議瀏覽器記憶體上限（{size}），建議改用單檔下載以避免分頁當機。',
      errZipFailed: '打包 ZIP 失敗：{msg}',
      errPreviewFailed: '無法預覽此檔案：{msg}',
      errClipboardFailed: '無法寫入剪貼簿，請手動複製。',

      queueTitle: '下載佇列',
      queueClearDone: '清除已完成',
      queueEmptyTitle: '尚無下載任務',
      queueEmptySub: '在上方輸入 Magnet / Info Hash、拖入 .torrent 檔案，或點擊合法 CC 範例快速體驗。',

      statusConnecting: '連線中',
      statusMetadata: '解析中繼資料',
      statusDownloading: '下載中',
      statusSeeding: '做種中',
      statusDone: '已完成',
      statusPaused: '已暫停',
      statusError: '錯誤',

      onboardingTitle: 'Web 磁力連結下載與即時串流播放器',
      onboardingSub: '受 ferrolho/magnet-player 啟發，完全在您的瀏覽器本地以 WebTorrent (WebRTC) 執行 P2P 下載與影音串流，不會將任何檔案上傳至 salire.stream。',
      tip1Title: '多元輸入',
      tip1Desc: '支援 Magnet URI、Info Hash（自動補上 wss:// Trackers）、.torrent 網址與本機拖放。',
      tip2Title: '即時預覽串流',
      tip2Desc: '可直接在工作區播放影片與音訊，或預覽圖片、純文字與字幕檔案（.srt/.vtt）。',
      tip3Title: '多任務管理',
      tip3Desc: '支援佇列切換、暫停/恢復、檔案勾選、單檔下載、ZIP 打包與自訂 WSS Trackers。',
      trySampleTitle: '一鍵測試（Creative Commons 開放授權）：',

      metricDownloaded: '已下載 / 總大小',
      metricDlSpeed: '下載速度',
      metricUlSpeed: '上傳速度',
      metricPeers: '已連線 Peers',
      metricEta: '預估剩餘時間',
      metricRatio: '分享率',

      actionPause: '暫停',
      actionResume: '繼續',
      actionCopyMagnet: '複製 Magnet',
      actionCopyHash: '複製 Hash',
      actionDownloadZip: '下載全部 ZIP',
      actionRemove: '移除',
      actionRemoveTitle: '從工作階段移除此種子',
      copiedToast: '已複製到剪貼簿',
      addedToast: '已加入任務：{name}',
      removedToast: '已移除任務：{name}',
      pausedToast: '已暫停：{name}',
      resumedToast: '已恢復連線：{name}',
      trackerAddedToast: '已新增 Tracker 並重新宣告',
      trackersSavedToast: 'Trackers 設定已儲存',
      trackersResetToast: '已還原預設 WSS Trackers',
      zipStarting: '正在打包 ZIP：{pct}%（{file}）',
      zipCompleteToast: 'ZIP 打包完成並已觸發下載：{name}',

      tabFiles: '檔案列表',
      tabGraph: '來源與 IP 圖',
      tabPeers: 'Peers & Trackers',
      tabInfo: '種子資訊',

      graphTitle: '下載來源與 IP 拓樸圖',
      graphToggleShow: '顯示來源與 IP 拓樸圖',
      graphToggleHide: '收合拓樸圖',
      graphFocusEnter: '全螢幕觀看背景星群',
      graphFocusExit: '返回操作介面（ESC）',
      graphLiveHint: '提示：背景星群已同步顯示此種子的真實連線節點！點選背景任意飄浮方點或下方標籤即可檢視來源 IP、協定與傳輸佔比。',
      graphBreakdownTitle: '檔案位元組來源分佈（Bytes）',
      graphColOrigin: '輸入來源',
      graphColDiscovery: '節點發現 (WSS)',
      graphColClient: '本地瀏覽器',
      graphColSources: '資料來源 (IP / HOST)',
      graphInputMagnet: 'MAGNET URI',
      graphInputHash: 'INFO HASH',
      graphInputUrl: '.TORRENT 網址',
      graphInputFile: '本地 .TORRENT',
      graphYouLabel: '本機瀏覽器',
      graphWaitingPeers: '等待連線節點…',
      graphMoreTrackers: '更多 Trackers',
      graphMorePeers: '更多 Peers',
      graphMdnsMasked: 'mDNS 隱私位址',
      graphInspType: '節點類型',
      graphInspAddr: '位址 / 主機 / 來源',
      graphInspTransferred: '已傳輸佔比',
      graphRoleOrigin: '使用者提供的種子起點（用來取得 Info Hash 與初始追蹤器資訊）。',
      graphRoleTracker: '透過 WebSocket (wss://) 協助交換 WebRTC SDP 訊令，找出其他線上節點（本身不傳送檔案內容）。',
      graphRoleLocal: '本機 WebTorrent 引擎，負責在瀏覽器內組裝區塊、驗證雜湊並提供串流或檔案下載。',
      graphRoleWebrtc: '透過瀏覽器 WebRTC 點對點直接傳輸檔案區塊（部分瀏覽器會以 mDNS 隱藏對方區網 IP）。',
      graphRoleWebSeed: '支援 CORS 的 HTTP/HTTPS 伺服器，在缺乏 P2P 節點時可直接提供檔案位元組。',
      graphPrivacyNote: '說明：點選圖中任一節點可檢視來源 IP / 主機、協定（srflx 公網 / host 內網 / relay 中繼）與傳輸佔比。若瀏覽器啟用 mDNS 隱私保護，部分 WebRTC 節點可能只會顯示 Peer ID。',

      errNoWebCrypto: '目前環境為非安全來源（純 HTTP 區網 IP），瀏覽器停用了 Web Crypto API，無法驗證種子雜湊。請改用 https:// 或 http://localhost 開啟。',

      filesSelectAll: '全選',
      filesSelectNone: '全不選',
      filesSelectedSummary: '已選 {sel} / {total} 個檔案',
      filesEmptyMetadata: '正在向 WebRTC Peers / Web Seeds 取得種子中繼資料（Metadata）…',
      filesEmptyHint: '提示：若長時間停留在「解析中繼資料」，代表此種子可能沒有線上的 WebRTC Seeders 或 Web Seeds。',
      btnPreview: '預覽',
      btnPlay: '播放',
      btnDownload: '下載',
      btnDownloading: '下載中…',
      fileWaitMetadata: '尚未取得檔案列表',

      previewTitle: '媒體預覽 / 串流',
      previewClose: '關閉',
      previewDownload: '下載檔案',
      previewLoading: '正在緩衝並準備串流預覽…',
      previewVideoNote: '提示：支援度取決於瀏覽器內建編解碼器（MP4 H.264 / WebM 最穩定；MKV/HEVC 可能僅有聲音或無法解碼，建議下載後以桌面播放器開啟）。',
      previewSvgNote: '安全提示：為防止 SVG 內嵌腳本風險，SVG 檔案採下載模式，不直接於頁面內預覽。',
      previewTextTruncated: '（檔案過大，僅預覽前 {limit}；請下載檢視完整內容）',
      previewFallbackNote: '此格式不支援瀏覽器直接預覽，請點擊右側下載。',

      trackersCardTitle: 'Trackers（WebSocket / WebRTC）',
      peersCardTitle: '已連線 Peers',
      addTrackerPlaceholder: '新增 wss://tracker.example.com',
      addTrackerBtn: '新增並宣告',
      colTrackerUrl: 'Tracker URL',
      colTrackerStatus: '狀態',
      colPeerId: 'Peer ID / 位址',
      colPeerType: '類型',
      colPeerDl: '下載速度',
      colPeerUl: '上傳速度',
      colPeerBytes: '已傳輸',
      noTrackers: '此種子未設定 Tracker（僅依賴 Web Seeds）。',
      noPeers: '目前尚未連上任何 Peer。瀏覽器僅能連線 WebRTC Peers 或支援 CORS 的 HTTP Web Seeds。',
      trackerActive: '已設定',
      trackerWarning: '異常',

      infoCardTitle: '種子詳細資訊',
      infoName: '名稱',
      infoHashV1: 'Info Hash (v1)',
      infoHashV2: 'Info Hash (v2)',
      infoTotalSize: '總大小',
      infoFileCount: '檔案數量',
      infoPieceLength: '區塊大小',
      infoCreatedBy: '建立工具',
      infoCreatedAt: '建立時間',
      infoComment: '備註',
      infoWebSeeds: 'Web Seeds (HTTP)',
      infoMagnet: 'Magnet URI',
      infoNone: '無',
      infoRatio: '分享率',

      modalTrackersTitle: 'Trackers 與下載設定',
      modalTrackersLabel: '預設 WebSocket Trackers（每行一個 wss:// URL）',
      modalTrackersHint: '瀏覽器 WebTorrent 僅支援 WebSocket（wss://）追蹤伺服器，傳統 udp:// 或 http:// tracker 無法於 HTTPS 頁面直接使用。設定將儲存於瀏覽器 localStorage。',
      modalInvalidTrackerHint: '已自動忽略非 wss://（或 ws://）格式的行。',
      modalAutoSelectLabel: '加入種子後自動開始下載所有檔案',
      modalResetBtn: '還原預設值',
      modalCancelBtn: '取消',
      modalSaveBtn: '儲存設定',

      dropTitle: '放開滑鼠以加入 .torrent 檔案',
      dropSubtitle: '所有 P2P 連線與檔案處理均在本地瀏覽器完成，不會上傳至伺服器',

      footerInspired: '設計靈感來源：',
      footerPowered: '核心引擎：',
      footerPrivacy: '100% 瀏覽器本地端 P2P — 本網站伺服器不會接收或儲存任何檔案',

      etaDone: '完成',
      etaUnknown: '計算中…',
      etaPaused: '已暫停',
    },
    en: {
      pageTitle: 'Web Magnet / Torrent Downloader & Player',
      backTools: 'Tools',
      backToolsTitle: 'Back to Web Tools Hub',
      brandTitle: 'WEB MAGNET / TORRENT',
      brandSubtitleInit: 'Client-side WebRTC P2P download & streaming // ZERO UPLOAD',
      statusEngineLoading: 'LOADING',
      statusEngineReady: 'WEBRTC READY',
      statusEngineActive: '{n} ACTIVE',
      statusEngineError: 'ENGINE ERROR',
      trackersBtn: 'Trackers',
      trackersBtnTitle: 'Configure default WebSocket (wss://) trackers & settings',
      layoutAria: 'View Mode',
      layoutSplit: 'Split',
      layoutQueue: 'Queue',
      layoutDetail: 'Detail',
      langSwitch: '中文',
      langSwitchTitle: '切換至繁體中文',
      themeTitle: 'Switch UI Theme',
      themeEndfieldDark: 'Endfield · Industrial Dark',
      themeEndfieldLight: 'Endfield · Protocol Light',
      themeBaStyle: 'Blue Archive · BA Style',
      themeDark: 'Deep Night',
      themeMidnight: 'Hacker Terminal',
      themeOcean: 'Ocean Blue',
      themeLight: 'Clean Light',
      themeWarm: 'Warm Paper',

      statTorrents: 'Torrents',
      statPeers: 'Peers',
      statDl: 'Down',
      statUl: 'Up',
      statDone: 'Downloaded',
      statProtocol: 'WEBTORRENT V2 · WEBRTC',

      webrtcNoticeTitle: 'Browser WebRTC limitation:',
      webrtcNoticeBody: 'This tool runs entirely client-side via WebTorrent (WebRTC + wss:// trackers / HTTP web seeds). Traditional desktop BitTorrent swarms (TCP/uTP) generally cannot connect in a browser unless WebRTC peers or CORS-enabled web seeds are available. HTTPS hosting is recommended.',
      dismissBtn: 'Dismiss',
      showNoticeBtn: 'WebRTC Note',
      fileProtoWarningTitle: 'file:// protocol detected:',
      fileProtoWarningBody: 'Browsers restrict WebRTC, fetch, and Blob downloads on file:// URLs. Open this tool via HTTPS (e.g. GitHub Pages) or a local HTTP server (e.g. python3 -m http.server).',
      cryptoWarningTitle: 'Insecure origin (Web Crypto API unavailable):',
      cryptoWarningBody: 'Plain HTTP LAN addresses disable window.crypto.subtle and Service Workers, causing WebTorrent to throw "no web crypto support". Open via https:// (e.g. salire.stream), http://localhost (e.g. SSH tunnel), or enable chrome://flags/#unsafely-treat-insecure-origin-as-secure.',

      addPanelTitle: 'ADD MAGNET / TORRENT',
      addInputPlaceholder: 'Paste magnet:?, 40/64-char hash, or https://...torrent',
      addBtn: 'Add',
      pickTorrentFile: 'Open local .torrent file or drag & drop anywhere',
      demoLabel: 'Samples',
      demoBtnTitle: 'Load a legal Creative Commons WebTorrent sample',

      errEmptyInput: 'Enter a Magnet URI, 40/64-character Info Hash, or HTTP/HTTPS .torrent URL.',
      errInvalidInput: 'Invalid input. Supported: magnet:?xt=urn:btih:..., 40-char hex (SHA-1) / 64-char hex (SHA-256) hash, or http(s):// .torrent URL.',
      errUnsafeUrl: 'For safety, only magnet:, http://, and https:// schemes are allowed.',
      errEngineUnavailable: 'WebTorrent engine is not ready or failed to load from CDN. Check connectivity and reload.',
      errNotTorrentFile: 'Please select a file with the .torrent extension.',
      errDuplicateTorrent: 'This torrent is already in the current session queue.',
      errAddFailed: 'Failed to add torrent: {msg}',
      errZipUnavailable: 'JSZip library is unavailable. Please download files individually.',
      errZipNoFiles: 'No selected completed files are available to bundle into a ZIP.',
      errZipTooLarge: 'Selected size exceeds safe browser memory limit ({size}). Please download files individually.',
      errZipFailed: 'ZIP creation failed: {msg}',
      errPreviewFailed: 'Unable to preview this file: {msg}',
      errClipboardFailed: 'Clipboard copy failed. Please copy manually.',

      queueTitle: 'Session Queue',
      queueClearDone: 'Clear Done',
      queueEmptyTitle: 'No torrents in queue',
      queueEmptySub: 'Paste a Magnet URI / Info Hash, drop a .torrent file, or try a legal Creative Commons sample above.',

      statusConnecting: 'Connecting',
      statusMetadata: 'Fetching Metadata',
      statusDownloading: 'Downloading',
      statusSeeding: 'Seeding',
      statusDone: 'Done',
      statusPaused: 'Paused',
      statusError: 'Error',

      onboardingTitle: 'Web Magnet Downloader & Streaming Player',
      onboardingSub: 'Inspired by ferrolho/magnet-player. Runs 100% client-side with WebTorrent (WebRTC) for P2P downloads and inline media streaming — zero files uploaded to salire.stream.',
      tip1Title: 'Flexible Inputs',
      tip1Desc: 'Accepts Magnet URIs, Info Hashes (auto-appends wss:// trackers), .torrent URLs, and local drag & drop.',
      tip2Title: 'Inline Streaming Preview',
      tip2Desc: 'Play video & audio or preview images, text, and subtitles (.srt/.vtt) directly inside the workspace.',
      tip3Title: 'Session Management',
      tip3Desc: 'Multi-torrent queue, pause/resume, file selection, single-file or ZIP export, and custom WSS trackers.',
      trySampleTitle: 'One-click samples (Creative Commons):',

      metricDownloaded: 'Downloaded / Total',
      metricDlSpeed: 'Download Speed',
      metricUlSpeed: 'Upload Speed',
      metricPeers: 'Connected Peers',
      metricEta: 'Time Remaining',
      metricRatio: 'Share Ratio',

      actionPause: 'Pause',
      actionResume: 'Resume',
      actionCopyMagnet: 'Copy Magnet',
      actionCopyHash: 'Copy Hash',
      actionDownloadZip: 'Download ZIP',
      actionRemove: 'Remove',
      actionRemoveTitle: 'Remove torrent from session',
      copiedToast: 'Copied to clipboard',
      addedToast: 'Added: {name}',
      removedToast: 'Removed: {name}',
      pausedToast: 'Paused: {name}',
      resumedToast: 'Resumed: {name}',
      trackerAddedToast: 'Tracker added and re-announced',
      trackersSavedToast: 'Tracker settings saved',
      trackersResetToast: 'Default WSS trackers restored',
      zipStarting: 'Building ZIP: {pct}% ({file})',
      zipCompleteToast: 'ZIP ready and download started: {name}',

      tabFiles: 'Files',
      tabGraph: 'Source & IP Graph',
      tabPeers: 'Peers & Trackers',
      tabInfo: 'Info',

      graphTitle: 'Source & IP Topology Graph',
      graphToggleShow: 'Show Source & IP Graph',
      graphToggleHide: 'Hide Graph',
      graphFocusEnter: 'Focus Live Constellation',
      graphFocusExit: 'Exit Focus (ESC)',
      graphLiveHint: 'Tip: The page background now renders this torrent’s live orbiting nodes. Click any floating square dot or chip below to inspect its IP, protocol, and byte share.',
      graphBreakdownTitle: 'Byte Origin Breakdown',
      graphColOrigin: 'INPUT ORIGIN',
      graphColDiscovery: 'DISCOVERY (WSS)',
      graphColClient: 'THIS BROWSER',
      graphColSources: 'DATA SOURCES (IP / HOST)',
      graphInputMagnet: 'MAGNET URI',
      graphInputHash: 'INFO HASH',
      graphInputUrl: '.TORRENT URL',
      graphInputFile: 'LOCAL .TORRENT',
      graphYouLabel: 'THIS BROWSER',
      graphWaitingPeers: 'Waiting for peers…',
      graphMoreTrackers: 'more trackers',
      graphMorePeers: 'more peers',
      graphMdnsMasked: 'mDNS masked IP',
      graphInspType: 'NODE TYPE',
      graphInspAddr: 'ADDRESS / HOST / ORIGIN',
      graphInspTransferred: 'TRANSFERRED SHARE',
      graphRoleOrigin: 'Your input entry point used to obtain the Info Hash and initial tracker list.',
      graphRoleTracker: 'Coordinates WebRTC SDP signaling over wss:// to discover peers (does not transfer file bytes).',
      graphRoleLocal: 'Local WebTorrent client assembling pieces, verifying hashes, and serving streams/downloads.',
      graphRoleWebrtc: 'Peer-to-peer WebRTC connection transferring torrent pieces directly (browsers may mask LAN IPs via mDNS).',
      graphRoleWebSeed: 'CORS-enabled HTTP/HTTPS server supplying file bytes directly when WebRTC peers are unavailable.',
      graphPrivacyNote: 'Tip: Click any node to inspect its IP/host, ICE candidate type (srflx public / host LAN / relay TURN), and byte share. Browser mDNS privacy may mask some WebRTC peer IPs.',

      errNoWebCrypto: 'Insecure origin (plain HTTP LAN IP) disables Web Crypto API, so torrent hashes cannot be verified. Open via https:// or http://localhost.',

      filesSelectAll: 'Select All',
      filesSelectNone: 'Select None',
      filesSelectedSummary: '{sel} / {total} selected',
      filesEmptyMetadata: 'Waiting for torrent metadata from WebRTC peers / web seeds…',
      filesEmptyHint: 'Tip: Staying on "Fetching Metadata" usually means no active WebRTC seeders or HTTP web seeds are reachable for this hash.',
      btnPreview: 'Preview',
      btnPlay: 'Play',
      btnDownload: 'Download',
      btnDownloading: 'Saving…',
      fileWaitMetadata: 'Waiting for file list',

      previewTitle: 'Inline Preview / Player',
      previewClose: 'Close',
      previewDownload: 'Download File',
      previewLoading: 'Buffering stream for preview…',
      previewVideoNote: 'Note: Playback depends on browser codecs (MP4 H.264 / WebM work best; MKV/HEVC may have no video/audio and work better after downloading).',
      previewSvgNote: 'Security note: To prevent embedded script risks, SVG files are download-only and not rendered inline.',
      previewTextTruncated: '(Truncated preview: showing first {limit}. Download the file for full contents.)',
      previewFallbackNote: 'This file type cannot be previewed inline. Use Download instead.',

      trackersCardTitle: 'Trackers (WebSocket / WebRTC)',
      peersCardTitle: 'Connected Peers',
      addTrackerPlaceholder: 'Add wss://tracker.example.com',
      addTrackerBtn: 'Add & Announce',
      colTrackerUrl: 'Tracker URL',
      colTrackerStatus: 'Status',
      colPeerId: 'Peer ID / Address',
      colPeerType: 'Type',
      colPeerDl: 'Down',
      colPeerUl: 'Up',
      colPeerBytes: 'Transferred',
      noTrackers: 'No trackers configured on this torrent (relying on web seeds only).',
      noPeers: 'No peers connected yet. Browsers can only connect to WebRTC peers or CORS-enabled HTTP web seeds.',
      trackerActive: 'Configured',
      trackerWarning: 'Warning',

      infoCardTitle: 'Torrent Metadata',
      infoName: 'Name',
      infoHashV1: 'Info Hash (v1)',
      infoHashV2: 'Info Hash (v2)',
      infoTotalSize: 'Total Size',
      infoFileCount: 'Files',
      infoPieceLength: 'Piece Length',
      infoCreatedBy: 'Created By',
      infoCreatedAt: 'Created At',
      infoComment: 'Comment',
      infoWebSeeds: 'Web Seeds (HTTP)',
      infoMagnet: 'Magnet URI',
      infoNone: 'None',
      infoRatio: 'Ratio',

      modalTrackersTitle: 'Trackers & Download Settings',
      modalTrackersLabel: 'Default WebSocket Trackers (one wss:// URL per line)',
      modalTrackersHint: 'Browser WebTorrent only supports WebSocket (wss://) trackers; traditional udp:// or http:// trackers cannot be used on HTTPS pages. Saved in localStorage.',
      modalInvalidTrackerHint: 'Non-wss:// (or ws://) lines are automatically ignored.',
      modalAutoSelectLabel: 'Automatically select and download all files when added',
      modalResetBtn: 'Reset Defaults',
      modalCancelBtn: 'Cancel',
      modalSaveBtn: 'Save Settings',

      dropTitle: 'Drop .torrent file to add',
      dropSubtitle: 'All P2P connections and file handling run locally in your browser',

      footerInspired: 'Inspired by:',
      footerPowered: 'Powered by:',
      footerPrivacy: '100% browser client-side P2P — no files uploaded to salire.stream',

      etaDone: 'Done',
      etaUnknown: 'Calculating…',
      etaPaused: 'Paused',
    },
  };

  function resolveInitialLang() {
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

  root.MagnetI18n = {
    getLang,
    setLang,
    t,
    applyDom,
  };
}(typeof window !== 'undefined' ? window : globalThis));

(function (root) {
  'use strict';

  const STORAGE_LANG_KEY = 'simon_portfolio_lang';

  const DICT = {
    'zh-Hant': {
      pageTitle: '九巴 / 龍運實時到站查詢 (KMB & LWB ETA)',
      backTools: '← 工具箱',
      backToolsTitle: '返回實用網頁工具箱',
      brandTitle: '九巴 / 龍運實時到站',
      statusConnecting: '連線中…',
      statusLive: 'LIVE',
      statusCached: '已快取',
      statusFetching: '更新中…',
      statusError: 'API 異常',
      syncMetaInit: '正在載入路線與站點資料…',
      syncMetaReady: '{routes} 路線 · {stops} 車站 · {time}',
      syncMetaError: '載入失敗：{msg}',
      refreshEta: '↻ 刷新',
      refreshEtaTitle: '立即向 API 刷新目前路線與站點 ETA',
      autoRefreshOn: '⏱ 30s 開',
      autoRefreshOff: '⏱ 30s 關',
      autoRefreshTitle: '切換每 30 秒自動刷新 ETA',
      nearbyBtn: '📍 附近',
      nearbyBtnTitle: '使用瀏覽器定位搜尋附近巴士站',
      nearbyLocating: '定位中…',
      syncDirBtn: '🔄 同步',
      syncDirTitle: '強制重新下載全港路線與巴士站清單',
      layoutAria: '檢視模式',
      layoutSplit: '雙欄',
      layoutBoard: '看板',
      layoutMap: '地圖',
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
      searchPlaceholder: '路線號 (1A, 968)、終點或站名...',
      clearSearchTitle: '清除搜尋',
      filterAll: '全部',
      filterFav: '★ 收藏',
      filterStops: '巴士站',
      filterOvernight: '通宵 N',
      filterAirport: '機場',
      filterCross: '過海',
      filterNearby: '📍 附近',
      listTitleRoutes: '路線列表',
      listTitleStops: '巴士站列表',
      listTitleNearby: '附近巴士站',
      listTitleFav: '收藏路線',
      listCountRoutes: '{n} 條',
      listCountStops: '{n} 站',
      loadingDirectory: '正在下載九巴/龍運路線與站點目錄…',
      loadingSub: '首次載入約 1.4 MB，之後會快取於本地瀏覽器',
      noMatchItems: '找不到符合條件的路線或巴士站，請調整關鍵字或篩選',
      noFavItems: '尚未收藏任何路線，點擊路線上的 ☆ 即可加入收藏',
      noNearbyItems: '點擊上方「📍 附近」允許定位後，將顯示 800m 內的巴士站',
      geoNotSupported: '此瀏覽器不支援地理定位功能',
      geoDenied: '無法取得定位權限或定位逾時：{msg}',
      splitterListTitle: '拖曳調整目錄寬度',
      splitterMainTitle: '拖曳調整看板與地圖寬度',
      stopsTitle: '沿線站序 & 即時 ETA',
      stopsSubtitleEmpty: '請於左側選擇路線或巴士站',
      flipBound: '⇄ 換向',
      flipBoundTitle: '切換對向車程 (往/返)',
      favToggleTitle: '加入或移除收藏',
      showStopIds: 'ID',
      stopsEmpty: '選擇左側路線後，將在此顯示沿途所有車站及下一班車倒數時間',
      stopsLoading: '正在載入沿途車站與即時到站時間…',
      stopModeBanner: '獨立車站：{name} · 請點選「同站所有路線」查看或跳轉路線',
      boundOutbound: '去程 (O)',
      boundInbound: '回程 (I)',
      serviceTypeTag: '班次 #{st}',
      etaArriving: '即將到達',
      etaMinutes: '{m} 分鐘',
      etaNone: '暫無實時班次',
      tabSequence: '沿線站序',
      tabStopEta: '同站所有路線',
      tabSchema: 'API 參考',
      etaSeqBadge: '第 {n} 班',
      noEtaData: '此時段暫無此方向的預計到達時間資料（可能已過尾班車或尚未開出）。',
      noStopEtaData: '目前此車站暫無任何路線的實時 ETA 資料。',
      stopEtaHint: '點擊任意路線即可跳轉至該路線完整站序',
      dockNextBuses: '即時到站預報',
      dockCoords: '座標',
      dockGoogleMap: 'Google 地圖 ↗',
      dockInspectJson: 'JSON ↗',
      dockAllRoutesBtn: '同站路線 ({n})',
      sideModeMap: '🗺 地圖',
      sideModeJson: '{ } JSON',
      mapTileTitle: '選擇地圖圖磚來源',
      tileAuto: '🎨 自動主題 (Esri)',
      tileEsriDark: '🌑 Esri 暗黑',
      tileEsriStreet: '🏙 Esri 街道',
      tileEsriLight: '☀️ Esri 淺色',
      tileOsm: '🗺 OSM 標準',
      fitRouteMap: '⌖ 全線',
      fitRouteMapTitle: '縮放地圖以顯示全線車站',
      openGmapBtn: 'Google 地圖 ↗',
      openGmapTitle: '在 Google 地圖開啟目前車站',
      mapStopsCount: '{n} 個標記',
      mapYourLocation: '你的位置',
      rawLinesCount: '{n} 行',
      jsonSourceTitle: '選擇要檢視的 API 回應',
      srcRouteEta: 'Route ETA',
      srcRouteStop: 'Route-Stop',
      srcStopEta: 'Stop ETA',
      srcStopInfo: 'Stop Info',
      srcRouteInfo: 'Route Info',
      rawSearchPlaceholder: '搜尋 JSON...',
      rawPrevTitle: '上一個匹配',
      rawNextTitle: '下一個匹配',
      copyJson: '複製',
      copyJsonTitle: '複製目前 JSON',
      copyUrl: '複製 URL',
      copyUrlTitle: '複製目前呼叫的 API URL',
      copied: '✓ 已複製',
      distMeters: '{m} m',
      distKm: '{km} km',
      schemaIntroTitle: 'KMB / LWB 開放數據 RESTful API 結構說明（Data Dictionary v1.02）',
      schemaWrapperTitle: '通用頂層 JSON 包裝欄位',
      schemaEndpointsTitle: '本工具使用的公開 API 端點',
      schemaQuirksTitle: '文件與實測欄位注意事項',
    },
    en: {
      pageTitle: 'KMB & LWB Live Bus ETA Viewer',
      backTools: '← Tools',
      backToolsTitle: 'Back to Web Tools Hub',
      brandTitle: 'KMB & LWB Live ETA',
      statusConnecting: 'Connecting…',
      statusLive: 'LIVE',
      statusCached: 'Cached',
      statusFetching: 'Updating…',
      statusError: 'API Error',
      syncMetaInit: 'Loading route & stop directory…',
      syncMetaReady: '{routes} routes · {stops} stops · {time}',
      syncMetaError: 'Load failed: {msg}',
      refreshEta: '↻ Refresh',
      refreshEtaTitle: 'Fetch latest ETAs for current route & stop',
      autoRefreshOn: '⏱ 30s ON',
      autoRefreshOff: '⏱ 30s OFF',
      autoRefreshTitle: 'Toggle 30-second auto-refresh',
      nearbyBtn: '📍 Nearby',
      nearbyBtnTitle: 'Find nearby bus stops using browser geolocation',
      nearbyLocating: 'Locating…',
      syncDirBtn: '🔄 Sync',
      syncDirTitle: 'Force re-download full KMB/LWB route and stop lists',
      layoutAria: 'View Mode',
      layoutSplit: 'Split',
      layoutBoard: 'Board',
      layoutMap: 'Map',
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
      searchPlaceholder: 'Route (1A, 968), terminus or stop...',
      clearSearchTitle: 'Clear search',
      filterAll: 'All',
      filterFav: '★ Saved',
      filterStops: 'Stops',
      filterOvernight: 'Night N',
      filterAirport: 'Airport',
      filterCross: 'Harbour',
      filterNearby: '📍 Nearby',
      listTitleRoutes: 'Routes',
      listTitleStops: 'Bus Stops',
      listTitleNearby: 'Nearby Stops',
      listTitleFav: 'Favorites',
      listCountRoutes: '{n}',
      listCountStops: '{n}',
      loadingDirectory: 'Downloading KMB/LWB route & stop directory…',
      loadingSub: 'Initial fetch ~1.4 MB, cached locally in IndexedDB afterwards',
      noMatchItems: 'No matching routes or stops. Try another keyword or filter.',
      noFavItems: 'No favorite routes yet. Click ☆ on any route to pin it here.',
      noNearbyItems: 'Click "📍 Nearby" above and grant location access to list stops within 800m.',
      geoNotSupported: 'Geolocation is not supported by this browser.',
      geoDenied: 'Unable to get location: {msg}',
      splitterListTitle: 'Drag to resize directory width',
      splitterMainTitle: 'Drag to resize board & map width',
      stopsTitle: 'Stop Sequence & Live ETA',
      stopsSubtitleEmpty: 'Select a route or stop on the left',
      flipBound: '⇄ Flip',
      flipBoundTitle: 'Switch between Outbound / Inbound',
      favToggleTitle: 'Add or remove from favorites',
      showStopIds: 'ID',
      stopsEmpty: 'Select a route on the left to inspect all stops and live arrival countdowns',
      stopsLoading: 'Loading route stops and real-time ETAs…',
      stopModeBanner: 'Standalone stop: {name} · Open "All Routes at Stop" to jump to a route',
      boundOutbound: 'Outbound (O)',
      boundInbound: 'Inbound (I)',
      serviceTypeTag: 'Svc #{st}',
      etaArriving: 'Arriving',
      etaMinutes: '{m} min',
      etaNone: 'No live ETA',
      tabSequence: 'Stops',
      tabStopEta: 'All Routes at Stop',
      tabSchema: 'API Schema',
      etaSeqBadge: 'Bus #{n}',
      noEtaData: 'No upcoming ETA records for this direction/stop right now (service may have ended or not started).',
      noStopEtaData: 'No real-time ETA records currently returned for this stop.',
      stopEtaHint: 'Click any route row to jump directly to that route',
      dockNextBuses: 'Live Arrivals',
      dockCoords: 'Coords',
      dockGoogleMap: 'Google Maps ↗',
      dockInspectJson: 'JSON ↗',
      dockAllRoutesBtn: 'All Routes ({n})',
      sideModeMap: '🗺 Map',
      sideModeJson: '{ } JSON',
      mapTileTitle: 'Select map tile style',
      tileAuto: '🎨 Auto Theme (Esri)',
      tileEsriDark: '🌑 Esri Dark',
      tileEsriStreet: '🏙 Esri Street',
      tileEsriLight: '☀️ Esri Light',
      tileOsm: '🗺 OSM Standard',
      fitRouteMap: '⌖ Fit',
      fitRouteMapTitle: 'Zoom map to fit all stops on route',
      openGmapBtn: 'Google Maps ↗',
      openGmapTitle: 'Open selected stop in Google Maps',
      mapStopsCount: '{n} markers',
      mapYourLocation: 'Your Location',
      rawLinesCount: '{n} lines',
      jsonSourceTitle: 'Select API payload to inspect',
      srcRouteEta: 'Route ETA',
      srcRouteStop: 'Route-Stop',
      srcStopEta: 'Stop ETA',
      srcStopInfo: 'Stop Info',
      srcRouteInfo: 'Route Info',
      rawSearchPlaceholder: 'Search JSON...',
      rawPrevTitle: 'Previous match',
      rawNextTitle: 'Next match',
      copyJson: 'Copy',
      copyJsonTitle: 'Copy current JSON',
      copyUrl: 'Copy URL',
      copyUrlTitle: 'Copy current API endpoint URL',
      copied: '✓ Copied',
      distMeters: '{m} m',
      distKm: '{km} km',
      schemaIntroTitle: 'KMB / LWB Open Data RESTful API Reference (Data Dictionary v1.02)',
      schemaWrapperTitle: 'Common Top-Level JSON Wrapper',
      schemaEndpointsTitle: 'Endpoints Used by This WebApp',
      schemaQuirksTitle: 'PDF Spec vs Live API Notes',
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

  root.KmbI18n = {
    getLang,
    setLang,
    t,
    applyDom,
  };
}(typeof window !== 'undefined' ? window : globalThis));

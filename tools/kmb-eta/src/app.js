(function () {
  'use strict';

  const t = (key, vars) => (window.KmbI18n ? window.KmbI18n.t(key, vars) : key);
  const getLang = () => (window.KmbI18n ? window.KmbI18n.getLang() : 'zh-Hant');

  const FAV_STORAGE_KEY = 'kmb_eta_favorites_v1';
  const ICON_STAR_OUTLINE = '<svg class="ibm-icon ibm-icon--14" viewBox="0 0 32 32" width="14" height="14" fill="currentColor" aria-hidden="true" focusable="false"><path d="M16,6.52l2.76,5.58.46,1,1,.15,6.16.89-4.38,4.3-.75.73.18,1,1.05,6.13-5.51-2.89L16,23l-.93.49L9.56,26.34l1-6.13.18-1L10,18.44,5.62,14.14l6.16-.89,1-.15.46-1L16,6.52M16,2l-4.55,9.22L1.28,12.69l7.36,7.18L6.9,30,16,25.22,25.1,30,23.36,19.87l7.36-7.18L20.55,11.22,16,2Z"/></svg>';
  const ICON_STAR_FILLED = '<svg class="ibm-icon ibm-icon--14" viewBox="0 0 32 32" width="14" height="14" fill="currentColor" aria-hidden="true" focusable="false"><path d="M16,2l-4.55,9.22L1.28,12.69l7.36,7.18L6.9,30,16,25.22,25.1,30,23.36,19.87l7.36-7.18L20.55,11.22,16,2Z"/></svg>';
  const ICON_LAUNCH = '<svg class="ibm-icon ibm-icon--14" viewBox="0 0 32 32" width="14" height="14" fill="currentColor" aria-hidden="true" focusable="false"><path d="M26,28H6a2.0027,2.0027,0,0,1-2-2V6A2.0027,2.0027,0,0,1,6,4H16V6H6V26H26V16h2V26A2.0027,2.0027,0,0,1,26,28Z"/><polygon points="20 2 20 4 26.586 4 18 12.586 19.414 14 28 5.414 28 12 30 12 30 2 20 2"/></svg>';

  function setBtnLabel(btn, text) {
    if (!btn) return;
    const span = btn.querySelector('span');
    if (span) span.textContent = text;
    else btn.textContent = text;
  }

  function getBtnLabel(btn) {
    if (!btn) return '';
    const span = btn.querySelector('span');
    return span ? span.textContent : btn.textContent;
  }

  const state = {
    routes: [],
    stops: [],
    stopMap: new Map(),
    routeIndex: new Map(), // `${route}|${bound}|${service_type}` -> routeObj
    favorites: loadFavorites(),
    nearbyStops: [],
    userCoords: null,

    filterMode: 'all', // 'all' | 'fav' | 'stops' | 'overnight' | 'airport' | 'cross' | 'nearby'
    searchQuery: '',
    layout: 'split', // 'split' | 'board' | 'map'
    sideMode: 'map', // 'map' | 'json'
    transitTab: 'sequence', // 'sequence' | 'stop-eta' | 'schema'
    showStopIds: false,
    autoRefresh: true,
    jsonSource: 'routeEta',
    currentTheme: 'endfield-dark',
    apiStatus: { kind: 'idle', labelKey: 'statusConnecting' },

    selectedRoute: null,
    selectedStopId: '',
    selectedSeq: null,

    routeStops: [],
    routeEtas: [],
    stopEtas: [],

    apiPayloads: {
      routeEta: { url: '', payload: null },
      routeStop: { url: '', payload: null },
      stopEta: { url: '', payload: null },
      stopInfo: { url: '', payload: null },
      routeInfo: { url: '', payload: null },
    },

    directoryMeta: {
      savedAt: null,
      fromCache: false,
      error: '',
    },
    autoTimer: null,
    tickTimer: null,
  };

  const $ = (id) => document.getElementById(id);
  const workspace = $('workspace');
  const apiStatusBadge = $('apiStatusBadge');
  const syncMeta = $('syncMeta');
  const refreshEtaBtn = $('refreshEtaBtn');
  const autoRefreshBtn = $('autoRefreshBtn');
  const nearbyBtn = $('nearbyBtn');
  const syncDirectoryBtn = $('syncDirectoryBtn');
  const langToggleBtn = $('langToggleBtn');

  const mainSearch = $('mainSearch');
  const clearMainSearch = $('clearMainSearch');
  const listPaneTitle = $('listPaneTitle');
  const visibleListCount = $('visibleListCount');
  const itemListEl = $('itemList');

  const countAll = $('countAll');
  const countFav = $('countFav');
  const countStops = $('countStops');
  const countOvernight = $('countOvernight');
  const countAirport = $('countAirport');
  const countCross = $('countCross');
  const countNearby = $('countNearby');

  const heroRouteBadge = $('heroRouteBadge');
  const routeHeaderTitle = $('routeHeaderTitle');
  const routeHeaderSub = $('routeHeaderSub');
  const flipBoundBtn = $('flipBoundBtn');
  const favRouteBtn = $('favRouteBtn');
  const showStopIdsChk = $('showStopIdsChk');
  const stopEtaBadge = $('stopEtaBadge');
  const selectedStopDock = $('selectedStopDock');
  const transitContent = $('transitContent');

  const sidePanelMeta = $('sidePanelMeta');
  const mapControls = $('mapControls');
  const jsonControls = $('jsonControls');
  const mapPanelBody = $('mapPanelBody');
  const jsonPanelBody = $('jsonPanelBody');
  const mapTileSelect = $('mapTileSelect');
  const fitRouteMapBtn = $('fitRouteMapBtn');
  const openGoogleMapBtn = $('openGoogleMapBtn');

  const jsonSourceSelect = $('jsonSourceSelect');
  const jsonEndpointUrl = $('jsonEndpointUrl');
  const copyEndpointBtn = $('copyEndpointBtn');
  const rawSearchInput = $('rawSearch');
  const rawMatchInfo = $('rawMatchInfo');
  const rawPrevMatch = $('rawPrevMatch');
  const rawNextMatch = $('rawNextMatch');
  const copyJsonBtn = $('copyJsonBtn');

  const jsonViewer = new window.KmbJsonViewer({
    viewport: $('rawViewport'),
    spacer: $('rawSpacer'),
    layer: $('rawLinesLayer'),
  });

  const mapViewer = new window.KmbMapViewer({
    container: $('leafletMap'),
    getUiTheme: () => state.currentTheme,
    onSelectStop: (stopId, seq) => {
      if (state.selectedRoute && seq != null) {
        selectRouteStop(stopId, Number(seq), { fromMap: true });
        if (state.transitTab === 'sequence') {
          const row = transitContent.querySelector(`.stop-row[data-seq="${Number(seq)}"]`);
          if (row) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      } else {
        selectStandaloneStop(stopId, { fromMap: true });
      }
    },
  });

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function routeKey(r) {
    return `${r.route}|${r.bound}|${r.service_type}`;
  }

  function loadFavorites() {
    try {
      const raw = localStorage.getItem(FAV_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveFavorites() {
    try {
      localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(state.favorites));
    } catch (_) {
      // ignore
    }
  }

  function isFavRoute(r) {
    return Boolean(r) && state.favorites.includes(routeKey(r));
  }

  function toggleFavRoute(r) {
    if (!r) return;
    const k = routeKey(r);
    const idx = state.favorites.indexOf(k);
    if (idx >= 0) state.favorites.splice(idx, 1);
    else state.favorites.unshift(k);
    saveFavorites();
    updateCounts();
    renderDirectoryList();
    updateHeroHeader();
  }

  function pickLoc(obj, prefix) {
    if (!obj) return '';
    if (getLang() === 'en') return obj[`${prefix}_en`] || obj[`${prefix}_tc`] || '';
    return obj[`${prefix}_tc`] || obj[`${prefix}_en`] || '';
  }

  function isLwbRoute(routeNo) {
    return /^(A|E|NA|S|R)\d/i.test(String(routeNo || ''));
  }

  function isOvernightRoute(routeNo) {
    return /^(N|NA)\d/i.test(String(routeNo || ''));
  }

  function isCrossHarbourRoute(routeNo) {
    return /^(1|3|6|9)\d{2}[A-Z]?$/i.test(String(routeNo || '')) || /^N(1|3|6|9)\d{2}/i.test(String(routeNo || ''));
  }

  function setStatus(kind, labelKey) {
    state.apiStatus = { kind, labelKey };
    apiStatusBadge.className = `vendor-badge vendor-${kind}`;
    apiStatusBadge.textContent = t(labelKey);
  }

  function updateSyncMeta() {
    if (state.directoryMeta.error) {
      syncMeta.textContent = t('syncMetaError', { msg: state.directoryMeta.error });
      return;
    }
    if (!state.directoryMeta.savedAt) {
      syncMeta.textContent = t('syncMetaInit');
      return;
    }
    const d = new Date(state.directoryMeta.savedAt);
    const pad = (n) => String(n).padStart(2, '0');
    const timeStr = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    syncMeta.textContent = t('syncMetaReady', {
      routes: state.routes.length.toLocaleString(),
      stops: state.stops.length.toLocaleString(),
      time: timeStr,
    });
  }

  function updateCounts() {
    countAll.textContent = state.routes.length;
    countFav.textContent = state.favorites.filter((k) => state.routeIndex.has(k)).length;
    countStops.textContent = state.stops.length;
    countOvernight.textContent = state.routes.filter((r) => isOvernightRoute(r.route)).length;
    countAirport.textContent = state.routes.filter((r) => isLwbRoute(r.route)).length;
    countCross.textContent = state.routes.filter((r) => isCrossHarbourRoute(r.route)).length;
    countNearby.textContent = state.nearbyStops.length;
  }

  function getFilteredItems() {
    const q = state.searchQuery.trim().toLowerCase();

    if (state.filterMode === 'nearby') {
      const list = state.nearbyStops;
      if (!q) return { mode: 'stops', items: list };
      return {
        mode: 'stops',
        items: list.filter((s) =>
          (s.name_tc || '').toLowerCase().includes(q) ||
          (s.name_en || '').toLowerCase().includes(q) ||
          (s.name_sc || '').toLowerCase().includes(q) ||
          (s.stop || '').toLowerCase().includes(q)
        ),
      };
    }

    if (state.filterMode === 'stops') {
      let matches = state.stops;
      if (q) {
        matches = state.stops.filter((s) =>
          (s.name_tc || '').toLowerCase().includes(q) ||
          (s.name_en || '').toLowerCase().includes(q) ||
          (s.name_sc || '').toLowerCase().includes(q) ||
          (s.stop || '').toLowerCase().includes(q)
        );
      }
      return { mode: 'stops', items: matches.slice(0, 250), totalMatched: matches.length };
    }

    const filteredRoutes = state.routes.filter((r) => {
      if (state.filterMode === 'fav' && !isFavRoute(r)) return false;
      if (state.filterMode === 'overnight' && !isOvernightRoute(r.route)) return false;
      if (state.filterMode === 'airport' && !isLwbRoute(r.route)) return false;
      if (state.filterMode === 'cross' && !isCrossHarbourRoute(r.route)) return false;

      if (q) {
        const hay = `${r.route} ${r.orig_tc || ''} ${r.orig_en || ''} ${r.orig_sc || ''} ${r.dest_tc || ''} ${r.dest_en || ''} ${r.dest_sc || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (q) {
      filteredRoutes.sort((a, b) => {
        const ar = a.route.toLowerCase();
        const br = b.route.toLowerCase();
        const aExact = ar === q ? 0 : (ar.startsWith(q) ? 1 : 2);
        const bExact = br === q ? 0 : (br.startsWith(q) ? 1 : 2);
        return aExact - bExact;
      });
    }

    return { mode: 'routes', items: filteredRoutes.slice(0, 300), totalMatched: filteredRoutes.length };
  }

  function renderDirectoryList() {
    if (state.routes.length === 0 && !state.directoryMeta.error) return;

    const res = getFilteredItems();
    if (state.filterMode === 'stops') listPaneTitle.textContent = t('listTitleStops');
    else if (state.filterMode === 'nearby') listPaneTitle.textContent = t('listTitleNearby');
    else if (state.filterMode === 'fav') listPaneTitle.textContent = t('listTitleFav');
    else listPaneTitle.textContent = t('listTitleRoutes');

    const countVal = res.totalMatched !== undefined ? res.totalMatched : res.items.length;
    visibleListCount.textContent = res.mode === 'stops'
      ? t('listCountStops', { n: countVal })
      : t('listCountRoutes', { n: countVal });

    if (res.items.length === 0) {
      let emptyText = t('noMatchItems');
      if (state.filterMode === 'fav' && !state.searchQuery.trim()) emptyText = t('noFavItems');
      if (state.filterMode === 'nearby' && !state.userCoords) emptyText = t('noNearbyItems');
      itemListEl.innerHTML = `<div class="empty-state"><p class="muted-text">${escapeHtml(emptyText)}</p></div>`;
      return;
    }

    if (res.mode === 'stops') {
      itemListEl.innerHTML = res.items.map((s) => {
        const selected = state.selectedStopId === s.stop && !state.selectedRoute;
        const distBadge = typeof s.distanceM === 'number'
          ? `<span class="bound-badge">${s.distanceM < 1000 ? t('distMeters', { m: Math.round(s.distanceM) }) : t('distKm', { km: (s.distanceM / 1000).toFixed(2) })}</span>`
          : '';
        return `
          <div class="dir-card ${selected ? 'selected' : ''}" data-stop-id="${escapeHtml(s.stop)}">
            <div class="dir-card-top">
              <div class="dir-badges">
                <span class="route-badge">STOP</span>
                ${distBadge}
              </div>
              <span class="muted-text">${escapeHtml(s.stop.slice(0, 8))}…</span>
            </div>
            <div class="dir-card-title">${escapeHtml(pickLoc(s, 'name'))}</div>
            <div class="dir-card-meta">
              <span>${escapeHtml(getLang() === 'en' ? (s.name_tc || '') : (s.name_en || ''))}</span>
              <span>${escapeHtml(s.lat)}, ${escapeHtml(s.long)}</span>
            </div>
          </div>
        `;
      }).join('');

      itemListEl.querySelectorAll('[data-stop-id]').forEach((el) => {
        el.addEventListener('click', () => {
          const sid = el.getAttribute('data-stop-id');
          if (sid) selectStandaloneStop(sid);
        });
      });
      return;
    }

    const selKey = state.selectedRoute ? routeKey(state.selectedRoute) : '';
    itemListEl.innerHTML = res.items.map((r) => {
      const k = routeKey(r);
      const selected = k === selKey;
      const fav = isFavRoute(r);
      const badgeCls = isOvernightRoute(r.route) ? 'overnight' : (isLwbRoute(r.route) ? 'lwb' : '');
      const boundText = r.bound === 'I' ? t('boundInbound') : t('boundOutbound');
      const svcHtml = String(r.service_type) !== '1'
        ? `<span class="svc-badge">${escapeHtml(t('serviceTypeTag', { st: r.service_type }))}</span>`
        : '';

      return `
        <div class="dir-card ${selected ? 'selected' : ''}" data-route-key="${escapeHtml(k)}">
          <div class="dir-card-top">
            <div class="dir-badges">
              <span class="route-badge ${badgeCls}">${escapeHtml(r.route)}</span>
              <span class="bound-badge">${escapeHtml(boundText)}</span>
              ${svcHtml}
            </div>
            <button type="button" class="fav-star-btn ${fav ? 'active' : ''}" data-fav-key="${escapeHtml(k)}" title="${escapeHtml(t('favToggleTitle'))}" aria-label="${escapeHtml(t('favToggleTitle'))}">${fav ? ICON_STAR_FILLED : ICON_STAR_OUTLINE}</button>
          </div>
          <div class="dir-card-title">${escapeHtml(pickLoc(r, 'orig'))} → ${escapeHtml(pickLoc(r, 'dest'))}</div>
          <div class="dir-card-meta">
            <span>${isLwbRoute(r.route) ? 'LWB / KMB' : 'KMB'}</span>
            <span>svc=${escapeHtml(r.service_type)}</span>
          </div>
        </div>
      `;
    }).join('');

    itemListEl.querySelectorAll('[data-route-key]').forEach((el) => {
      el.addEventListener('click', (e) => {
        const favBtn = e.target.closest('[data-fav-key]');
        if (favBtn) {
          e.stopPropagation();
          const fk = favBtn.getAttribute('data-fav-key');
          const r = state.routeIndex.get(fk);
          if (r) toggleFavRoute(r);
          return;
        }
        const rk = el.getAttribute('data-route-key');
        const r = state.routeIndex.get(rk);
        if (r) selectRoute(r);
      });
    });
  }

  function updateHeroHeader() {
    if (state.selectedRoute) {
      const r = state.selectedRoute;
      const badgeCls = isOvernightRoute(r.route) ? 'overnight' : (isLwbRoute(r.route) ? 'lwb' : '');
      heroRouteBadge.className = `hero-route-badge ${badgeCls}`;
      heroRouteBadge.textContent = r.route;

      const boundText = r.bound === 'I' ? t('boundInbound') : t('boundOutbound');
      const svcText = String(r.service_type) !== '1' ? ` · ${t('serviceTypeTag', { st: r.service_type })}` : '';
      routeHeaderTitle.textContent = `${pickLoc(r, 'orig')} → ${pickLoc(r, 'dest')}`;
      routeHeaderSub.textContent = `${boundText}${svcText} · ${isLwbRoute(r.route) ? 'LWB / KMB' : 'KMB'}`;

      const oppBound = r.bound === 'O' ? 'I' : 'O';
      const hasOpp = state.routeIndex.has(`${r.route}|${oppBound}|${r.service_type}`);
      flipBoundBtn.classList.toggle('hidden', !hasOpp);

      const fav = isFavRoute(r);
      favRouteBtn.classList.remove('hidden');
      favRouteBtn.innerHTML = fav ? ICON_STAR_FILLED : ICON_STAR_OUTLINE;
      favRouteBtn.classList.toggle('active-fav', fav);
    } else if (state.selectedStopId) {
      const stopObj = state.stopMap.get(state.selectedStopId);
      heroRouteBadge.className = 'hero-route-badge';
      heroRouteBadge.textContent = 'STOP';
      routeHeaderTitle.textContent = stopObj ? pickLoc(stopObj, 'name') : state.selectedStopId;
      routeHeaderSub.textContent = stopObj ? `${getLang() === 'en' ? stopObj.name_tc : stopObj.name_en} · ${state.selectedStopId}` : state.selectedStopId;
      flipBoundBtn.classList.add('hidden');
      favRouteBtn.classList.add('hidden');
    } else {
      heroRouteBadge.className = 'hero-route-badge';
      heroRouteBadge.textContent = '--';
      routeHeaderTitle.textContent = t('stopsTitle');
      routeHeaderSub.textContent = t('stopsSubtitleEmpty');
      flipBoundBtn.classList.add('hidden');
      favRouteBtn.classList.add('hidden');
    }
  }

  async function selectRoute(routeObj, opts) {
    const keepStopId = opts && opts.keepStopId ? opts.keepStopId : '';
    const prevKey = state.selectedRoute ? routeKey(state.selectedRoute) : '';
    const isSameRouteRefresh = Boolean(keepStopId) && prevKey === routeKey(routeObj);
    const prevScrollTop = isSameRouteRefresh ? transitContent.scrollTop : 0;

    state.selectedRoute = routeObj;
    if (!keepStopId) {
      state.selectedStopId = '';
      state.selectedSeq = null;
      state.stopEtas = [];
      if (state.transitTab === 'schema') {
        state.transitTab = 'sequence';
        syncTransitTabsUI();
      }
    }

    updateHeroHeader();
    if (!isSameRouteRefresh) {
      renderDirectoryList();
      selectedStopDock.classList.add('hidden');
      if (state.transitTab === 'sequence') {
        transitContent.innerHTML = `<div class="empty-state"><p class="muted-text">${escapeHtml(t('stopsLoading'))}</p></div>`;
      }
    }
    setStatus('fetching', 'statusFetching');

    try {
      const [stopsRes, etaRes, infoRes] = await Promise.all([
        window.KmbApi.fetchRouteStops(routeObj.route, routeObj.bound, routeObj.service_type),
        window.KmbApi.fetchRouteEta(routeObj.route, routeObj.service_type),
        window.KmbApi.fetchRouteInfo(routeObj.route, routeObj.bound, routeObj.service_type),
      ]);

      state.routeStops = Array.isArray(stopsRes.data) ? stopsRes.data : [];
      state.routeEtas = Array.isArray(etaRes.data) ? etaRes.data : [];

      state.apiPayloads.routeStop = { url: stopsRes.url, payload: stopsRes.payload };
      state.apiPayloads.routeEta = { url: etaRes.url, payload: etaRes.payload };
      state.apiPayloads.routeInfo = { url: infoRes.url, payload: infoRes.payload };

      setStatus('live', 'statusLive');

      let targetStop = null;
      if (keepStopId) {
        targetStop = state.routeStops.find((s) => s.stop === keepStopId);
      }
      if (!targetStop && state.routeStops.length > 0) {
        targetStop = state.routeStops[0];
      }

      if (targetStop) {
        await selectRouteStop(targetStop.stop, Number(targetStop.seq), {
          skipJsonAutoSwitch: true,
          fitMap: !isSameRouteRefresh,
          skipMapFocus: !isSameRouteRefresh,
        });
        if (isSameRouteRefresh) transitContent.scrollTop = prevScrollTop;
      } else {
        renderSelectedStopDock();
        renderTransitContent();
        renderMapView({ fitBounds: !isSameRouteRefresh });
      }
      refreshJsonViewerSource();
    } catch (err) {
      setStatus('error', 'statusError');
      transitContent.innerHTML = `<div class="empty-state"><p class="muted-text">${escapeHtml(err.message || String(err))}</p></div>`;
    }
  }

  async function selectRouteStop(stopId, seq, opts) {
    state.selectedStopId = stopId;
    state.selectedSeq = seq;
    renderSelectedStopDock();
    renderTransitContent();
    renderMapView({ fitBounds: Boolean(opts && opts.fitMap) });
    if (!(opts && opts.skipMapFocus) && !(opts && opts.fromMap)) {
      mapViewer.focusStop(stopId, seq, false);
    }

    try {
      const [stopEtaRes, stopInfoRes] = await Promise.all([
        window.KmbApi.fetchStopEta(stopId),
        window.KmbApi.fetchStopInfo(stopId),
      ]);
      state.stopEtas = Array.isArray(stopEtaRes.data) ? stopEtaRes.data : [];
      state.apiPayloads.stopEta = { url: stopEtaRes.url, payload: stopEtaRes.payload };
      state.apiPayloads.stopInfo = { url: stopInfoRes.url, payload: stopInfoRes.payload };

      if (!opts || !opts.skipJsonAutoSwitch) {
        if (state.transitTab === 'stop-eta') {
          state.jsonSource = 'stopEta';
          jsonSourceSelect.value = 'stopEta';
        }
      }
      renderSelectedStopDock();
      renderTransitContent();
      refreshJsonViewerSource();
    } catch (_) {
      // keep existing route ETAs
    }
  }

  async function selectStandaloneStop(stopId, opts) {
    state.selectedRoute = null;
    state.routeStops = [];
    state.routeEtas = [];
    state.selectedStopId = stopId;
    state.selectedSeq = null;
    updateHeroHeader();
    renderDirectoryList();
    setStatus('fetching', 'statusFetching');

    try {
      const [stopEtaRes, stopInfoRes] = await Promise.all([
        window.KmbApi.fetchStopEta(stopId),
        window.KmbApi.fetchStopInfo(stopId),
      ]);
      state.stopEtas = Array.isArray(stopEtaRes.data) ? stopEtaRes.data : [];
      state.apiPayloads.stopEta = { url: stopEtaRes.url, payload: stopEtaRes.payload };
      state.apiPayloads.stopInfo = { url: stopInfoRes.url, payload: stopInfoRes.payload };
      state.jsonSource = 'stopEta';
      jsonSourceSelect.value = 'stopEta';
      state.transitTab = 'stop-eta';
      syncTransitTabsUI();

      setStatus('live', 'statusLive');
      renderSelectedStopDock();
      renderTransitContent();
      renderMapView({ fitBounds: !(opts && opts.fromMap) });
      if (!(opts && opts.fromMap)) {
        mapViewer.focusStop(stopId, null, true);
      }
      refreshJsonViewerSource();
    } catch (err) {
      setStatus('error', 'statusError');
      transitContent.innerHTML = `<div class="empty-state"><p class="muted-text">${escapeHtml(err.message || String(err))}</p></div>`;
    }
  }

  function formatEtaChip(etaRec, nowMs) {
    const diff = window.KmbApi.computeEtaDiff(etaRec.eta, nowMs);
    if (!diff.valid) {
      const rmk = pickLoc(etaRec, 'rmk') || t('etaNone');
      return { cls: 'none', text: rmk };
    }
    if (diff.diffMin <= 0) return { cls: 'urgent', text: t('etaArriving') };
    if (diff.diffMin <= 5) return { cls: 'urgent', text: t('etaMinutes', { m: diff.diffMin }) };
    if (diff.diffMin <= 15) return { cls: 'soon', text: t('etaMinutes', { m: diff.diffMin }) };
    return { cls: 'later', text: t('etaMinutes', { m: diff.diffMin }) };
  }

  function getEtasForRouteSeq(bound, seq) {
    return state.routeEtas
      .filter((e) => String(e.dir).toUpperCase() === String(bound).toUpperCase() && Number(e.seq) === Number(seq))
      .sort((a, b) => Number(a.eta_seq) - Number(b.eta_seq));
  }

  function renderSelectedStopDock() {
    const distinctRoutes = new Set(state.stopEtas.map((e) => `${e.route}|${e.dir}|${e.service_type}`));
    stopEtaBadge.textContent = distinctRoutes.size;

    if (!state.selectedStopId || state.transitTab === 'schema') {
      selectedStopDock.classList.add('hidden');
      return;
    }

    selectedStopDock.classList.remove('hidden');
    const stopObj = state.stopMap.get(state.selectedStopId);
    const stopName = stopObj ? pickLoc(stopObj, 'name') : state.selectedStopId;
    const nowMs = Date.now();
    const lat = stopObj ? stopObj.lat : '';
    const lng = stopObj ? stopObj.long : '';
    const gmapUrl = lat && lng ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}` : '';

    const etas = state.selectedRoute && state.selectedSeq != null
      ? getEtasForRouteSeq(state.selectedRoute.bound, state.selectedSeq).slice(0, 3)
      : [];

    let bodyHtml = '';
    if (state.selectedRoute) {
      if (etas.length === 0) {
        bodyHtml = `<div class="dock-empty">${escapeHtml(t('noEtaData'))}</div>`;
      } else {
        bodyHtml = `<div class="dock-eta-grid">${etas.map((e, idx) => {
          const diff = window.KmbApi.computeEtaDiff(e.eta, nowMs);
          let countdownText = t('etaNone');
          if (diff.valid) {
            countdownText = diff.diffMin <= 0 ? t('etaArriving') : t('etaMinutes', { m: diff.diffMin });
          }
          const rmk = pickLoc(e, 'rmk');
          return `
            <div class="eta-card ${idx === 0 ? 'primary' : ''}">
              <div class="eta-card-head">
                <span>${escapeHtml(t('etaSeqBadge', { n: e.eta_seq }))}</span>
                <span>${escapeHtml(diff.timeStr)}</span>
              </div>
              <div class="eta-countdown">${escapeHtml(countdownText)}</div>
              ${rmk ? `<div class="eta-remark">${escapeHtml(rmk)}</div>` : ''}
            </div>
          `;
        }).join('')}</div>`;
      }
    } else {
      bodyHtml = `<div class="dock-empty">${escapeHtml(t('stopModeBanner', { name: stopName }))}</div>`;
    }

    selectedStopDock.innerHTML = `
      <div class="dock-header">
        <div class="dock-stop-title">
          ${state.selectedSeq != null ? `<span class="dock-seq-pill">#${escapeHtml(state.selectedSeq)}</span>` : ''}
          <span class="dock-stop-name">${escapeHtml(stopName)}</span>
        </div>
        <div class="dock-actions">
          <button type="button" id="dockAllRoutesBtn" class="btn btn-xs btn-secondary">${escapeHtml(t('dockAllRoutesBtn', { n: distinctRoutes.size }))}</button>
          ${gmapUrl ? `<a class="btn btn-xs btn-secondary" href="${gmapUrl}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(t('dockGoogleMap'))}</span>${ICON_LAUNCH}</a>` : ''}
          <button type="button" id="dockJsonBtn" class="btn btn-xs btn-secondary"><span>${escapeHtml(t('dockInspectJson'))}</span>${ICON_LAUNCH}</button>
        </div>
      </div>
      ${bodyHtml}
      <div class="dock-meta-bar">
        <span>ID: ${escapeHtml(state.selectedStopId)}</span>
        ${lat && lng ? `<span>${escapeHtml(t('dockCoords'))}: ${escapeHtml(lat)}, ${escapeHtml(lng)}</span>` : ''}
      </div>
    `;

    const allRoutesBtn = $('dockAllRoutesBtn');
    if (allRoutesBtn) {
      allRoutesBtn.addEventListener('click', () => {
        state.transitTab = 'stop-eta';
        syncTransitTabsUI();
        renderSelectedStopDock();
        renderTransitContent();
      });
    }

    const dockJsonBtn = $('dockJsonBtn');
    if (dockJsonBtn) {
      dockJsonBtn.addEventListener('click', () => {
        if (state.layout === 'board') setLayout('split');
        setSideMode('json');
      });
    }
  }

  function syncTransitTabsUI() {
    document.querySelectorAll('.transit-tabs .tab-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-tab') === state.transitTab);
    });
  }

  function renderTransitContent() {
    if (state.transitTab === 'schema') {
      renderSchemaTab();
      return;
    }

    if (state.transitTab === 'stop-eta') {
      renderStopEtaTab();
      return;
    }

    // Default: 'sequence'
    if (!state.selectedRoute) {
      if (state.selectedStopId) {
        renderStopEtaTab();
      } else {
        transitContent.innerHTML = `<div class="empty-state"><p class="muted-text">${escapeHtml(t('stopsEmpty'))}</p></div>`;
      }
      return;
    }

    if (state.routeStops.length === 0) {
      transitContent.innerHTML = `<div class="empty-state"><p class="muted-text">${escapeHtml(t('noEtaData'))}</p></div>`;
      return;
    }

    const nowMs = Date.now();
    const bound = state.selectedRoute.bound;
    const rowsHtml = state.routeStops.map((rs) => {
      const seqNum = Number(rs.seq);
      const stopObj = state.stopMap.get(rs.stop);
      const stopName = stopObj ? pickLoc(stopObj, 'name') : rs.stop;
      const stopAlt = stopObj ? (getLang() === 'en' ? stopObj.name_tc : stopObj.name_en) : '';
      const selected = state.selectedStopId === rs.stop && Number(state.selectedSeq) === seqNum;

      const etas = getEtasForRouteSeq(bound, seqNum).slice(0, 3);
      let chipsHtml = '';
      if (etas.length === 0) {
        chipsHtml = `<span class="eta-chip none">${escapeHtml(t('etaNone'))}</span>`;
      } else {
        chipsHtml = etas.map((e) => {
          const c = formatEtaChip(e, nowMs);
          return `<span class="eta-chip ${c.cls}">${escapeHtml(c.text)}</span>`;
        }).join('');
      }

      const subParts = [];
      if (stopAlt) subParts.push(stopAlt);
      if (state.showStopIds) subParts.push(rs.stop);

      return `
        <div class="stop-row ${selected ? 'selected' : ''}" data-seq="${seqNum}" data-stop="${escapeHtml(rs.stop)}">
          <div class="stop-row-left">
            <span class="stop-seq-node">${seqNum}</span>
            <div class="stop-name-wrap">
              <span class="stop-name-main">${escapeHtml(stopName)}</span>
              ${subParts.length ? `<span class="stop-name-sub">${escapeHtml(subParts.join(' · '))}</span>` : ''}
            </div>
          </div>
          <div class="stop-eta-chips">${chipsHtml}</div>
        </div>
      `;
    }).join('');

    transitContent.innerHTML = `<div class="stop-timeline">${rowsHtml}</div>`;
    transitContent.querySelectorAll('.stop-row').forEach((row) => {
      row.addEventListener('click', () => {
        const sid = row.getAttribute('data-stop');
        const seq = Number(row.getAttribute('data-seq'));
        selectRouteStop(sid, seq);
      });
    });
  }

  function renderStopEtaTab() {
    if (!state.selectedStopId) {
      transitContent.innerHTML = `<div class="empty-state"><p class="muted-text">${escapeHtml(t('stopsEmpty'))}</p></div>`;
      return;
    }

    if (state.stopEtas.length === 0) {
      transitContent.innerHTML = `<div class="empty-state"><p class="muted-text">${escapeHtml(t('noStopEtaData'))}</p></div>`;
      return;
    }

    const nowMs = Date.now();
    const groups = new Map();
    for (const rec of state.stopEtas) {
      const gk = `${rec.route}|${rec.dir}|${rec.service_type}`;
      if (!groups.has(gk)) groups.set(gk, []);
      groups.get(gk).push(rec);
    }

    const rowsHtml = Array.from(groups.entries()).map(([gk, recs]) => {
      recs.sort((a, b) => Number(a.eta_seq) - Number(b.eta_seq));
      const first = recs[0];
      const dest = pickLoc(first, 'dest');
      const badgeCls = isOvernightRoute(first.route) ? 'overnight' : (isLwbRoute(first.route) ? 'lwb' : '');
      const chips = recs.slice(0, 3).map((r) => {
        const c = formatEtaChip(r, nowMs);
        return `<span class="eta-chip ${c.cls}">${escapeHtml(c.text)}</span>`;
      }).join('');
      return `
        <div class="stop-route-row" data-jump-route="${escapeHtml(gk)}">
          <div class="stop-route-info">
            <span class="route-badge ${badgeCls}">${escapeHtml(first.route)}</span>
            <span class="bound-badge">${escapeHtml(first.dir)}</span>
            <span class="stop-route-dest">→ ${escapeHtml(dest)}</span>
          </div>
          <div class="stop-eta-chips">${chips}</div>
        </div>
      `;
    }).join('');

    transitContent.innerHTML = `
      <div class="standalone-banner">${escapeHtml(t('stopEtaHint'))}</div>
      <div class="stop-route-list">${rowsHtml}</div>
    `;

    transitContent.querySelectorAll('[data-jump-route]').forEach((el) => {
      el.addEventListener('click', () => {
        const gk = el.getAttribute('data-jump-route');
        const rObj = state.routeIndex.get(gk);
        if (rObj) {
          state.transitTab = 'sequence';
          syncTransitTabsUI();
          selectRoute(rObj, { keepStopId: state.selectedStopId });
        }
      });
    });
  }

  function renderSchemaTab() {
    transitContent.innerHTML = `
      <div class="card">
        <div class="card-title">${escapeHtml(t('schemaIntroTitle'))}</div>
        <table class="kv-table">
          <tr><th>Base URL</th><td>https://data.etabus.gov.hk/v1/transport/kmb</td></tr>
          <tr><th>CORS</th><td>access-control-allow-origin: * (GET JSON)</td></tr>
          <tr><th>Timestamp</th><td>ISO 8601 with timezone (+08:00)</td></tr>
          <tr><th>Coordinates</th><td>WGS84 decimal degrees (lat, long)</td></tr>
        </table>
      </div>
      <div class="card">
        <div class="card-title">${escapeHtml(t('schemaWrapperTitle'))}</div>
        <table class="kv-table">
          <tr><th>type</th><td>Route / RouteList / Stop / StopList / RouteStop / ETA / StopETA / RouteETA</td></tr>
          <tr><th>version</th><td>Major.Minor (e.g. "1.0")</td></tr>
          <tr><th>generated_timestamp</th><td>Response generation timestamp before cache</td></tr>
          <tr><th>data</th><td>Object or Array of objects (empty if not found)</td></tr>
        </table>
      </div>
      <div class="card">
        <div class="card-title">${escapeHtml(t('schemaEndpointsTitle'))}</div>
        <table class="kv-table">
          <tr><th>GET /route/</th><td>All KMB &amp; LWB routes (~345 KB)</td></tr>
          <tr><th>GET /stop/</th><td>All bus stops &amp; WGS84 coords (~1.05 MB)</td></tr>
          <tr><th>GET /route-stop/{r}/{dir}/{st}</th><td>Ordered stop seq ({dir}: outbound / inbound)</td></tr>
          <tr><th>GET /route-eta/{r}/{st}</th><td>Live ETAs for all stops on route</td></tr>
          <tr><th>GET /stop-eta/{stop_id}</th><td>Live ETAs for all routes at a stop</td></tr>
        </table>
      </div>
      <div class="card">
        <div class="card-title">${escapeHtml(t('schemaQuirksTitle'))}</div>
        <table class="kv-table">
          <tr><th>bound vs dir</th><td>URL uses outbound/inbound; Route &amp; RouteStop return bound ("O"/"I"); ETA returns dir ("O"/"I")</td></tr>
          <tr><th>co field</th><td>Both KMB and LWB routes return co: "KMB"</td></tr>
          <tr><th>Types in JSON</th><td>/route-stop/ returns seq as String; /route-eta/ returns seq &amp; service_type as Number</td></tr>
        </table>
      </div>
    `;
  }

  function updateSidePanelMeta() {
    if (state.sideMode === 'map') {
      sidePanelMeta.textContent = t('mapStopsCount', { n: mapViewer.getMarkerCount() });
    } else {
      sidePanelMeta.textContent = t('rawLinesCount', { n: jsonViewer.getLineCount().toLocaleString() });
    }
  }

  function renderMapView(opts) {
    const nowMs = Date.now();
    let mapStops = [];
    let drawPolyline = false;
    let userCoords = null;

    if (state.selectedRoute && state.routeStops.length > 0) {
      drawPolyline = true;
      const bound = state.selectedRoute.bound;
      mapStops = state.routeStops.map((rs) => {
        const seqNum = Number(rs.seq);
        const stopObj = state.stopMap.get(rs.stop);
        const etas = getEtasForRouteSeq(bound, seqNum).slice(0, 2);
        const etaSummary = etas.length > 0
          ? etas.map((e) => formatEtaChip(e, nowMs).text).join(' · ')
          : t('etaNone');
        return {
          stopId: rs.stop,
          seq: seqNum,
          name: stopObj ? pickLoc(stopObj, 'name') : rs.stop,
          altName: stopObj ? (getLang() === 'en' ? stopObj.name_tc : stopObj.name_en) : '',
          lat: stopObj ? stopObj.lat : null,
          lng: stopObj ? stopObj.long : null,
          etaSummary,
        };
      });
    } else if (state.filterMode === 'nearby' && state.nearbyStops.length > 0) {
      userCoords = state.userCoords;
      mapStops = state.nearbyStops.map((s) => ({
        stopId: s.stop,
        seq: null,
        name: pickLoc(s, 'name'),
        altName: getLang() === 'en' ? s.name_tc : s.name_en,
        lat: s.lat,
        lng: s.long,
        etaSummary: s.distanceM < 1000 ? t('distMeters', { m: Math.round(s.distanceM) }) : t('distKm', { km: (s.distanceM / 1000).toFixed(2) }),
      }));
    } else if (state.selectedStopId) {
      const stopObj = state.stopMap.get(state.selectedStopId);
      if (stopObj) {
        mapStops = [{
          stopId: stopObj.stop,
          seq: null,
          name: pickLoc(stopObj, 'name'),
          altName: getLang() === 'en' ? stopObj.name_tc : stopObj.name_en,
          lat: stopObj.lat,
          lng: stopObj.long,
          etaSummary: '',
        }];
      }
    }

    mapViewer.render({
      stops: mapStops,
      selectedStopId: state.selectedStopId,
      selectedSeq: state.selectedSeq,
      drawPolyline,
      fitBounds: Boolean(opts && opts.fitBounds),
      userCoords,
      userLabel: t('mapYourLocation'),
      gmapLabel: t('dockGoogleMap'),
    });

    const selStop = state.selectedStopId ? state.stopMap.get(state.selectedStopId) : null;
    if (selStop && selStop.lat && selStop.long) {
      openGoogleMapBtn.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selStop.lat},${selStop.long}`)}`;
      openGoogleMapBtn.classList.remove('hidden');
    } else {
      openGoogleMapBtn.classList.add('hidden');
    }

    updateSidePanelMeta();
  }

  function refreshJsonViewerSource() {
    const entry = state.apiPayloads[state.jsonSource];
    copyEndpointBtn.classList.toggle('hidden', !(entry && entry.url));
    if (!entry || !entry.payload) {
      jsonEndpointUrl.textContent = window.KmbApi.BASE_URL;
      jsonViewer.setPayload(null);
      updateSidePanelMeta();
      return;
    }
    jsonEndpointUrl.textContent = entry.url;
    jsonViewer.setPayload(entry.payload);
    updateSidePanelMeta();

    if (state.selectedStopId) {
      const idx = jsonViewer.findFirstLineContaining(state.selectedStopId);
      if (idx >= 0) jsonViewer.scrollToLine(idx);
    }
  }

  async function refreshCurrentEtas() {
    if (state.selectedRoute) {
      await selectRoute(state.selectedRoute, { keepStopId: state.selectedStopId });
    } else if (state.selectedStopId) {
      await selectStandaloneStop(state.selectedStopId);
    }
  }

  async function initDirectory(forceRefresh) {
    setStatus('fetching', 'statusFetching');
    try {
      const dir = await window.KmbApi.loadDirectory(forceRefresh);
      state.routes = dir.routes;
      state.stops = dir.stops;
      state.directoryMeta = {
        savedAt: dir.savedAt,
        fromCache: dir.fromCache,
        error: '',
      };

      state.stopMap.clear();
      for (const s of state.stops) state.stopMap.set(s.stop, s);

      state.routeIndex.clear();
      for (const r of state.routes) state.routeIndex.set(routeKey(r), r);

      updateSyncMeta();
      updateCounts();
      setStatus(dir.fromCache ? 'idle' : 'live', dir.fromCache ? 'statusCached' : 'statusLive');
      renderDirectoryList();

      if (!state.selectedRoute && !state.selectedStopId && state.routes.length > 0) {
        const defaultRoute =
          state.routeIndex.get('1A|O|1') ||
          state.routes.find((r) => r.route === '1A') ||
          state.routes[0];
        if (defaultRoute) await selectRoute(defaultRoute);
      }
    } catch (err) {
      state.directoryMeta.error = err.message || String(err);
      updateSyncMeta();
      setStatus('error', 'statusError');
      itemListEl.innerHTML = `<div class="empty-state"><p class="muted-text">${escapeHtml(state.directoryMeta.error)}</p></div>`;
    }
  }

  function findNearbyStops() {
    if (!navigator.geolocation) {
      alert(t('geoNotSupported'));
      return;
    }
    const oldText = getBtnLabel(nearbyBtn);
    setBtnLabel(nearbyBtn, t('nearbyLocating'));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBtnLabel(nearbyBtn, t('nearbyBtn'));
        state.userCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const list = [];
        for (const s of state.stops) {
          const lat = parseFloat(s.lat);
          const lng = parseFloat(s.long);
          if (Number.isNaN(lat) || Number.isNaN(lng)) continue;
          const d = window.KmbApi.haversineMeters(state.userCoords.lat, state.userCoords.lng, lat, lng);
          if (d <= 800) list.push({ ...s, distanceM: d });
        }
        list.sort((a, b) => a.distanceM - b.distanceM);
        state.nearbyStops = list;
        state.filterMode = 'nearby';
        syncFilterPillsUI();
        updateCounts();
        renderDirectoryList();
        if (list.length > 0) {
          selectStandaloneStop(list[0].stop);
        } else {
          state.selectedRoute = null;
          state.selectedStopId = '';
          updateHeroHeader();
          renderSelectedStopDock();
          renderTransitContent();
          renderMapView({ fitBounds: true });
        }
      },
      (err) => {
        setBtnLabel(nearbyBtn, oldText);
        alert(t('geoDenied', { msg: err.message || String(err.code) }));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  function syncFilterPillsUI() {
    document.querySelectorAll('.filter-pills .pill').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-filter') === state.filterMode);
    });
  }

  function setLayout(layout) {
    state.layout = layout;
    workspace.classList.remove('layout-split', 'layout-board', 'layout-map');
    workspace.classList.add(`layout-${layout}`);
    document.querySelectorAll('.layout-switch .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-layout') === layout);
    });
    jsonViewer.renderNow();
    mapViewer.invalidateSize();
  }

  function setSideMode(mode) {
    state.sideMode = mode === 'json' ? 'json' : 'map';
    const isMap = state.sideMode === 'map';
    mapControls.classList.toggle('hidden', !isMap);
    jsonControls.classList.toggle('hidden', isMap);
    mapPanelBody.classList.toggle('hidden', !isMap);
    jsonPanelBody.classList.toggle('hidden', isMap);
    document.querySelectorAll('.side-mode-switch .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-side-mode') === state.sideMode);
    });
    if (isMap) {
      mapViewer.invalidateSize();
      renderMapView();
    } else {
      jsonViewer.renderNow();
    }
    updateSidePanelMeta();
  }

  function syncAutoRefreshUI() {
    setBtnLabel(autoRefreshBtn, state.autoRefresh ? t('autoRefreshOn') : t('autoRefreshOff'));
    autoRefreshBtn.classList.toggle('active-toggle', state.autoRefresh);
  }

  function applyLanguage() {
    if (window.KmbI18n) window.KmbI18n.applyDom(document);
    setStatus(state.apiStatus.kind, state.apiStatus.labelKey);
    syncAutoRefreshUI();
    updateSyncMeta();
    updateHeroHeader();
    renderDirectoryList();
    renderSelectedStopDock();
    renderTransitContent();
    renderMapView();
    updateSidePanelMeta();
  }

  // Lock single unified IBM Gray × Endfield dark theme
  state.currentTheme = 'endfield-dark';
  document.documentElement.setAttribute('data-theme', 'endfield-dark');

  let pendingLang = null;
  langToggleBtn.addEventListener('click', () => {
    const next = (pendingLang || getLang()) === 'en' ? 'zh-Hant' : 'en';
    pendingLang = next;
    const runSwap = () => {
      pendingLang = null;
      window.KmbI18n.setLang(next);
      applyLanguage();
    };
    if (window.EFPageTransition && typeof window.EFPageTransition.switchLang === 'function') {
      window.EFPageTransition.switchLang(next, runSwap, langToggleBtn);
    } else {
      runSwap();
    }
  });

  // Topbar actions
  refreshEtaBtn.addEventListener('click', () => refreshCurrentEtas());
  autoRefreshBtn.addEventListener('click', () => {
    state.autoRefresh = !state.autoRefresh;
    syncAutoRefreshUI();
  });
  nearbyBtn.addEventListener('click', () => findNearbyStops());
  syncDirectoryBtn.addEventListener('click', () => initDirectory(true));

  document.querySelectorAll('.layout-switch .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => setLayout(btn.getAttribute('data-layout')));
  });

  document.querySelectorAll('.side-mode-switch .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => setSideMode(btn.getAttribute('data-side-mode')));
  });

  mapTileSelect.addEventListener('change', () => mapViewer.setTileMode(mapTileSelect.value));
  fitRouteMapBtn.addEventListener('click', () => mapViewer.fitAll());

  // Search & filters
  mainSearch.addEventListener('input', () => {
    state.searchQuery = mainSearch.value;
    clearMainSearch.classList.toggle('hidden', !state.searchQuery);
    renderDirectoryList();
  });

  clearMainSearch.addEventListener('click', () => {
    mainSearch.value = '';
    state.searchQuery = '';
    clearMainSearch.classList.add('hidden');
    renderDirectoryList();
  });

  document.querySelectorAll('.filter-pills .pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filterMode = btn.getAttribute('data-filter');
      syncFilterPillsUI();
      renderDirectoryList();
    });
  });

  // Route controls
  flipBoundBtn.addEventListener('click', () => {
    if (!state.selectedRoute) return;
    const oppBound = state.selectedRoute.bound === 'O' ? 'I' : 'O';
    const oppRoute = state.routeIndex.get(`${state.selectedRoute.route}|${oppBound}|${state.selectedRoute.service_type}`);
    if (oppRoute) selectRoute(oppRoute);
  });

  favRouteBtn.addEventListener('click', () => {
    if (state.selectedRoute) toggleFavRoute(state.selectedRoute);
  });

  showStopIdsChk.addEventListener('change', () => {
    state.showStopIds = showStopIdsChk.checked;
    renderTransitContent();
  });

  // Transit tabs
  document.querySelectorAll('.transit-tabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.transitTab = btn.getAttribute('data-tab');
      syncTransitTabsUI();
      renderSelectedStopDock();
      renderTransitContent();
    });
  });

  // JSON panel controls
  jsonSourceSelect.addEventListener('change', () => {
    state.jsonSource = jsonSourceSelect.value;
    refreshJsonViewerSource();
  });

  copyEndpointBtn.addEventListener('click', async () => {
    const entry = state.apiPayloads[state.jsonSource];
    if (!entry || !entry.url) return;
    try {
      await navigator.clipboard.writeText(entry.url);
      setBtnLabel(copyEndpointBtn, t('copied'));
      setTimeout(() => { setBtnLabel(copyEndpointBtn, t('copyUrl')); }, 1200);
    } catch (_) {
      // ignore
    }
  });

  function updateRawSearchUI(info) {
    rawMatchInfo.textContent = info.total > 0 ? `${info.current}/${info.total}` : (rawSearchInput.value ? '0/0' : '');
  }

  rawSearchInput.addEventListener('input', () => updateRawSearchUI(jsonViewer.runSearch(rawSearchInput.value)));
  rawSearchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') updateRawSearchUI(jsonViewer.stepSearch(e.shiftKey ? -1 : 1));
  });
  rawPrevMatch.addEventListener('click', () => updateRawSearchUI(jsonViewer.stepSearch(-1)));
  rawNextMatch.addEventListener('click', () => updateRawSearchUI(jsonViewer.stepSearch(1)));

  copyJsonBtn.addEventListener('click', async () => {
    const raw = jsonViewer.getRawText();
    if (!raw) return;
    try {
      await navigator.clipboard.writeText(raw);
      setBtnLabel(copyJsonBtn, t('copied'));
      setTimeout(() => { setBtnLabel(copyJsonBtn, t('copyJson')); }, 1200);
    } catch (_) {
      // ignore
    }
  });

  // Resizable vertical splitters
  function setupVerticalSplitter(splitterEl, targetEl, minPx, maxRatio) {
    splitterEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
      splitterEl.classList.add('dragging');
      const startX = e.clientX;
      const startW = targetEl.getBoundingClientRect().width;
      const parentW = targetEl.parentElement.getBoundingClientRect().width;

      const onMove = (ev) => {
        const nextW = Math.min(parentW * maxRatio, Math.max(minPx, startW + (ev.clientX - startX)));
        targetEl.style.width = `${nextW}px`;
        jsonViewer.renderNow();
      };
      const onUp = () => {
        splitterEl.classList.remove('dragging');
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        mapViewer.invalidateSize();
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
  }

  setupVerticalSplitter($('splitterMain'), $('boardSection'), 460, 0.78);
  setupVerticalSplitter($('splitterDir'), $('directoryPane'), 210, 0.48);

  window.addEventListener('resize', () => {
    jsonViewer.renderNow();
    mapViewer.invalidateSize();
  });

  // Auto-refresh & countdown ticker
  state.autoTimer = setInterval(() => {
    if (state.autoRefresh && !document.hidden) refreshCurrentEtas();
  }, 30000);

  state.tickTimer = setInterval(() => {
    if (!document.hidden && (state.selectedRoute || state.selectedStopId)) {
      renderSelectedStopDock();
      renderTransitContent();
      if (state.sideMode === 'map') renderMapView();
    }
  }, 15000);

  applyLanguage();
  initDirectory(false);
}());

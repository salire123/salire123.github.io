(function (root) {
  'use strict';

  const BASE_URL = 'https://data.etabus.gov.hk/v1/transport/kmb';
  const DB_NAME = 'kmb_eta_cache_v1';
  const STORE_NAME = 'kv';
  const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

  function openDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB error'));
    });
  }

  async function idbGet(key) {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  async function idbSet(key, value) {
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const req = tx.objectStore(STORE_NAME).put(value, key);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      // Ignore cache write errors (e.g. private browsing restrictions)
    }
  }

  async function fetchJson(path) {
    const url = `${BASE_URL}${path}`;
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} (${url})`);
    }
    const payload = await res.json();
    return {
      url,
      payload,
      data: payload && payload.data !== undefined ? payload.data : null,
    };
  }

  function boundToDirection(bound) {
    return String(bound).toUpperCase() === 'I' ? 'inbound' : 'outbound';
  }

  async function loadDirectory(forceRefresh) {
    const now = Date.now();
    if (!forceRefresh) {
      const cached = await idbGet('directory_v1');
      if (cached && cached.savedAt && (now - cached.savedAt) < CACHE_TTL_MS && Array.isArray(cached.routes) && Array.isArray(cached.stops)) {
        return {
          routes: cached.routes,
          stops: cached.stops,
          savedAt: cached.savedAt,
          fromCache: true,
        };
      }
    }

    const [routeRes, stopRes] = await Promise.all([
      fetchJson('/route/'),
      fetchJson('/stop/'),
    ]);

    const routes = Array.isArray(routeRes.data) ? routeRes.data : [];
    const stops = Array.isArray(stopRes.data) ? stopRes.data : [];
    const savedAt = Date.now();

    await idbSet('directory_v1', {
      routes,
      stops,
      savedAt,
    });

    return {
      routes,
      stops,
      savedAt,
      fromCache: false,
    };
  }

  async function fetchRouteInfo(route, bound, serviceType) {
    const dir = boundToDirection(bound);
    return fetchJson(`/route/${encodeURIComponent(route)}/${dir}/${encodeURIComponent(serviceType)}`);
  }

  async function fetchRouteStops(route, bound, serviceType) {
    const dir = boundToDirection(bound);
    return fetchJson(`/route-stop/${encodeURIComponent(route)}/${dir}/${encodeURIComponent(serviceType)}`);
  }

  async function fetchRouteEta(route, serviceType) {
    return fetchJson(`/route-eta/${encodeURIComponent(route)}/${encodeURIComponent(serviceType)}`);
  }

  async function fetchStopEta(stopId) {
    return fetchJson(`/stop-eta/${encodeURIComponent(stopId)}`);
  }

  async function fetchStopInfo(stopId) {
    return fetchJson(`/stop/${encodeURIComponent(stopId)}`);
  }

  function haversineMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function computeEtaDiff(etaIso, nowMs) {
    if (!etaIso) {
      return { valid: false, diffMs: 0, diffMin: null, timeStr: '--:--:--' };
    }
    const targetMs = Date.parse(etaIso);
    if (Number.isNaN(targetMs)) {
      return { valid: false, diffMs: 0, diffMin: null, timeStr: String(etaIso) };
    }
    const d = new Date(targetMs);
    const pad = (n) => String(n).padStart(2, '0');
    const timeStr = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    const diffMs = targetMs - (typeof nowMs === 'number' ? nowMs : Date.now());
    const diffMin = Math.floor(diffMs / 60000);
    return {
      valid: true,
      diffMs,
      diffMin,
      timeStr,
    };
  }

  root.KmbApi = {
    BASE_URL,
    boundToDirection,
    loadDirectory,
    fetchRouteInfo,
    fetchRouteStops,
    fetchRouteEta,
    fetchStopEta,
    fetchStopInfo,
    haversineMeters,
    computeEtaDiff,
  };
}(typeof window !== 'undefined' ? window : globalThis));

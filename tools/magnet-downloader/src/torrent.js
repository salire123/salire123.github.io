/**
 * WebTorrent v2.8.5 client engine wrapper & torrent utilities.
 * Inspired by ferrolho/magnet-player (MIT License).
 *
 * Uses WebTorrent v2.8.5 native ESM bundle from jsDelivr CDN and same-origin
 * ./sw.min.js Service Worker for streaming playback via file.streamURL.
 * Falls back to Blob URLs when Service Worker is unavailable.
 */

export const WEBTORRENT_CDN_URL = 'https://cdn.jsdelivr.net/npm/webtorrent@2.8.5/dist/webtorrent.min.js';
export const SW_SCRIPT_PATH = './sw.min.js';

export const STORAGE_TRACKERS_KEY = 'magnet_dl_trackers_v1';
export const STORAGE_AUTO_SELECT_KEY = 'magnet_dl_auto_select_v1';
export const MAX_TEXT_PREVIEW_BYTES = 512 * 1024; // 512 KB
export const MAX_ZIP_BYTES = 512 * 1024 * 1024; // 512 MB

/**
 * Verified live public WebSocket (wss://) WebRTC trackers.
 */
export const DEFAULT_WSS_TRACKERS = [
  'wss://tracker.openwebtorrent.com',
  'wss://tracker.webtorrent.dev',
  'wss://webtorrent.opentrackr.com/announce',
  'wss://open.ftorrent.com',
];

/**
 * Verified legal Creative Commons WebTorrent samples (webtorrent.io).
 * All include CORS-enabled HTTPS web seeds so playback works even without WebRTC peers.
 */
export const DEMO_TORRENTS = [
  {
    id: 'sintel',
    icon: 'video',
    label: { 'zh-Hant': 'Sintel (129 MB)', en: 'Sintel (129 MB)' },
    title: 'Sintel (Blender Open Movie · CC-BY)',
    infoHash: '08ada5a7a6183aae1e09d831df6748d566095a10',
    magnetURI:
      'magnet:?xt=urn:btih:08ada5a7a6183aae1e09d831df6748d566095a10' +
      '&dn=Sintel' +
      '&tr=wss%3A%2F%2Ftracker.openwebtorrent.com' +
      '&tr=wss%3A%2F%2Ftracker.webtorrent.dev' +
      '&tr=wss%3A%2F%2Fwebtorrent.opentrackr.com%2Fannounce' +
      '&tr=wss%3A%2F%2Fopen.ftorrent.com' +
      '&ws=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2F' +
      '&xs=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2Fsintel.torrent',
  },
  {
    id: 'bbb',
    icon: 'video',
    label: { 'zh-Hant': 'Big Buck Bunny (276 MB)', en: 'Big Buck Bunny (276 MB)' },
    title: 'Big Buck Bunny (Blender Open Movie · CC-BY)',
    infoHash: 'dd8255ecdc7ca55fb0bbf81323d87062db1f6d1c',
    magnetURI:
      'magnet:?xt=urn:btih:dd8255ecdc7ca55fb0bbf81323d87062db1f6d1c' +
      '&dn=Big+Buck+Bunny' +
      '&tr=wss%3A%2F%2Ftracker.openwebtorrent.com' +
      '&tr=wss%3A%2F%2Ftracker.webtorrent.dev' +
      '&tr=wss%3A%2F%2Fwebtorrent.opentrackr.com%2Fannounce' +
      '&tr=wss%3A%2F%2Fopen.ftorrent.com' +
      '&ws=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2F' +
      '&xs=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2Fbig-buck-bunny.torrent',
  },
  {
    id: 'wired',
    icon: 'audio',
    label: { 'zh-Hant': 'Wired CD (CC Audio)', en: 'Wired CD (CC Audio)' },
    title: 'The Wired CD: Rip. Sample. Mash. Share. (CC)',
    infoHash: 'a88fda5954e89178c372716a6a78b8180ed4dad3',
    magnetURI:
      'magnet:?xt=urn:btih:a88fda5954e89178c372716a6a78b8180ed4dad3' +
      '&dn=The+Wired+CD' +
      '&tr=wss%3A%2F%2Ftracker.openwebtorrent.com' +
      '&tr=wss%3A%2F%2Ftracker.webtorrent.dev' +
      '&tr=wss%3A%2F%2Fwebtorrent.opentrackr.com%2Fannounce' +
      '&tr=wss%3A%2F%2Fopen.ftorrent.com' +
      '&ws=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2F' +
      '&xs=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2Fwired-cd.torrent',
  },
];

export function extractHost(urlOrAddr) {
  const s = String(urlOrAddr || '').trim();
  if (!s) return '';
  try {
    const u = new URL(s);
    return u.host || u.hostname || s;
  } catch (_) {
    return s.length > 36 ? `${s.slice(0, 33)}…` : s;
  }
}

export function isWebCryptoSupported() {
  return typeof window !== 'undefined' && Boolean(window.crypto && window.crypto.subtle);
}

export function isSecureOrigin() {
  if (typeof window === 'undefined') return true;
  return Boolean(
    window.isSecureContext ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1' ||
    location.hostname === '[::1]',
  );
}

export function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeFileName(name) {
  const cleaned = String(name || 'download')
    .replace(/[/\\:*?"<>|\u0000-\u001f]/g, '_')
    .trim();
  return cleaned || 'download';
}

export function safeZipPath(relPath) {
  return String(relPath || 'file')
    .replace(/\\/g, '/')
    .split('/')
    .filter((seg) => seg && seg !== '.' && seg !== '..')
    .map((seg) => sanitizeFileName(seg))
    .join('/') || 'file';
}

export function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  const val = n / Math.pow(1024, idx);
  return `${val >= 100 || idx === 0 ? val.toFixed(0) : val >= 10 ? val.toFixed(1) : val.toFixed(2)} ${units[idx]}`;
}

export function formatSpeed(bytesPerSec) {
  return `${formatBytes(bytesPerSec)}/s`;
}

export function formatEta(ms, t) {
  if (!Number.isFinite(ms) || ms <= 0) return t ? t('etaUnknown') : '—';
  if (ms === Infinity) return t ? t('etaUnknown') : '∞';
  const sec = Math.floor(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const remSec = sec % 60;
  if (min < 60) return `${min}m ${String(remSec).padStart(2, '0')}s`;
  const hr = Math.floor(min / 60);
  const remMin = min % 60;
  if (hr < 48) return `${hr}h ${String(remMin).padStart(2, '0')}m`;
  const days = Math.floor(hr / 24);
  return `${days}d ${hr % 24}h`;
}

export function getExtension(filename) {
  const name = String(filename || '').toLowerCase();
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot) : '';
}

export function classifyFile(filename, mimeType) {
  const ext = getExtension(filename);
  const mime = String(mimeType || '').toLowerCase();

  // Security: never preview HTML/XHTML/SVG inline from untrusted torrents
  if (ext === '.svg' || mime === 'image/svg+xml') {
    return { kind: 'svg-blocked', badge: 'SVG', previewable: false };
  }
  if (ext === '.html' || ext === '.htm' || ext === '.xhtml' || mime === 'text/html' || mime === 'application/xhtml+xml') {
    return { kind: 'other', badge: ext.slice(1).toUpperCase() || 'HTML', previewable: false };
  }

  const videoExts = new Set(['.mp4', '.m4v', '.webm', '.ogv', '.mov', '.mkv', '.avi']);
  const audioExts = new Set(['.mp3', '.wav', '.ogg', '.oga', '.m4a', '.aac', '.flac', '.opus']);
  const imageExts = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.avif', '.ico']);
  const textExts = new Set(['.txt', '.md', '.srt', '.vtt', '.json', '.log', '.csv', '.ini', '.conf', '.yaml', '.yml', '.nfo', '.cue']);

  if (videoExts.has(ext) || mime.startsWith('video/')) {
    return { kind: 'video', badge: ext.slice(1).toUpperCase() || 'VIDEO', previewable: true };
  }
  if (audioExts.has(ext) || mime.startsWith('audio/')) {
    return { kind: 'audio', badge: ext.slice(1).toUpperCase() || 'AUDIO', previewable: true };
  }
  if (imageExts.has(ext) || (mime.startsWith('image/') && !mime.includes('svg'))) {
    return { kind: 'image', badge: ext.slice(1).toUpperCase() || 'IMG', previewable: true };
  }
  if (textExts.has(ext) || mime === 'text/plain' || mime === 'application/json' || mime === 'text/vtt') {
    return { kind: 'text', badge: ext.slice(1).toUpperCase() || 'TXT', previewable: true };
  }

  return { kind: 'other', badge: ext ? ext.slice(1, 6).toUpperCase() : 'FILE', previewable: false };
}

export function normalizeTrackerList(linesOrText) {
  const raw = Array.isArray(linesOrText) ? linesOrText : String(linesOrText || '').split(/\r?\n/);
  const seen = new Set();
  const valid = [];
  let ignored = 0;

  for (const item of raw) {
    const line = String(item || '').trim();
    if (!line) continue;
    try {
      const u = new URL(line);
      if (u.protocol === 'wss:' || u.protocol === 'ws:') {
        const normalized = u.pathname === '/' && !line.endsWith('/') ? u.href.replace(/\/$/, '') : u.href;
        const key = normalized.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          valid.push(normalized);
        }
      } else {
        ignored += 1;
      }
    } catch (_) {
      ignored += 1;
    }
  }
  return { valid, ignored };
}

export function loadSavedTrackers() {
  try {
    const raw = localStorage.getItem(STORAGE_TRACKERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const { valid } = normalizeTrackerList(parsed);
      if (valid.length > 0) return valid;
    }
  } catch (_) {
    // ignore
  }
  return [...DEFAULT_WSS_TRACKERS];
}

export function saveTrackers(list) {
  try {
    localStorage.setItem(STORAGE_TRACKERS_KEY, JSON.stringify(list));
  } catch (_) {
    // ignore
  }
}

export function loadAutoSelect() {
  try {
    const raw = localStorage.getItem(STORAGE_AUTO_SELECT_KEY);
    if (raw === '0') return false;
  } catch (_) {
    // ignore
  }
  return true;
}

export function saveAutoSelect(val) {
  try {
    localStorage.setItem(STORAGE_AUTO_SELECT_KEY, val ? '1' : '0');
  } catch (_) {
    // ignore
  }
}

export function extractHashFromMagnet(magnetUri) {
  try {
    const qIdx = magnetUri.indexOf('?');
    if (qIdx < 0) return '';
    const params = new URLSearchParams(magnetUri.slice(qIdx + 1));
    const xts = params.getAll('xt');
    for (const xt of xts) {
      const m1 = /^urn:btih:([a-fA-F0-9]{40}|[a-zA-Z2-7]{32})$/i.exec(xt.trim());
      if (m1) return m1[1].toLowerCase();
      const m2 = /^urn:btmh:1220([a-fA-F0-9]{64})$/i.exec(xt.trim());
      if (m2) return m2[1].toLowerCase();
    }
  } catch (_) {
    // ignore
  }
  return '';
}

export function buildMagnetFromHash(hash, trackers) {
  const clean = String(hash || '').trim().toLowerCase();
  const list = Array.isArray(trackers) && trackers.length > 0 ? trackers : DEFAULT_WSS_TRACKERS;
  const xt = clean.length === 64 ? `urn:btmh:1220${clean}` : `urn:btih:${clean}`;
  const trParams = list.map((tr) => `&tr=${encodeURIComponent(tr)}`).join('');
  return `magnet:?xt=${xt}${trParams}`;
}

export function parseTorrentInput(raw, trackers) {
  const input = String(raw || '').trim();
  if (!input) return { ok: false, errorKey: 'errEmptyInput' };

  const lower = input.toLowerCase();
  // Explicitly reject unsafe schemes
  if (/^(javascript|data|blob|file|vbscript|ftp):/i.test(lower)) {
    return { ok: false, errorKey: 'errUnsafeUrl' };
  }

  // Magnet URI
  if (lower.startsWith('magnet:?')) {
    const hash = extractHashFromMagnet(input);
    if (!hash) {
      return { ok: false, errorKey: 'errInvalidInput' };
    }
    return { ok: true, kind: 'magnet', source: input, infoHash: hash, warnings: [] };
  }

  // Raw Info Hash (SHA-1 40 hex, Base32 32 chars, or SHA-256 64 hex)
  if (/^[a-fA-F0-9]{40}$/.test(input) || /^[a-zA-Z2-7]{32}$/.test(input) || /^[a-fA-F0-9]{64}$/.test(input)) {
    const magnet = buildMagnetFromHash(input, trackers);
    return {
      ok: true,
      kind: 'hash',
      source: magnet,
      infoHash: input.toLowerCase(),
      warnings: [],
    };
  }

  // HTTP / HTTPS .torrent URL
  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    try {
      const parsed = new URL(input);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { ok: false, errorKey: 'errUnsafeUrl' };
      }
      const warnings = [];
      if (typeof window !== 'undefined' && window.location.protocol === 'https:' && parsed.protocol === 'http:') {
        warnings.push('mixed-content');
      }
      return { ok: true, kind: 'url', source: parsed.href, infoHash: '', warnings };
    } catch (_) {
      return { ok: false, errorKey: 'errInvalidInput' };
    }
  }

  return { ok: false, errorKey: 'errInvalidInput' };
}

export class TorrentEngine {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.WebTorrent = null;
    this.client = null;
    this.swRegistration = null;
    this.swReady = false;
    this.webrtcSupported = false;
    this.cryptoSupported = isWebCryptoSupported();
    this.secureOrigin = isSecureOrigin();
    this.entries = []; // Array of entry wrappers
    this.trackers = loadSavedTrackers();
    this.autoSelect = loadAutoSelect();
    this.ready = false;
    this.error = null;
    this._seq = 0;
    this._activeBlobUrls = new Set();
  }

  emitChange(reason, entry, meta) {
    if (typeof this.callbacks.onChange === 'function') {
      this.callbacks.onChange(reason, entry, meta);
    }
  }

  emitNotice(level, message) {
    if (typeof this.callbacks.onNotice === 'function') {
      this.callbacks.onNotice(level, message);
    }
  }

  async init() {
    try {
      const mod = await import(WEBTORRENT_CDN_URL);
      this.WebTorrent = mod.default || mod.WebTorrent || mod;
      if (typeof this.WebTorrent !== 'function') {
        throw new Error('Unexpected WebTorrent module export');
      }

      this.webrtcSupported = Boolean(this.WebTorrent.WEBRTC_SUPPORT);
      this.client = new this.WebTorrent({
        tracker: {
          announce: this.trackers,
        },
      });

      this.client.on('error', (err) => {
        this.emitNotice('error', err && err.message ? err.message : String(err));
      });

      // Attempt to register same-origin Service Worker for zero-RAM streaming playback
      await this._initServiceWorker();

      this.ready = true;
      this.error = null;
      this.emitChange('engine-ready');
      return true;
    } catch (err) {
      this.ready = false;
      this.error = err;
      this.emitChange('engine-error');
      return false;
    }
  }

  async _initServiceWorker() {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const isSecure = window.isSecureContext || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!isSecure || location.protocol === 'file:') return;

    try {
      const reg = await navigator.serviceWorker.register(SW_SCRIPT_PATH, { scope: './' });
      const activeReg = await this._waitForSwActivated(reg, 6000);
      if (activeReg && this.client && typeof this.client.createServer === 'function') {
        this.client.createServer({ controller: activeReg });
        this.swRegistration = activeReg;
        this.swReady = true;
      }
    } catch (_) {
      // Non-fatal: preview falls back to blob() URLs
      this.swReady = false;
    }
  }

  _waitForSwActivated(reg, timeoutMs) {
    if (reg.active && reg.active.state === 'activated') return Promise.resolve(reg);
    const worker = reg.installing || reg.waiting;
    if (!worker) return Promise.resolve(reg.active ? reg : null);

    return new Promise((resolve) => {
      let settled = false;
      const done = (result) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(result);
      };
      const timer = setTimeout(() => done(reg.active ? reg : null), timeoutMs);
      worker.addEventListener('statechange', () => {
        if (worker.state === 'activated') done(reg);
        else if (worker.state === 'redundant') done(null);
      });
    });
  }

  setTrackers(list) {
    const { valid, ignored } = normalizeTrackerList(list);
    this.trackers = valid.length > 0 ? valid : [...DEFAULT_WSS_TRACKERS];
    saveTrackers(this.trackers);
    return { trackers: this.trackers, ignored };
  }

  resetTrackers() {
    this.trackers = [...DEFAULT_WSS_TRACKERS];
    saveTrackers(this.trackers);
    return this.trackers;
  }

  setAutoSelect(val) {
    this.autoSelect = Boolean(val);
    saveAutoSelect(this.autoSelect);
  }

  findDuplicate(infoHash) {
    if (!infoHash) return null;
    const h = infoHash.toLowerCase();
    return this.entries.find((e) => e.infoHash && e.infoHash.toLowerCase() === h) || null;
  }

  /**
   * Add a magnet URI, info hash, .torrent URL, or local File object.
   */
  add(source, meta = {}) {
    if (!this.ready || !this.client) {
      throw new Error('ENGINE_NOT_READY');
    }

    if (meta.infoHash && this.findDuplicate(meta.infoHash)) {
      const dupErr = new Error('DUPLICATE_TORRENT');
      dupErr.code = 'DUPLICATE_TORRENT';
      throw dupErr;
    }

    const entryId = `tor_${++this._seq}`;
    const inputKind = meta.inputKind || (typeof source === 'object' ? 'file' : String(source).toLowerCase().startsWith('magnet:') ? 'magnet' : 'url');
    const sourceHost = inputKind === 'url' && typeof source === 'string' ? extractHost(source) : '';
    const entry = {
      id: entryId,
      name: meta.displayName || (typeof source === 'object' && source.name ? source.name : '') || (meta.infoHash ? meta.infoHash.slice(0, 12) + '…' : 'Connecting…'),
      sourceLabel: typeof source === 'string' ? source : (source.name || 'local.torrent'),
      inputKind,
      sourceHost,
      infoHash: meta.infoHash || '',
      magnetURI: typeof source === 'string' && source.toLowerCase().startsWith('magnet:') ? source : '',
      torrent: null,
      status: 'connecting',
      paused: false,
      errorMsg: '',
      customTrackers: [...this.trackers],
      trackerStatus: new Map(), // url -> 'active' | 'warning'
      peerMeta: new Map(), // peerKey -> { remoteAddress, remotePort, protocol, candidateType, localAddress, localPort, localCandidateType, updatedAt }
      lastStatsProbeAt: 0,
      deselected: new Set(),
      addedAt: Date.now(),
      noPeersWarned: false,
    };

    for (const tr of entry.customTrackers) {
      entry.trackerStatus.set(tr, 'active');
    }

    this.entries.unshift(entry);
    this.emitChange('add', entry);

    const opts = { announce: this.trackers };
    let torrent;
    try {
      torrent = this.client.add(source, opts);
    } catch (err) {
      entry.status = 'error';
      entry.errorMsg = err && err.message ? err.message : String(err);
      this.emitChange('error', entry);
      return entry;
    }

    entry.torrent = torrent;

    torrent.on('infoHash', () => {
      const existing = this.entries.find((e) => e.id !== entry.id && e.infoHash && e.infoHash.toLowerCase() === torrent.infoHash.toLowerCase());
      if (existing) {
        this.remove(entry.id, true);
        this.emitChange('duplicate', existing, { removedId: entry.id, duplicateOf: existing.id });
        this.emitNotice('warn', 'DUPLICATE_TORRENT');
        return;
      }
      entry.infoHash = torrent.infoHash;
      if (torrent.magnetURI) entry.magnetURI = torrent.magnetURI;
      if (!entry.name || entry.name === 'Connecting…') {
        entry.name = torrent.name || torrent.infoHash.slice(0, 16);
      }
      if (entry.status === 'connecting') entry.status = 'metadata';
      this.emitChange('infoHash', entry);
    });

    torrent.on('metadata', () => {
      entry.name = torrent.name || entry.infoHash || entry.name;
      entry.infoHash = torrent.infoHash || entry.infoHash;
      entry.magnetURI = torrent.magnetURI || entry.magnetURI;
      if (Array.isArray(torrent.announce)) {
        torrent.announce.forEach((url) => {
          if (!entry.trackerStatus.has(url)) entry.trackerStatus.set(url, 'active');
        });
      }
      if (!this.autoSelect) {
        torrent.files.forEach((f, idx) => {
          f.deselect();
          entry.deselected.add(idx);
        });
      }
      if (!entry.paused) entry.status = torrent.done ? 'done' : 'downloading';
      this.emitChange('metadata', entry);
    });

    torrent.on('ready', () => {
      entry.name = torrent.name || entry.name;
      if (!entry.paused) entry.status = torrent.done ? 'done' : 'downloading';
      this.emitChange('ready', entry);
    });

    torrent.on('done', () => {
      if (!entry.paused) {
        entry.status = torrent.numPeers > 0 ? 'seeding' : 'done';
      }
      this.emitChange('done', entry);
    });

    torrent.on('warning', (warn) => {
      const msg = warn && warn.message ? warn.message : String(warn);
      for (const tr of entry.trackerStatus.keys()) {
        if (msg.includes(tr)) entry.trackerStatus.set(tr, 'warning');
      }
    });

    torrent.on('error', (err) => {
      entry.status = 'error';
      entry.errorMsg = err && err.message ? err.message : String(err);
      entry.torrent = null;
      this.emitChange('error', entry);
    });

    return entry;
  }

  getEntry(entryId) {
    return this.entries.find((e) => e.id === entryId) || null;
  }

  getEntryStats(entry) {
    const tor = entry.torrent;
    if (!tor) {
      return {
        status: entry.status,
        progress: entry.status === 'done' ? 1 : 0,
        downloaded: 0,
        total: 0,
        uploaded: 0,
        downloadSpeed: 0,
        uploadSpeed: 0,
        numPeers: 0,
        timeRemaining: Infinity,
        ratio: 0,
        hasMetadata: false,
      };
    }

    const hasMetadata = Boolean(tor.files && tor.files.length > 0 && tor.length >= 0 && tor.ready);
    let status = entry.status;
    if (entry.status !== 'error') {
      if (entry.paused) {
        status = 'paused';
      } else if (!hasMetadata) {
        status = tor.infoHash ? 'metadata' : 'connecting';
      } else if (tor.done) {
        status = tor.numPeers > 0 ? 'seeding' : 'done';
      } else {
        status = 'downloading';
      }
    }

    return {
      status,
      progress: Number.isFinite(tor.progress) ? tor.progress : 0,
      downloaded: Number(tor.downloaded) || 0,
      total: Number(tor.length) || 0,
      uploaded: Number(tor.uploaded) || 0,
      downloadSpeed: entry.paused ? 0 : (Number(tor.downloadSpeed) || 0),
      uploadSpeed: entry.paused ? 0 : (Number(tor.uploadSpeed) || 0),
      numPeers: entry.paused ? 0 : (Number(tor.numPeers) || 0),
      timeRemaining: tor.done ? 0 : (Number(tor.timeRemaining) || Infinity),
      ratio: Number.isFinite(tor.ratio) ? tor.ratio : 0,
      hasMetadata,
    };
  }

  getGlobalStats() {
    let dlSpeed = 0;
    let ulSpeed = 0;
    let peers = 0;
    let totalDownloaded = 0;
    let activeCount = 0;

    for (const entry of this.entries) {
      const s = this.getEntryStats(entry);
      dlSpeed += s.downloadSpeed;
      ulSpeed += s.uploadSpeed;
      peers += s.numPeers;
      totalDownloaded += s.downloaded;
      if (s.status === 'connecting' || s.status === 'metadata' || s.status === 'downloading' || s.status === 'seeding') {
        activeCount += 1;
      }
    }

    return {
      count: this.entries.length,
      activeCount,
      dlSpeed,
      ulSpeed,
      peers,
      totalDownloaded,
    };
  }

  togglePause(entryId) {
    const entry = this.getEntry(entryId);
    if (!entry || !entry.torrent || entry.status === 'error') return null;

    if (entry.paused) {
      entry.paused = false;
      if (typeof entry.torrent.resume === 'function') {
        entry.torrent.resume();
      }
      entry.torrent.files.forEach((f, idx) => {
        if (!entry.deselected.has(idx) && typeof f.select === 'function') {
          f.select();
        }
      });
      entry.status = entry.torrent.done ? 'done' : 'downloading';
    } else {
      entry.paused = true;
      if (typeof entry.torrent.pause === 'function') {
        entry.torrent.pause();
      }
      entry.status = 'paused';
    }

    this.emitChange('pause-toggle', entry);
    return entry;
  }

  setFileSelected(entryId, fileIndex, selected) {
    const entry = this.getEntry(entryId);
    if (!entry || !entry.torrent || !entry.torrent.files[fileIndex]) return;
    const file = entry.torrent.files[fileIndex];
    if (selected) {
      entry.deselected.delete(fileIndex);
      if (!entry.paused && typeof file.select === 'function') file.select();
    } else {
      entry.deselected.add(fileIndex);
      if (typeof file.deselect === 'function') file.deselect();
    }
    this.emitChange('file-select', entry);
  }

  setAllFilesSelected(entryId, selected) {
    const entry = this.getEntry(entryId);
    if (!entry || !entry.torrent) return;
    entry.torrent.files.forEach((file, idx) => {
      if (selected) {
        entry.deselected.delete(idx);
        if (!entry.paused && typeof file.select === 'function') file.select();
      } else {
        entry.deselected.add(idx);
        if (typeof file.deselect === 'function') file.deselect();
      }
    });
    this.emitChange('file-select', entry);
  }

  addTrackerToEntry(entryId, rawUrl) {
    const entry = this.getEntry(entryId);
    if (!entry) return { ok: false };
    const { valid } = normalizeTrackerList([rawUrl]);
    if (valid.length === 0) return { ok: false };
    const url = valid[0];
    entry.trackerStatus.set(url, 'active');
    if (!entry.customTrackers.includes(url)) entry.customTrackers.push(url);
    if (entry.torrent && Array.isArray(entry.torrent.announce) && !entry.torrent.announce.includes(url)) {
      entry.torrent.announce.push(url);
    }
    if (entry.torrent && entry.torrent.discovery && entry.torrent.discovery.tracker) {
      try {
        if (typeof entry.torrent.discovery.tracker.update === 'function') {
          entry.torrent.discovery.tracker.update();
        }
      } catch (_) {
        // ignore tracker update quirks
      }
    }
    this.emitChange('tracker-added', entry);
    return { ok: true, url };
  }

  getPeersSnapshot(entry) {
    const tor = entry && entry.torrent;
    if (!tor || !Array.isArray(tor.wires)) return [];
    return tor.wires.map((wire, idx) => {
      const rawType = String(wire.type || '').toLowerCase();
      const rawAddr = String(wire.remoteAddress || '').trim();
      const isWebSeed = rawType.includes('webseed') || rawType.includes('http') || /^https?:\/\//i.test(rawAddr);
      const id = String(wire.peerId || rawAddr || `peer-${idx + 1}`);
      const meta = entry.peerMeta ? entry.peerMeta.get(id) : null;
      const address = (meta && meta.remoteAddress) || rawAddr || '';
      const isPrivateMdns = /\.local$/i.test(address);
      return {
        id,
        shortId: id.slice(0, 10),
        address: address || (isWebSeed ? 'HTTP Web Seed' : 'WebRTC'),
        port: (meta && meta.remotePort) || wire.remotePort || null,
        protocol: (meta && meta.protocol) || (isWebSeed ? 'HTTPS' : 'WebRTC'),
        candidateType: (meta && meta.candidateType) || '',
        isPrivateMdns,
        isWebSeed,
        type: isWebSeed ? 'Web Seed' : (wire.type || 'WebRTC'),
        dlSpeed: typeof wire.downloadSpeed === 'function' ? wire.downloadSpeed() : 0,
        ulSpeed: typeof wire.uploadSpeed === 'function' ? wire.uploadSpeed() : 0,
        downloaded: Number(wire.downloaded) || 0,
        uploaded: Number(wire.uploaded) || 0,
      };
    });
  }

  /**
   * Safely probe RTCPeerConnection.getStats() on WebRTC peers (non-blocking, throttled)
   * to discover remote/local ICE candidate IP addresses, ports, and candidate types.
   */
  async refreshPeerAddresses(entry) {
    const tor = entry && entry.torrent;
    if (!tor || !entry.peerMeta) return;
    const now = Date.now();
    if (now - (entry.lastStatsProbeAt || 0) < 2500) return;
    entry.lastStatsProbeAt = now;

    const peerMap = tor._peers;
    if (!peerMap || typeof peerMap !== 'object') return;

    const entries = peerMap instanceof Map ? Array.from(peerMap.entries()) : Object.entries(peerMap);
    for (const [peerKey, peerObj] of entries) {
      if (!peerObj) continue;
      const conn = peerObj.conn;
      const pc = conn && conn._pc;
      const wire = peerObj.wire;
      const metaKey = String((wire && wire.peerId) || peerKey || '');
      if (!metaKey) continue;

      if (conn && (conn.remoteAddress || conn.remotePort)) {
        const prev = entry.peerMeta.get(metaKey) || {};
        entry.peerMeta.set(metaKey, {
          ...prev,
          remoteAddress: prev.remoteAddress || conn.remoteAddress || '',
          remotePort: prev.remotePort || conn.remotePort || null,
          updatedAt: now,
        });
      }

      if (pc && typeof pc.getStats === 'function' && pc.connectionState !== 'closed') {
        try {
          const report = await pc.getStats();
          let activePair = null;
          const remotes = new Map();
          const locals = new Map();
          report.forEach((stat) => {
            if (stat.type === 'candidate-pair' && (stat.selected || (stat.nominated && stat.state === 'succeeded') || (!activePair && stat.state === 'succeeded'))) {
              activePair = stat;
            } else if (stat.type === 'remote-candidate') {
              remotes.set(stat.id, stat);
            } else if (stat.type === 'local-candidate') {
              locals.set(stat.id, stat);
            }
          });
          if (activePair) {
            const rc = remotes.get(activePair.remoteCandidateId);
            const lc = locals.get(activePair.localCandidateId);
            entry.peerMeta.set(metaKey, {
              remoteAddress: rc ? (rc.address || rc.ip || '') : '',
              remotePort: rc ? (rc.port || null) : null,
              protocol: rc && rc.protocol ? String(rc.protocol).toUpperCase() : 'UDP',
              candidateType: rc && rc.candidateType ? String(rc.candidateType) : '',
              localAddress: lc ? (lc.address || lc.ip || '') : '',
              localPort: lc ? (lc.port || null) : null,
              localCandidateType: lc && lc.candidateType ? String(lc.candidateType) : '',
              rttMs: Number.isFinite(activePair.currentRoundTripTime) ? Math.round(activePair.currentRoundTripTime * 1000) : null,
              updatedAt: now,
            });
          }
        } catch (_) {
          // ignore stats errors on closing/unsupported connections
        }
      }
    }
  }

  /**
   * Build a complete Source & IP Topology snapshot explaining WHERE and HOW bytes/links arrive.
   */
  getSourceGraph(entry) {
    const tor = entry && entry.torrent;
    const trackersSet = new Set(entry && entry.customTrackers ? entry.customTrackers : []);
    if (tor && Array.isArray(tor.announce)) {
      tor.announce.forEach((u) => trackersSet.add(u));
    }
    const trackers = Array.from(trackersSet).map((url) => ({
      url,
      host: extractHost(url),
      status: entry && entry.trackerStatus ? (entry.trackerStatus.get(url) || 'active') : 'active',
    }));

    const peers = this.getPeersSnapshot(entry);
    const totalWireBytes = peers.reduce((sum, p) => sum + p.downloaded, 0);
    const webSeedList = new Set();
    if (tor && Array.isArray(tor.urlList)) {
      tor.urlList.forEach((u) => webSeedList.add(u));
    }

    let webrtcBytes = 0;
    let webSeedBytes = 0;
    let webrtcSpeed = 0;
    let webSeedSpeed = 0;
    let webrtcCount = 0;
    let webSeedCount = 0;

    const enrichedPeers = peers.map((p) => {
      const sharePct = totalWireBytes > 0 ? (p.downloaded / totalWireBytes) * 100 : 0;
      if (p.isWebSeed) {
        webSeedBytes += p.downloaded;
        webSeedSpeed += p.dlSpeed;
        webSeedCount += 1;
      } else {
        webrtcBytes += p.downloaded;
        webrtcSpeed += p.dlSpeed;
        webrtcCount += 1;
      }
      const meta = entry && entry.peerMeta ? entry.peerMeta.get(p.id) : null;
      let host = p.isWebSeed ? extractHost(p.address) : p.address;
      let fullAddr = p.address;
      if (p.isWebSeed && (!p.address || p.address === 'HTTP Web Seed')) {
        const wsUrl = (tor && Array.isArray(tor.urlList) && tor.urlList[0]) || '';
        if (wsUrl) {
          host = extractHost(wsUrl);
          fullAddr = wsUrl;
        }
      }
      return {
        ...p,
        address: fullAddr,
        host,
        rttMs: meta && Number.isFinite(meta.rttMs) ? meta.rttMs : null,
        sharePct,
      };
    });

    // Declared web seeds that don't currently have a matching active wire
    const declaredWebSeeds = Array.from(webSeedList).map((url) => ({
      url,
      host: extractHost(url),
    }));

    let localInfo = {
      address: '',
      port: null,
      candidateType: '',
      streamMode: this.swReady ? 'SW Stream' : 'Blob Mode',
    };
    if (entry && entry.peerMeta) {
      for (const meta of entry.peerMeta.values()) {
        if (meta && meta.localAddress) {
          localInfo.address = meta.localAddress;
          localInfo.port = meta.localPort || null;
          localInfo.candidateType = meta.localCandidateType || '';
          break;
        }
      }
    }

    return {
      inputKind: (entry && entry.inputKind) || 'magnet',
      sourceLabel: (entry && entry.sourceLabel) || '',
      sourceHost: (entry && entry.sourceHost) || '',
      infoHash: (entry && entry.infoHash) || '',
      trackers,
      declaredWebSeeds,
      peers: enrichedPeers,
      totals: {
        downloaded: totalWireBytes || (tor ? Number(tor.downloaded) || 0 : 0),
        webrtcBytes,
        webSeedBytes,
        webrtcSpeed,
        webSeedSpeed,
        webrtcCount,
        webSeedCount,
      },
      localInfo,
    };
  }

  trackBlobUrl(url) {
    if (url && url.startsWith('blob:')) this._activeBlobUrls.add(url);
    return url;
  }

  revokeBlobUrl(url) {
    if (url && url.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(url);
      } catch (_) {
        // ignore
      }
      this._activeBlobUrls.delete(url);
    }
  }

  revokeAllBlobUrls() {
    for (const url of this._activeBlobUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch (_) {
        // ignore
      }
    }
    this._activeBlobUrls.clear();
  }

  async preparePreview(entry, fileIndex) {
    const file = entry && entry.torrent && entry.torrent.files[fileIndex];
    if (!file) throw new Error('FILE_NOT_FOUND');

    const info = classifyFile(file.name, file.type);
    if (!info.previewable) {
      return { kind: info.kind, name: file.name, size: file.length, url: null, text: null, truncated: false, isBlob: false };
    }

    // Prioritize this file when user previews it
    if (entry.deselected.has(fileIndex)) {
      this.setFileSelected(entry.id, fileIndex, true);
    } else if (!entry.paused && typeof file.select === 'function') {
      file.select(1);
    }

    if (info.kind === 'text') {
      const { text, truncated } = await this._readTextPreview(file);
      return { kind: 'text', name: file.name, size: file.length, url: null, text, truncated, isBlob: false };
    }

    // For video/audio/image: prefer Service Worker streaming URL if ready
    if (this.swReady && file.streamURL && (info.kind === 'video' || info.kind === 'audio' || !file.done)) {
      return {
        kind: info.kind,
        name: file.name,
        size: file.length,
        url: file.streamURL,
        isBlob: false,
        streamed: true,
      };
    }

    // Fallback: buffer via file.blob() (WebTorrent v2 API)
    const blob = await file.blob();
    const blobUrl = this.trackBlobUrl(URL.createObjectURL(blob));
    return {
      kind: info.kind,
      name: file.name,
      size: file.length,
      url: blobUrl,
      isBlob: true,
      streamed: false,
    };
  }

  async _readTextPreview(file) {
    const limit = MAX_TEXT_PREVIEW_BYTES;
    const decoder = new TextDecoder('utf-8', { fatal: false });
    if (file.length <= limit && typeof file.arrayBuffer === 'function') {
      const buf = await file.arrayBuffer();
      return { text: decoder.decode(buf), truncated: false };
    }
    if (typeof file.stream === 'function') {
      const reader = file.stream().getReader();
      const chunks = [];
      let total = 0;
      try {
        while (total < limit) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value) continue;
          const remaining = limit - total;
          if (value.byteLength > remaining) {
            chunks.push(value.subarray(0, remaining));
            total += remaining;
            break;
          }
          chunks.push(value);
          total += value.byteLength;
        }
      } finally {
        try {
          await reader.cancel();
        } catch (_) {
          // ignore
        }
      }
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.byteLength;
      }
      return { text: decoder.decode(merged), truncated: file.length > limit };
    }
    const buf = await file.arrayBuffer();
    const view = new Uint8Array(buf, 0, Math.min(buf.byteLength, limit));
    return { text: decoder.decode(view), truncated: buf.byteLength > limit };
  }

  async downloadFile(entry, fileIndex) {
    const file = entry && entry.torrent && entry.torrent.files[fileIndex];
    if (!file) throw new Error('FILE_NOT_FOUND');

    const blob = await file.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = sanitizeFileName(file.name);
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch (_) {
        // ignore
      }
    }, 10000);
  }

  async downloadAllAsZip(entry, onProgress) {
    if (typeof window === 'undefined' || typeof window.JSZip !== 'function') {
      const err = new Error('ZIP_UNAVAILABLE');
      err.code = 'ZIP_UNAVAILABLE';
      throw err;
    }
    if (!entry || !entry.torrent) {
      const err = new Error('ZIP_NO_FILES');
      err.code = 'ZIP_NO_FILES';
      throw err;
    }

    const files = entry.torrent.files
      .map((file, idx) => ({ file, idx }))
      .filter(({ file, idx }) => !entry.deselected.has(idx) && file.done);

    if (files.length === 0) {
      const err = new Error('ZIP_NO_FILES');
      err.code = 'ZIP_NO_FILES';
      throw err;
    }

    const totalSize = files.reduce((sum, item) => sum + (item.file.length || 0), 0);
    if (totalSize > MAX_ZIP_BYTES) {
      const err = new Error('ZIP_TOO_LARGE');
      err.code = 'ZIP_TOO_LARGE';
      err.limit = MAX_ZIP_BYTES;
      throw err;
    }

    const zip = new window.JSZip();
    for (let i = 0; i < files.length; i += 1) {
      const { file } = files[i];
      if (onProgress) onProgress({ percent: Math.round((i / files.length) * 35), file: file.name });
      const blob = await file.blob();
      zip.file(safeZipPath(file.path || file.name), blob);
    }

    const zipBlob = await zip.generateAsync(
      { type: 'blob', compression: 'STORE' },
      (meta) => {
        if (onProgress) {
          onProgress({
            percent: 35 + Math.round((meta.percent || 0) * 0.65),
            file: meta.currentFile || entry.name,
          });
        }
      },
    );

    const zipName = `${sanitizeFileName(entry.name || 'torrent-files')}.zip`;
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = zipName;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch (_) {
        // ignore
      }
    }, 10000);
    return zipName;
  }

  remove(entryId, silent = false) {
    const idx = this.entries.findIndex((e) => e.id === entryId);
    if (idx < 0) return null;
    const [entry] = this.entries.splice(idx, 1);
    if (entry.torrent) {
      try {
        entry.torrent.destroy({ destroyStore: true });
      } catch (_) {
        // ignore destroy errors
      }
      entry.torrent = null;
    }
    if (!silent) this.emitChange('remove', entry);
    return entry;
  }

  clearDone() {
    const removed = [];
    for (let i = this.entries.length - 1; i >= 0; i -= 1) {
      const s = this.getEntryStats(this.entries[i]);
      if (s.status === 'done' || s.status === 'seeding' || s.status === 'error') {
        removed.push(this.remove(this.entries[i].id, true));
      }
    }
    this.emitChange('clear-done');
    return removed;
  }

  destroy() {
    this.revokeAllBlobUrls();
    for (const entry of this.entries) {
      if (entry.torrent) {
        try {
          entry.torrent.destroy({ destroyStore: true });
        } catch (_) {
          // ignore
        }
      }
    }
    this.entries = [];
    if (this.client) {
      try {
        this.client.destroy();
      } catch (_) {
        // ignore
      }
      this.client = null;
    }
  }
}

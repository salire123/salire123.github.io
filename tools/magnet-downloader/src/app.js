import {
  TorrentEngine,
  DEFAULT_WSS_TRACKERS,
  DEMO_TORRENTS,
  parseTorrentInput,
  formatBytes,
  formatSpeed,
  formatEta,
  classifyFile,
  isWebCryptoSupported,
  MAX_TEXT_PREVIEW_BYTES,
  MAX_ZIP_BYTES,
} from './torrent.js?v=20261231i';
import {
  renderSourceGraph,
  renderSourceBreakdownBar,
} from './graphView.js?v=20261231i';
import { AmbientTopologyCanvas } from './bgCanvas.js?v=20261231i';

const SVG_NS = 'http://www.w3.org/2000/svg';
const ICON_PATHS = {
  magnet: [['path', { d: 'M9 4h5v11a2 2 0 0 0 4 0V4h5v11a7 7 0 0 1-14 0V4z' }], ['rect', { x: '9', y: '4', width: '5', height: '3.5' }], ['rect', { x: '18', y: '4', width: '5', height: '3.5' }]],
  video: [['path', { d: 'M21,26H4a2,2,0,0,1-2-2V8A2,2,0,0,1,4,6H21a2,2,0,0,1,2,2v4.06l5.42-3.87A1,1,0,0,1,30,9V23a1,1,0,0,1-1.58.81L23,19.94V24A2,2,0,0,1,21,26ZM4,8V24H21V16l7,5V11l-7,5V8Z' }]],
  audio: [['path', { d: 'M25,4H10A2,2,0,0,0,8,6V20.5563A3.9557,3.9557,0,0,0,6,20a4,4,0,1,0,4,4V12H25v6.5562A3.9545,3.9545,0,0,0,23,18a4,4,0,1,0,4,4V6A2,2,0,0,0,25,4ZM6,26a2,2,0,1,1,2-2A2.0023,2.0023,0,0,1,6,26ZM23,24a2,2,0,1,1,2-2A2.0027,2.0027,0,0,1,23,24ZM10,10V6H25v4Z' }]],
  network: [['path', { d: 'M26,14a2,2,0,0,0,2-2V6a2,2,0,0,0-2-2H20a2,2,0,0,0-2,2V8H14V6a2,2,0,0,0-2-2H6A2,2,0,0,0,4,6v6a2,2,0,0,0,2,2H8v4H6a2,2,0,0,0-2,2v6a2,2,0,0,0,2,2h6a2,2,0,0,0,2-2V24h4v2a2,2,0,0,0,2,2h6a2,2,0,0,0,2-2V20a2,2,0,0,0-2-2H24V14ZM20,6h6v6H20ZM6,6h6v6H6Zm6,20H6V20h6Zm14,0H20V20h6ZM22,18H20a2,2,0,0,0-2,2v2H14V20a2,2,0,0,0-2-2H10V14h2a2,2,0,0,0,2-2V10h4v2a2,2,0,0,0,2,2h2Z' }]],
  pause: [['path', { d: 'M12,6H10A2,2,0,0,0,8,8V24a2,2,0,0,0,2,2h2a2,2,0,0,0,2-2V8A2,2,0,0,0,12,6Zm0,18H10V8h2Z' }], ['path', { d: 'M22,6H20a2,2,0,0,0-2,2V24a2,2,0,0,0,2,2h2a2,2,0,0,0,2-2V8A2,2,0,0,0,22,6Zm0,18H20V8h2Z' }]],
  play: [['path', { d: 'M7,28a1,1,0,0,1-1-1V5a1,1,0,0,1,1.4819-.8763l20,11a1,1,0,0,1,0,1.7525l-20,11A1.0005,1.0005,0,0,1,7,28ZM8,6.69V25.31L24.9255,16Z' }]],
  close: [['polygon', { points: '17.4141 16 24 9.4141 22.5859 8 16 14.5859 9.4143 8 8 9.4141 14.5859 16 8 22.5859 9.4143 24 16 17.4141 22.5859 24 24 22.5859 17.4141 16' }]],
  warning: [['path', { d: 'M16,2,2,28H30Zm0,4.28L26.74,26H5.26ZM15,12h2v7H15Zm1,10a1.5,1.5,0,1,1-1.5,1.5A1.5,1.5,0,0,1,16,22Z' }]],
  download: [['path', { d: 'M26,24v4H6V24H4v4H4a2,2,0,0,0,2,2H26a2,2,0,0,0,2-2h0V24Z' }], ['polygon', { points: '26 14 24.59 12.59 17 20.17 17 2 15 2 15 20.17 7.41 12.59 6 14 16 24 26 14' }]],
  copy: [['path', { d: 'M28,10V28H10V10H28m0-2H10a2,2,0,0,0-2,2V28a2,2,0,0,0,2,2H28a2,2,0,0,0,2-2V10a2,2,0,0,0-2-2Z' }], ['path', { d: 'M4,18H2V4A2,2,0,0,1,4,2H18V4H4Z' }]],
  trash: [['rect', { x: '12', y: '12', width: '2', height: '12' }], ['rect', { x: '18', y: '12', width: '2', height: '12' }], ['path', { d: 'M4,6V8H6V28a2,2,0,0,0,2,2H24a2,2,0,0,0,2-2V8h2V6ZM8,28V8H24V28Z' }], ['rect', { x: '12', y: '2', width: '8', height: '2' }]],
  link: [['path', { d: 'M29.25,6.76a6,6,0,0,0-8.5,0l1.42,1.42a4,4,0,1,1,5.67,5.67l-8,8a4,4,0,1,1-5.67-5.66l1.41-1.42-1.41-1.42-1.42,1.42a6,6,0,0,0,0,8.5A6,6,0,0,0,17,25a6,6,0,0,0,4.27-1.76l8-8A6,6,0,0,0,29.25,6.76Z' }], ['path', { d: 'M4.19,24.82a4,4,0,0,1,0-5.67l8-8a4,4,0,0,1,5.67,0A3.94,3.94,0,0,1,19,14a4,4,0,0,1-1.17,2.85L15.71,19l1.42,1.42,2.12-2.12a6,6,0,0,0-8.51-8.51l-8,8a6,6,0,0,0,0,8.51A6,6,0,0,0,7,28a6.07,6.07,0,0,0,4.28-1.76L9.86,24.82A4,4,0,0,1,4.19,24.82Z' }]],
  folder: [['path', { d: 'M11.17,6l3.42,3.41.58.59H28V26H4V6h7.17m0-2H4A2,2,0,0,0,2,6V26a2,2,0,0,0,2,2H28a2,2,0,0,0,2-2V10a2,2,0,0,0-2-2H16L12.59,4.59A2,2,0,0,0,11.17,4Z' }]],
  signal: [['circle', { cx: '16', cy: '16', r: '3' }], ['path', { d: 'M10.34,21.66a8,8,0,0,1,0-11.32l1.42,1.42a6,6,0,0,0,0,8.48Z' }], ['path', { d: 'M21.66,21.66l-1.42-1.42a6,6,0,0,0,0-8.48l1.42-1.42a8,8,0,0,1,0,11.32Z' }], ['path', { d: 'M6.1,25.9a14,14,0,0,1,0-19.8L7.52,7.52a12,12,0,0,0,0,16.96Z' }], ['path', { d: 'M25.9,25.9l-1.42-1.42a12,12,0,0,0,0-16.96L25.9,6.1a14,14,0,0,1,0,19.8Z' }]],
};

function svgIcon(name, size = 14, className = '') {
  const shapes = ICON_PATHS[name];
  if (!shapes) return null;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 32 32');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `ibm-icon${className ? ' ' + className : ''}`);
  for (const [tag, attrs] of shapes) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    svg.appendChild(node);
  }
  return svg;
}

function formatErrorMessage(msg) {
  const s = String(msg || '');
  if (/no web crypto support/i.test(s)) return t('errNoWebCrypto');
  return s;
}

const I18n = window.MagnetI18n;
const t = (key, vars) => (I18n ? I18n.t(key, vars) : key);
const getLang = () => (I18n ? I18n.getLang() : 'zh-Hant');

const THEME_STORAGE_KEY = 'magnet_dl_theme';
const NOTICE_STORAGE_KEY = 'magnet_dl_notice_dismissed_v1';
const ALLOWED_THEMES = [
  'endfield-dark',
  'endfield-light',
  'ba-style',
  'dark',
  'midnight',
  'ocean',
  'light',
  'warm',
];

const $ = (id) => document.getElementById(id);

const ui = {
  workspace: $('workspace'),
  leftPane: $('leftPane'),
  splitterMain: $('splitterMain'),
  engineStatusBadge: $('engineStatusBadge'),
  openTrackersBtn: $('openTrackersBtn'),
  showNoticeBtn: $('showNoticeBtn'),
  dismissNoticeBtn: $('dismissNoticeBtn'),
  webrtcNotice: $('webrtcNotice'),
  fileProtoWarning: $('fileProtoWarning'),
  cryptoWarning: $('cryptoWarning'),
  langToggleBtn: $('langToggleBtn'),
  themeSelect: $('themeSelect'),

  globalCount: $('globalCount'),
  globalPeers: $('globalPeers'),
  globalDlSpeed: $('globalDlSpeed'),
  globalUlSpeed: $('globalUlSpeed'),
  globalDownloaded: $('globalDownloaded'),
  streamModeBadge: $('streamModeBadge'),

  addForm: $('addForm'),
  magnetInput: $('magnetInput'),
  addBtn: $('addBtn'),
  addError: $('addError'),
  dropMini: $('dropMini'),
  torrentFileInput: $('torrentFileInput'),
  demoRow: $('demoRow'),

  queueSection: $('queueSection'),
  queueCount: $('queueCount'),
  clearDoneBtn: $('clearDoneBtn'),
  torrentList: $('torrentList'),
  detailScroll: $('detailScroll'),

  trackersModal: $('trackersModal'),
  closeTrackersModal: $('closeTrackersModal'),
  trackersTextarea: $('trackersTextarea'),
  autoSelectChk: $('autoSelectChk'),
  resetTrackersBtn: $('resetTrackersBtn'),
  cancelTrackersBtn: $('cancelTrackersBtn'),
  saveTrackersBtn: $('saveTrackersBtn'),

  dropOverlay: $('dropOverlay'),
  toastContainer: $('toastContainer'),
  focusHudBar: $('focusHudBar'),
  focusInspectorHost: $('focusInspectorHost'),
  exitFocusBtn: $('exitFocusBtn'),
};

const state = {
  selectedId: null,
  activeTab: 'files', // 'files' | 'graph' | 'peers' | 'info'
  layout: 'split', // 'split' | 'queue' | 'detail'
  currentTheme: 'endfield-dark',
  preview: null, // { entryId, fileIndex, kind, name, size, url, text, truncated, isBlob, streamed, loading, error }
  zipStatus: null, // { entryId, percent, file }
  detailStructureKey: '',
  pendingLang: null,
  selectedGraphNode: 'local',
  inlineGraphOpen: true,
};

let engine = null;
let statsTimer = null;
let dragDepth = 0;
let bgTopo = null;

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val === undefined || val === null || val === false) continue;
    if (key === 'className') node.className = val;
    else if (key === 'textContent') node.textContent = val;
    else if (key === 'checked') node.checked = Boolean(val);
    else if (key === 'disabled') node.disabled = Boolean(val);
    else if (key === 'value') node.value = String(val);
    else if (key.startsWith('on') && typeof val === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (key.startsWith('data-')) {
      node.setAttribute(key, String(val));
    } else {
      node.setAttribute(key, val === true ? '' : String(val));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === undefined || child === null || child === false) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function showToast(message, kind = 'info') {
  const toast = el('div', {
    className: `toast toast-${kind}`,
    textContent: String(message),
  });
  ui.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3400);
}

function setAddError(message) {
  if (!message) {
    ui.addError.textContent = '';
    ui.addError.classList.add('hidden');
  } else {
    ui.addError.textContent = message;
    ui.addError.classList.remove('hidden');
  }
}

async function copyText(text) {
  if (!text) return;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = el('textarea', { value: text });
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(t('copiedToast'), 'success');
  } catch (_) {
    showToast(t('errClipboardFailed'), 'error');
  }
}

function statusLabel(status) {
  switch (status) {
    case 'connecting': return t('statusConnecting');
    case 'metadata': return t('statusMetadata');
    case 'downloading': return t('statusDownloading');
    case 'seeding': return t('statusSeeding');
    case 'done': return t('statusDone');
    case 'paused': return t('statusPaused');
    case 'error': return t('statusError');
    default: return status;
  }
}

function formatEntryEta(stats) {
  if (stats.status === 'paused') return t('etaPaused');
  if (stats.status === 'done' || stats.status === 'seeding') return t('etaDone');
  if (!stats.hasMetadata || stats.downloadSpeed <= 0) return t('etaUnknown');
  return formatEta(stats.timeRemaining, t);
}

function applyTheme(theme) {
  const target = ALLOWED_THEMES.includes(theme) ? theme : 'endfield-dark';
  state.currentTheme = target;
  document.documentElement.setAttribute('data-theme', target);
  ui.themeSelect.value = target;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, target);
  } catch (_) {
    // ignore
  }
}

function setLayout(layout) {
  state.layout = ['split', 'queue', 'detail'].includes(layout) ? layout : 'split';
}

function renderDemoButtons(container, extraClass = '') {
  container.textContent = '';
  const label = el('span', {
    className: extraClass ? '' : 'demo-label',
    textContent: extraClass ? t('trySampleTitle') : t('demoLabel'),
  });
  container.appendChild(label);
  const lang = getLang();
  for (const demo of DEMO_TORRENTS) {
    const btn = el(
      'button',
      {
        type: 'button',
        className: extraClass ? 'btn btn-sm btn-secondary' : 'pill-btn',
        title: `${demo.title} — ${t('demoBtnTitle')}`,
        onClick: () => handleDemoClick(demo),
      },
      [
        svgIcon(demo.icon || 'video', 13),
        el('span', { textContent: demo.label[lang] || demo.label['zh-Hant'] }),
      ],
    );
    container.appendChild(btn);
  }
}

function updateEngineBadge() {
  const badge = ui.engineStatusBadge;
  badge.classList.remove('vendor-live', 'vendor-fetching', 'vendor-error', 'vendor-idle');
  if (!engine) {
    badge.classList.add('vendor-idle');
    badge.textContent = t('statusEngineLoading');
    return;
  }
  if (engine.error) {
    badge.classList.add('vendor-error');
    badge.textContent = t('statusEngineError');
    return;
  }
  if (!engine.ready) {
    badge.classList.add('vendor-idle');
    badge.textContent = t('statusEngineLoading');
    return;
  }
  const g = engine.getGlobalStats();
  if (g.activeCount > 0) {
    badge.classList.add('vendor-fetching');
    badge.textContent = t('statusEngineActive', { n: g.activeCount });
  } else {
    badge.classList.add('vendor-live');
    badge.textContent = t('statusEngineReady');
  }
  ui.streamModeBadge.textContent = engine.swReady
    ? 'WebTorrent v2 · WebRTC · SW Stream'
    : 'WebTorrent v2 · WebRTC · Blob Mode';
}

function updateGlobalStats() {
  if (!engine) return;
  const g = engine.getGlobalStats();
  ui.globalCount.textContent = String(g.count);
  ui.globalPeers.textContent = String(g.peers);
  ui.globalDlSpeed.textContent = formatSpeed(g.dlSpeed);
  ui.globalUlSpeed.textContent = formatSpeed(g.ulSpeed);
  ui.globalDownloaded.textContent = formatBytes(g.totalDownloaded);
  ui.queueCount.textContent = String(g.count);
  updateEngineBadge();
}

function renderQueueList() {
  const entries = engine ? engine.entries : [];
  ui.torrentList.textContent = '';

  if (ui.queueSection) {
    ui.queueSection.classList.toggle('hidden', entries.length === 0);
  }
  if (entries.length === 0) return;

  for (const entry of entries) {
    const s = engine.getEntryStats(entry);
    const pct = Math.max(0, Math.min(100, s.progress * 100));
    const isSelected = entry.id === state.selectedId;
    const isDone = s.status === 'done' || s.status === 'seeding';
    const isIndeterminate = s.status === 'connecting' || s.status === 'metadata';

    const card = el(
      'div',
      {
        className: `torrent-card${isSelected ? ' selected' : ''}`,
        'data-entry-id': entry.id,
        onClick: () => selectEntry(entry.id),
      },
      [
        el('div', { className: 'torrent-card-top' }, [
          el('div', { className: 'torrent-card-name', textContent: entry.name || entry.infoHash || 'Torrent' }),
          el('span', {
            className: `status-badge status-${s.status}`,
            'data-role': 'q-status',
            textContent: statusLabel(s.status),
          }),
        ]),
        el('div', { className: 'progress-track' }, [
          el('div', {
            className: `progress-fill${isDone ? ' done' : ''}${s.status === 'paused' ? ' paused' : ''}${isIndeterminate ? ' indeterminate' : ''}`,
            'data-role': 'q-bar',
            style: isIndeterminate ? '' : `width: ${pct.toFixed(1)}%`,
          }),
        ]),
        el('div', { className: 'torrent-card-stats' }, [
          el('span', {
            'data-role': 'q-progress',
            textContent: isIndeterminate
              ? '—'
              : `${pct.toFixed(1)}% · ${formatBytes(s.downloaded)} / ${formatBytes(s.total)}`,
          }),
          el('span', {
            'data-role': 'q-speed',
            textContent: `↓ ${formatSpeed(s.downloadSpeed)} · ${s.numPeers}P`,
          }),
        ]),
        s.status === 'error' && entry.errorMsg
          ? el('div', { className: 'add-error', textContent: formatErrorMessage(entry.errorMsg) })
          : null,
        el('div', { className: 'torrent-card-actions' }, [
          el('span', {
            className: 'torrent-card-hash',
            title: entry.infoHash || '',
            textContent: entry.infoHash ? entry.infoHash.slice(0, 16) + '…' : '—',
          }),
          el('div', { className: 'card-btn-group' }, [
            entry.torrent && s.status !== 'error'
              ? el(
                  'button',
                  {
                    type: 'button',
                    className: 'btn btn-xs btn-secondary',
                    title: entry.paused ? t('actionResume') : t('actionPause'),
                    onClick: (e) => {
                      e.stopPropagation();
                      handleTogglePause(entry.id);
                    },
                  },
                  [svgIcon(entry.paused ? 'play' : 'pause', 12)],
                )
              : null,
            el(
              'button',
              {
                type: 'button',
                className: 'btn btn-xs btn-danger',
                title: t('actionRemoveTitle'),
                onClick: (e) => {
                  e.stopPropagation();
                  handleRemoveEntry(entry.id);
                },
              },
              [svgIcon('close', 12)],
            ),
          ]),
        ]),
      ],
    );

    ui.torrentList.appendChild(card);
  }
}

function updateQueueCardsInPlace() {
  if (!engine) return;
  const cards = ui.torrentList.querySelectorAll('.torrent-card[data-entry-id]');
  if (cards.length !== engine.entries.length) {
    renderQueueList();
    return;
  }

  for (const card of cards) {
    const id = card.getAttribute('data-entry-id');
    const entry = engine.getEntry(id);
    if (!entry) continue;
    const s = engine.getEntryStats(entry);
    const pct = Math.max(0, Math.min(100, s.progress * 100));
    const isDone = s.status === 'done' || s.status === 'seeding';
    const isIndeterminate = s.status === 'connecting' || s.status === 'metadata';

    const statusEl = card.querySelector('[data-role="q-status"]');
    if (statusEl) {
      statusEl.className = `status-badge status-${s.status}`;
      statusEl.textContent = statusLabel(s.status);
    }
    const barEl = card.querySelector('[data-role="q-bar"]');
    if (barEl) {
      barEl.className = `progress-fill${isDone ? ' done' : ''}${s.status === 'paused' ? ' paused' : ''}${isIndeterminate ? ' indeterminate' : ''}`;
      if (!isIndeterminate) barEl.style.width = `${pct.toFixed(1)}%`;
      else barEl.style.width = '';
    }
    const progEl = card.querySelector('[data-role="q-progress"]');
    if (progEl) {
      progEl.textContent = isIndeterminate
        ? '—'
        : `${pct.toFixed(1)}% · ${formatBytes(s.downloaded)} / ${formatBytes(s.total)}`;
    }
    const speedEl = card.querySelector('[data-role="q-speed"]');
    if (speedEl) {
      speedEl.textContent = `↓ ${formatSpeed(s.downloadSpeed)} · ${s.numPeers}P`;
    }
  }
}

function closePreview(skipRender = false) {
  if (state.preview && state.preview.isBlob && state.preview.url && engine) {
    engine.revokeBlobUrl(state.preview.url);
  }
  state.preview = null;
  if (!skipRender) {
    const oldEl = ui.detailScroll.querySelector('#previewSection');
    if (oldEl) oldEl.remove();
    ui.detailScroll.querySelectorAll('.file-row.active-preview').forEach((r) => r.classList.remove('active-preview'));
  }
}

async function openPreview(entryId, fileIndex) {
  if (!engine) return;
  const entry = engine.getEntry(entryId);
  if (!entry || !entry.torrent || !entry.torrent.files[fileIndex]) return;
  const file = entry.torrent.files[fileIndex];
  const info = classifyFile(file.name, file.type);

  closePreview(true);
  state.preview = {
    entryId,
    fileIndex,
    kind: info.kind,
    name: file.name,
    size: file.length,
    url: null,
    text: null,
    truncated: false,
    isBlob: false,
    streamed: false,
    loading: info.previewable,
    error: '',
  };

  mountPreviewSection();
  highlightActivePreviewRow();

  if (!info.previewable) return;

  try {
    const result = await engine.preparePreview(entry, fileIndex);
    // Ensure user didn't close or switch preview while awaiting
    if (!state.preview || state.preview.entryId !== entryId || state.preview.fileIndex !== fileIndex) {
      if (result.isBlob && result.url) engine.revokeBlobUrl(result.url);
      return;
    }
    state.preview = {
      ...state.preview,
      ...result,
      loading: false,
      error: '',
    };
    mountPreviewSection();
  } catch (err) {
    if (!state.preview || state.preview.entryId !== entryId || state.preview.fileIndex !== fileIndex) return;
    state.preview.loading = false;
    state.preview.error = err && err.message ? err.message : String(err);
    mountPreviewSection();
  }
}

function highlightActivePreviewRow() {
  ui.detailScroll.querySelectorAll('.file-row[data-file-idx]').forEach((row) => {
    const idx = Number(row.getAttribute('data-file-idx'));
    const active = state.preview && state.preview.entryId === state.selectedId && state.preview.fileIndex === idx;
    row.classList.toggle('active-preview', Boolean(active));
  });
}

function mountPreviewSection() {
  const existing = ui.detailScroll.querySelector('#previewSection');
  if (existing) existing.remove();

  if (!state.preview || state.preview.entryId !== state.selectedId) return;
  const p = state.preview;
  const entry = engine && engine.getEntry(p.entryId);
  if (!entry) return;

  const stageClasses = ['preview-stage'];
  if (p.kind === 'text') stageClasses.push('text-mode');
  if (p.kind === 'audio') stageClasses.push('audio-mode');

  const stageChildren = [];
  let noteText = '';

  if (p.loading) {
    stageChildren.push(el('div', { className: 'preview-loading', textContent: t('previewLoading') }));
  } else if (p.error) {
    stageChildren.push(el('div', { className: 'preview-loading', textContent: t('errPreviewFailed', { msg: p.error }) }));
  } else if (p.kind === 'video' && p.url) {
    const video = el('video', {
      className: 'preview-video',
      controls: true,
      playsinline: true,
      preload: 'metadata',
      src: p.url,
    });
    stageChildren.push(video);
    noteText = t('previewVideoNote');
  } else if (p.kind === 'audio' && p.url) {
    const audio = el('audio', {
      className: 'preview-audio',
      controls: true,
      preload: 'metadata',
      src: p.url,
    });
    stageChildren.push(
      el('div', { className: 'preview-audio-wrap' }, [
        el('div', { className: 'preview-name', textContent: p.name }),
        audio,
      ]),
    );
  } else if (p.kind === 'image' && p.url) {
    stageChildren.push(
      el('img', {
        className: 'preview-image',
        src: p.url,
        alt: p.name,
      }),
    );
  } else if (p.kind === 'text' && p.text !== null) {
    stageChildren.push(el('pre', { className: 'preview-text', textContent: p.text }));
    if (p.truncated) {
      noteText = t('previewTextTruncated', { limit: formatBytes(MAX_TEXT_PREVIEW_BYTES) });
    }
  } else if (p.kind === 'svg-blocked') {
    stageChildren.push(el('div', { className: 'preview-loading', textContent: t('previewSvgNote') }));
    noteText = t('previewSvgNote');
  } else {
    stageChildren.push(el('div', { className: 'preview-loading', textContent: t('previewFallbackNote') }));
  }

  const section = el('section', { id: 'previewSection', className: 'preview-section' }, [
    el('div', { className: 'preview-header' }, [
      el('div', { className: 'preview-title-group' }, [
        el('span', { className: `type-badge type-${p.kind === 'svg-blocked' ? 'other' : p.kind}`, textContent: p.kind === 'svg-blocked' ? 'SVG' : p.kind.toUpperCase() }),
        el('span', { className: 'preview-name', title: p.name, textContent: p.name }),
        el('span', { className: 'muted-text mono', textContent: formatBytes(p.size) }),
      ]),
      el('div', { className: 'preview-actions' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-xs btn-primary',
          textContent: t('previewDownload'),
          onClick: () => handleDownloadFile(p.entryId, p.fileIndex),
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-xs btn-secondary',
          textContent: t('previewClose'),
          onClick: () => closePreview(false),
        }),
      ]),
    ]),
    el('div', { className: stageClasses.join(' ') }, stageChildren),
    noteText ? el('div', { className: 'preview-note', textContent: noteText }) : null,
  ]);

  const hero = ui.detailScroll.querySelector('.torrent-hero');
  if (hero && hero.nextSibling) {
    ui.detailScroll.insertBefore(section, hero.nextSibling);
  } else {
    ui.detailScroll.appendChild(section);
  }
}

function renderOnboarding() {
  syncBackgroundTopology();
  const demoContainer = el('div', { className: 'onboarding-demos' });
  renderDemoButtons(demoContainer, 'onboarding');

  const card = el('div', { className: 'onboarding-card' }, [
    el('div', { className: 'onboarding-meta' }, [
      el('span', { className: 'onboarding-idx', textContent: 'TOOL-04' }),
      el('span', { className: 'onboarding-code', textContent: 'WEBTORRENT // WEBRTC P2P' }),
    ]),
    el('div', { className: 'empty-icon onboarding-icon' }, [svgIcon('magnet', 36)]),
    el('h2', { textContent: t('onboardingTitle') }),
    el('p', { className: 'muted-text', textContent: t('onboardingSub') }),
    el('div', { className: 'onboarding-grid' }, [
      el('div', { className: 'onboarding-tip' }, [
        el('div', { className: 'onboarding-tip-head' }, [svgIcon('link', 16), el('strong', { textContent: t('tip1Title') })]),
        el('span', { className: 'muted-text', textContent: t('tip1Desc') }),
      ]),
      el('div', { className: 'onboarding-tip' }, [
        el('div', { className: 'onboarding-tip-head' }, [svgIcon('play', 16), el('strong', { textContent: t('tip2Title') })]),
        el('span', { className: 'muted-text', textContent: t('tip2Desc') }),
      ]),
      el('div', { className: 'onboarding-tip' }, [
        el('div', { className: 'onboarding-tip-head' }, [svgIcon('network', 16), el('strong', { textContent: t('tip3Title') })]),
        el('span', { className: 'muted-text', textContent: t('tip3Desc') }),
      ]),
    ]),
    demoContainer,
  ]);

  ui.detailScroll.textContent = '';
  ui.detailScroll.appendChild(el('div', { className: 'empty-state' }, card));
  state.detailStructureKey = 'onboarding';
}

function renderDetail(force = false) {
  const entry = engine && state.selectedId ? engine.getEntry(state.selectedId) : null;
  if (!entry) {
    renderOnboarding();
    return;
  }

  const s = engine.getEntryStats(entry);
  const fileCount = entry.torrent ? entry.torrent.files.length : 0;
  const structKey = `${entry.id}|${state.activeTab}|${s.hasMetadata}|${fileCount}|${entry.paused}|${entry.status === 'error'}|${getLang()}`;

  if (!force && structKey === state.detailStructureKey) {
    updateDetailInPlace(entry);
    return;
  }

  // Keep preview alive across re-renders if same entry
  const existingPreview = ui.detailScroll.querySelector('#previewSection');
  const keepPreview = existingPreview && state.preview && state.preview.entryId === entry.id;
  if (keepPreview) existingPreview.remove();

  ui.detailScroll.textContent = '';
  state.detailStructureKey = structKey;

  const pct = Math.max(0, Math.min(100, s.progress * 100));
  const isDone = s.status === 'done' || s.status === 'seeding';
  const isIndeterminate = s.status === 'connecting' || s.status === 'metadata';

  const hero = el('section', { className: 'torrent-hero' }, [
    el('div', { className: 'hero-top' }, [
      el('div', { className: 'hero-title-block' }, [
        el('div', { className: 'hero-title-row' }, [
          el('h2', { className: 'hero-title', 'data-role': 'h-name', textContent: entry.name || entry.infoHash || 'Torrent' }),
          el('span', { className: `status-badge status-${s.status}`, 'data-role': 'h-status', textContent: statusLabel(s.status) }),
        ]),
        el('div', { className: 'hero-hash-row' }, [
          el('span', { textContent: 'INFO HASH:' }),
          el('span', { className: 'hash-pill', 'data-role': 'h-hash', textContent: entry.infoHash || '—' }),
        ]),
      ]),
      el('div', { className: 'hero-actions' }, [
        entry.torrent && s.status !== 'error'
          ? el(
              'button',
              {
                type: 'button',
                className: 'btn btn-sm btn-secondary',
                onClick: () => handleTogglePause(entry.id),
              },
              [svgIcon(entry.paused ? 'play' : 'pause', 13), el('span', { textContent: entry.paused ? t('actionResume') : t('actionPause') })],
            )
          : null,
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm btn-secondary',
            disabled: !entry.magnetURI && !entry.infoHash,
            onClick: () => copyText(entry.magnetURI || (entry.infoHash ? `magnet:?xt=urn:btih:${entry.infoHash}` : '')),
          },
          [svgIcon('copy', 13), el('span', { textContent: t('actionCopyMagnet') })],
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm btn-secondary',
            disabled: !entry.infoHash,
            onClick: () => copyText(entry.infoHash),
          },
          [el('span', { textContent: `# ${t('actionCopyHash')}` })],
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm btn-primary',
            disabled: !s.hasMetadata || Boolean(state.zipStatus),
            onClick: () => handleDownloadZip(entry.id),
          },
          [svgIcon('download', 13), el('span', { textContent: t('actionDownloadZip') })],
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-sm btn-danger',
            title: t('actionRemoveTitle'),
            onClick: () => handleRemoveEntry(entry.id),
          },
          [svgIcon('trash', 13), el('span', { textContent: t('actionRemove') })],
        ),
      ]),
    ]),

    entry.status === 'error' && entry.errorMsg
      ? el('div', { className: 'add-error', textContent: formatErrorMessage(entry.errorMsg) })
      : null,

    el('div', { className: 'hero-progress-row' }, [
      el('div', { className: 'progress-track lg', style: 'flex:1;' }, [
        el('div', {
          className: `progress-fill${isDone ? ' done' : ''}${s.status === 'paused' ? ' paused' : ''}${isIndeterminate ? ' indeterminate' : ''}`,
          'data-role': 'h-bar',
          style: isIndeterminate ? '' : `width: ${pct.toFixed(1)}%`,
        }),
      ]),
      el('span', { className: 'hero-progress-pct', 'data-role': 'h-pct', textContent: isIndeterminate ? '—' : `${pct.toFixed(1)}%` }),
    ]),

    el('div', { className: 'hero-stats-grid' }, [
      metricBox('h-downloaded', t('metricDownloaded'), `${formatBytes(s.downloaded)} / ${formatBytes(s.total)}`),
      metricBox('h-dl', t('metricDlSpeed'), formatSpeed(s.downloadSpeed), 'dl'),
      metricBox('h-ul', t('metricUlSpeed'), formatSpeed(s.uploadSpeed), 'ul'),
      metricBox('h-peers', t('metricPeers'), String(s.numPeers), 'peers'),
      metricBox('h-eta', t('metricEta'), formatEntryEta(s)),
      metricBox('h-ratio', t('metricRatio'), s.ratio.toFixed(2)),
    ]),

    el('div', { className: 'detail-tabs' }, [
      el('button', {
        type: 'button',
        className: `tab-btn${state.activeTab === 'files' ? ' active' : ''}`,
        onClick: () => {
          state.activeTab = 'files';
          renderDetail(true);
        },
      }, [t('tabFiles'), ' ', el('span', { className: 'badge-mini', textContent: String(fileCount) })]),
      el('button', {
        type: 'button',
        className: `tab-btn${state.activeTab === 'graph' ? ' active' : ''}`,
        onClick: () => {
          state.activeTab = 'graph';
          renderDetail(true);
        },
      }, [svgIcon('network', 13), ' ', t('tabGraph')]),
      el('button', {
        type: 'button',
        className: `tab-btn${state.activeTab === 'peers' ? ' active' : ''}`,
        onClick: () => {
          state.activeTab = 'peers';
          renderDetail(true);
        },
      }, [t('tabPeers'), ' ', el('span', { className: 'badge-mini', 'data-role': 'tab-peer-count', textContent: String(s.numPeers) })]),
      el('button', {
        type: 'button',
        className: `tab-btn${state.activeTab === 'info' ? ' active' : ''}`,
        textContent: t('tabInfo'),
        onClick: () => {
          state.activeTab = 'info';
          renderDetail(true);
        },
      }),
    ]),
  ]);

  ui.detailScroll.appendChild(hero);

  if (state.zipStatus && state.zipStatus.entryId === entry.id) {
    ui.detailScroll.appendChild(buildZipBanner());
  }

  if (keepPreview) {
    ui.detailScroll.appendChild(existingPreview);
  } else if (state.preview && state.preview.entryId === entry.id) {
    mountPreviewSection();
  }

  const body = el('div', { className: 'detail-body', 'data-role': 'detail-body' });
  if (state.activeTab === 'files') {
    renderFilesTab(body, entry, s);
  } else if (state.activeTab === 'graph') {
    renderGraphTab(body, entry, s);
  } else if (state.activeTab === 'peers') {
    renderPeersTab(body, entry);
  } else {
    renderInfoTab(body, entry, s);
  }
  ui.detailScroll.appendChild(body);
  syncBackgroundTopology();
}

function setGraphFocusMode(enabled) {
  const on = Boolean(enabled);
  document.body.classList.toggle('is-graph-focus', on);
  if (ui.focusHudBar) ui.focusHudBar.classList.toggle('hidden', !on);
  syncBackgroundTopology();
  refreshFocusInspector();
}

function refreshFocusInspector() {
  if (!document.body.classList.contains('is-graph-focus') || !ui.focusInspectorHost) return;
  const entry = engine && state.selectedId ? engine.getEntry(state.selectedId) : null;
  ui.focusInspectorHost.textContent = '';
  if (!entry) return;
  ui.focusInspectorHost.appendChild(
    renderSourceGraph({
      graph: engine.getSourceGraph(entry),
      stats: engine.getEntryStats(entry),
      t,
      selectedKey: state.selectedGraphNode,
      onSelectNode: handleSelectTopologyNode,
      compact: true,
    }),
  );
}

function handleSelectTopologyNode(key) {
  state.selectedGraphNode = key;
  syncBackgroundTopology();
  const entry = engine && state.selectedId ? engine.getEntry(state.selectedId) : null;
  if (!entry) return;
  const s = engine.getEntryStats(entry);
  const fullHost = ui.detailScroll.querySelector('[data-role="full-graph-host"]');
  if (fullHost) {
    fullHost.textContent = '';
    fullHost.appendChild(buildGraphPanel(entry, s, false));
  }
  const inlineHost = ui.detailScroll.querySelector('[data-role="inline-graph-host"]');
  if (inlineHost) {
    inlineHost.textContent = '';
    inlineHost.appendChild(buildGraphPanel(entry, s, true));
  }
  refreshFocusInspector();
}

function syncBackgroundTopology() {
  if (!bgTopo) return;
  const entry = engine && state.selectedId ? engine.getEntry(state.selectedId) : null;
  if (!entry || entry.status === 'error') {
    bgTopo.setTopology(null, null, state.selectedGraphNode, t);
    return;
  }
  bgTopo.setTopology(engine.getSourceGraph(entry), engine.getEntryStats(entry), state.selectedGraphNode, t);
}

function buildGraphPanel(entry, s, compact = false) {
  const graph = engine.getSourceGraph(entry);
  return renderSourceGraph({
    graph,
    entryName: entry.name,
    stats: s,
    t,
    selectedKey: state.selectedGraphNode,
    onSelectNode: handleSelectTopologyNode,
    compact,
  });
}

function renderGraphTab(container, entry, s) {
  const graph = engine.getSourceGraph(entry);
  const card = el('div', { className: 'card graph-card' }, [
    el('div', { className: 'graph-card-head' }, [
      el('div', { className: 'card-title-inline' }, [
        svgIcon('network', 16),
        el('span', { textContent: t('graphTitle') }),
      ]),
      el('div', { className: 'card-btn-group' }, [
        el('span', { className: 'graph-mode-tag', textContent: `${graph.localInfo.streamMode} · ${s.numPeers}P` }),
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn-xs btn-primary',
            textContent: t('graphFocusEnter'),
            onClick: () => setGraphFocusMode(true),
          },
        ),
      ]),
    ]),
    el('div', { className: 'graph-live-hint', textContent: t('graphLiveHint') }),
    el('div', { 'data-role': 'full-breakdown-host' }, [renderSourceBreakdownBar(graph, t)]),
    el('div', { 'data-role': 'full-graph-host' }, [buildGraphPanel(entry, s, false)]),
    el('div', { className: 'graph-privacy-note', textContent: t('graphPrivacyNote') }),
  ]);
  container.appendChild(card);
}

function metricBox(role, label, value, colorClass = '') {
  return el('div', { className: 'metric-box' }, [
    el('span', { className: 'metric-label', textContent: label }),
    el('span', { className: `metric-value ${colorClass}`.trim(), 'data-role': role, textContent: value }),
  ]);
}

function buildZipBanner() {
  const z = state.zipStatus;
  return el('div', { id: 'zipBanner', className: 'zip-banner' }, [
    el('span', {
      'data-role': 'zip-text',
      textContent: t('zipStarting', { pct: z.percent, file: z.file }),
    }),
    el('div', { className: 'progress-track zip-banner-bar' }, [
      el('div', { className: 'progress-fill', 'data-role': 'zip-bar', style: `width: ${z.percent}%` }),
    ]),
  ]);
}

function renderFilesTab(container, entry, s) {
  // Always show live Source Breakdown + collapsible compact IP Graph while active/waiting
  if (entry.status !== 'error') {
    const graph = engine.getSourceGraph(entry);
    const inlineCard = el('div', { className: 'card inline-graph-card' }, [
      el('div', { className: 'inline-graph-head' }, [
        el('div', { className: 'card-title-inline' }, [
          svgIcon('network', 14),
          el('span', { textContent: t('graphTitle') }),
        ]),
        el('div', { className: 'card-btn-group' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-xs btn-primary',
            textContent: t('graphFocusEnter'),
            onClick: () => setGraphFocusMode(true),
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-xs btn-secondary',
            textContent: state.inlineGraphOpen ? t('graphToggleHide') : t('graphToggleShow'),
            onClick: () => {
              state.inlineGraphOpen = !state.inlineGraphOpen;
              renderDetail(true);
            },
          }),
        ]),
      ]),
      el('div', { 'data-role': 'inline-breakdown-host' }, [renderSourceBreakdownBar(graph, t)]),
      state.inlineGraphOpen
        ? el('div', { 'data-role': 'inline-graph-host' }, [buildGraphPanel(entry, s, true)])
        : null,
    ]);
    container.appendChild(inlineCard);
  }

  if (!entry.torrent || !s.hasMetadata || entry.torrent.files.length === 0) {
    container.appendChild(
      el('div', { className: 'card' }, [
        el('div', { className: 'empty-state', style: 'min-height: 130px;' }, [
          el('div', { className: 'empty-icon' }, [svgIcon(entry.status === 'error' ? 'warning' : 'signal', 32)]),
          el('p', { textContent: entry.status === 'error' ? formatErrorMessage(entry.errorMsg || t('statusError')) : t('filesEmptyMetadata') }),
          entry.status !== 'error'
            ? el('p', { className: 'muted-text', textContent: t('filesEmptyHint') })
            : null,
        ]),
      ]),
    );
    return;
  }

  const files = entry.torrent.files;
  const selectedCount = files.filter((_, i) => !entry.deselected.has(i)).length;

  container.appendChild(
    el('div', { className: 'file-toolbar' }, [
      el('span', {
        className: 'muted-text',
        'data-role': 'selected-summary',
        textContent: t('filesSelectedSummary', { sel: selectedCount, total: files.length }),
      }),
      el('div', { className: 'card-btn-group' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-xs btn-secondary',
          textContent: t('filesSelectAll'),
          onClick: () => engine.setAllFilesSelected(entry.id, true),
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-xs btn-secondary',
          textContent: t('filesSelectNone'),
          onClick: () => engine.setAllFilesSelected(entry.id, false),
        }),
      ]),
    ]),
  );

  const listEl = el('div', { className: 'file-list' });
  files.forEach((file, idx) => {
    const cls = classifyFile(file.name, file.type);
    const isChecked = !entry.deselected.has(idx);
    const fpct = Math.max(0, Math.min(100, (Number(file.progress) || 0) * 100));
    const isActivePreview = state.preview && state.preview.entryId === entry.id && state.preview.fileIndex === idx;

    const previewBtnLabel = cls.kind === 'video' || cls.kind === 'audio' ? t('btnPlay') : t('btnPreview');

    const row = el(
      'div',
      {
        className: `file-row${isActivePreview ? ' active-preview' : ''}${isChecked ? '' : ' deselected'}`,
        'data-file-idx': idx,
      },
      [
        el('input', {
          type: 'checkbox',
          className: 'file-check',
          checked: isChecked,
          title: file.name,
          onChange: (e) => {
            engine.setFileSelected(entry.id, idx, e.target.checked);
            row.classList.toggle('deselected', !e.target.checked);
          },
        }),
        el('div', { className: 'file-info' }, [
          el('div', { className: 'file-name-row' }, [
            el('span', { className: `type-badge type-${cls.kind === 'svg-blocked' ? 'other' : cls.kind}`, textContent: cls.badge }),
            el('span', { className: 'file-path', title: file.path || file.name, textContent: file.path || file.name }),
          ]),
          el('div', { className: 'file-meta-row' }, [
            el('span', { textContent: formatBytes(file.length) }),
            el('div', { className: 'file-progress-wrap' }, [
              el('div', { className: 'progress-track' }, [
                el('div', {
                  className: `progress-fill${file.done ? ' done' : ''}`,
                  'data-role': 'f-bar',
                  style: `width: ${fpct.toFixed(1)}%`,
                }),
              ]),
            ]),
            el('span', { 'data-role': 'f-pct', textContent: `${fpct.toFixed(1)}%` }),
          ]),
        ]),
        el('div', { className: 'file-actions' }, [
          cls.previewable
            ? el('button', {
                type: 'button',
                className: 'btn btn-xs btn-secondary',
                textContent: previewBtnLabel,
                onClick: () => openPreview(entry.id, idx),
              })
            : cls.kind === 'svg-blocked'
              ? el('span', { className: 'muted-text', title: t('previewSvgNote'), textContent: 'SVG' })
              : null,
          el('button', {
            type: 'button',
            className: 'btn btn-xs btn-primary',
            textContent: t('btnDownload'),
            onClick: () => handleDownloadFile(entry.id, idx),
          }),
        ]),
      ],
    );

    listEl.appendChild(row);
  });

  container.appendChild(listEl);
}

function renderPeersTab(container, entry) {
  const trackerInput = el('input', {
    type: 'text',
    className: 'add-input',
    placeholder: t('addTrackerPlaceholder'),
    spellcheck: false,
  });

  const trackerRows = [];
  const allTrackers = new Set(entry.customTrackers || []);
  if (entry.torrent && Array.isArray(entry.torrent.announce)) {
    entry.torrent.announce.forEach((tr) => allTrackers.add(tr));
  }

  for (const url of allTrackers) {
    const st = entry.trackerStatus.get(url) || 'active';
    trackerRows.push(
      el('tr', {}, [
        el('td', { className: 'mono-cell wrap-cell', textContent: url }),
        el('td', {}, [
          el('span', {
            className: `status-badge ${st === 'warning' ? 'status-error' : 'status-done'}`,
            textContent: st === 'warning' ? t('trackerWarning') : t('trackerActive'),
          }),
        ]),
      ]),
    );
  }

  const trackersCard = el('div', { className: 'card' }, [
    el('div', { className: 'card-title', textContent: t('trackersCardTitle') }),
    el(
      'form',
      {
        className: 'tracker-add-row',
        onSubmit: (e) => {
          e.preventDefault();
          const res = engine.addTrackerToEntry(entry.id, trackerInput.value);
          if (res.ok) {
            trackerInput.value = '';
            showToast(t('trackerAddedToast'), 'success');
            renderDetail(true);
          } else {
            showToast(t('modalInvalidTrackerHint'), 'warn');
          }
        },
      },
      [
        trackerInput,
        el('button', { type: 'submit', className: 'btn btn-sm btn-secondary', textContent: t('addTrackerBtn') }),
      ],
    ),
    trackerRows.length > 0
      ? el('div', { className: 'data-table-wrap' }, [
          el('table', { className: 'data-table' }, [
            el('thead', {}, [
              el('tr', {}, [
                el('th', { textContent: t('colTrackerUrl') }),
                el('th', { textContent: t('colTrackerStatus') }),
              ]),
            ]),
            el('tbody', {}, trackerRows),
          ]),
        ])
      : el('div', { className: 'muted-text', textContent: t('noTrackers') }),
  ]);

  const peersCard = el('div', { className: 'card' }, [
    el('div', { className: 'card-title', textContent: t('peersCardTitle') }),
    el('div', { 'data-role': 'peers-table-host' }, [buildPeersTable(entry)]),
  ]);

  container.appendChild(trackersCard);
  container.appendChild(peersCard);
}

function buildPeersTable(entry) {
  const peers = engine.getPeersSnapshot(entry);
  if (peers.length === 0) {
    return el('div', { className: 'muted-text', textContent: t('noPeers') });
  }
  return el('div', { className: 'data-table-wrap' }, [
    el('table', { className: 'data-table' }, [
      el('thead', {}, [
        el('tr', {}, [
          el('th', { textContent: t('colPeerId') }),
          el('th', { textContent: t('colPeerType') }),
          el('th', { textContent: t('colPeerDl') }),
          el('th', { textContent: t('colPeerUl') }),
          el('th', { textContent: t('colPeerBytes') }),
        ]),
      ]),
      el(
        'tbody',
        {},
        peers.map((p) => {
          const addrText = p.isPrivateMdns
            ? `${t('graphMdnsMasked')} (${p.shortId})`
            : p.address && p.address !== 'WebRTC'
              ? `${p.address}${p.port ? `:${p.port}` : ''}`
              : String(p.id).slice(0, 18);
          const typeLabel = p.candidateType
            ? `${p.type} · ${p.candidateType.toUpperCase()}`
            : String(p.type);
          return el('tr', {}, [
            el('td', { className: 'mono-cell', title: String(p.id), textContent: addrText }),
            el('td', { textContent: typeLabel }),
            el('td', { className: 'mono-cell', textContent: formatSpeed(p.dlSpeed) }),
            el('td', { className: 'mono-cell', textContent: formatSpeed(p.ulSpeed) }),
            el('td', { className: 'mono-cell', textContent: `↓ ${formatBytes(p.downloaded)} / ↑ ${formatBytes(p.uploaded)}` }),
          ]);
        }),
      ),
    ]),
  ]);
}

function renderInfoTab(container, entry, s) {
  const tor = entry.torrent;
  const rows = [
    [t('infoName'), entry.name || t('infoNone')],
    [t('infoHashV1'), entry.infoHash || t('infoNone')],
    [t('infoTotalSize'), s.hasMetadata ? formatBytes(s.total) : t('infoNone')],
    [t('infoFileCount'), s.hasMetadata ? String(tor.files.length) : t('infoNone')],
    [t('infoPieceLength'), tor && tor.pieceLength ? formatBytes(tor.pieceLength) : t('infoNone')],
    [t('infoRatio'), s.ratio.toFixed(3)],
    [t('infoCreatedBy'), tor && tor.createdBy ? tor.createdBy : t('infoNone')],
    [t('infoCreatedAt'), tor && tor.created ? String(tor.created) : t('infoNone')],
    [t('infoComment'), tor && tor.comment ? tor.comment : t('infoNone')],
    [t('infoWebSeeds'), tor && Array.isArray(tor.urlList) && tor.urlList.length ? tor.urlList.join('\n') : t('infoNone')],
    [t('infoMagnet'), entry.magnetURI || t('infoNone')],
  ];

  const card = el('div', { className: 'card' }, [
    el('div', { className: 'card-title', textContent: t('infoCardTitle') }),
    el('div', { className: 'data-table-wrap' }, [
      el('table', { className: 'kv-table' }, [
        el(
          'tbody',
          {},
          rows.map(([k, v]) =>
            el('tr', {}, [
              el('th', { textContent: k }),
              el('td', { textContent: v }),
            ]),
          ),
        ),
      ]),
    ]),
  ]);

  container.appendChild(card);
}

function updateDetailInPlace(entry) {
  const s = engine.getEntryStats(entry);
  const pct = Math.max(0, Math.min(100, s.progress * 100));
  const isDone = s.status === 'done' || s.status === 'seeding';
  const isIndeterminate = s.status === 'connecting' || s.status === 'metadata';

  const setText = (role, val) => {
    const node = ui.detailScroll.querySelector(`[data-role="${role}"]`);
    if (node) node.textContent = val;
  };

  setText('h-name', entry.name || entry.infoHash || 'Torrent');
  setText('h-hash', entry.infoHash || '—');
  setText('h-pct', isIndeterminate ? '—' : `${pct.toFixed(1)}%`);
  setText('h-downloaded', `${formatBytes(s.downloaded)} / ${formatBytes(s.total)}`);
  setText('h-dl', formatSpeed(s.downloadSpeed));
  setText('h-ul', formatSpeed(s.uploadSpeed));
  setText('h-peers', String(s.numPeers));
  setText('h-eta', formatEntryEta(s));
  setText('h-ratio', s.ratio.toFixed(2));
  setText('tab-peer-count', String(s.numPeers));

  const statusBadge = ui.detailScroll.querySelector('[data-role="h-status"]');
  if (statusBadge) {
    statusBadge.className = `status-badge status-${s.status}`;
    statusBadge.textContent = statusLabel(s.status);
  }

  const hBar = ui.detailScroll.querySelector('[data-role="h-bar"]');
  if (hBar) {
    hBar.className = `progress-fill${isDone ? ' done' : ''}${s.status === 'paused' ? ' paused' : ''}${isIndeterminate ? ' indeterminate' : ''}`;
    if (!isIndeterminate) hBar.style.width = `${pct.toFixed(1)}%`;
    else hBar.style.width = '';
  }

  if (state.activeTab === 'files' && entry.torrent && s.hasMetadata) {
    const selectedCount = entry.torrent.files.filter((_, i) => !entry.deselected.has(i)).length;
    setText('selected-summary', t('filesSelectedSummary', { sel: selectedCount, total: entry.torrent.files.length }));

    ui.detailScroll.querySelectorAll('.file-row[data-file-idx]').forEach((row) => {
      const idx = Number(row.getAttribute('data-file-idx'));
      const file = entry.torrent.files[idx];
      if (!file) return;
      const isSelected = !entry.deselected.has(idx);
      const chk = row.querySelector('.file-check');
      if (chk) chk.checked = isSelected;
      row.classList.toggle('deselected', !isSelected);
      const fpct = Math.max(0, Math.min(100, (Number(file.progress) || 0) * 100));
      const fBar = row.querySelector('[data-role="f-bar"]');
      if (fBar) {
        fBar.className = `progress-fill${file.done ? ' done' : ''}`;
        fBar.style.width = `${fpct.toFixed(1)}%`;
      }
      const fPct = row.querySelector('[data-role="f-pct"]');
      if (fPct) fPct.textContent = `${fpct.toFixed(1)}%`;
    });
    const inlineBdHost = ui.detailScroll.querySelector('[data-role="inline-breakdown-host"]');
    if (inlineBdHost) {
      inlineBdHost.textContent = '';
      inlineBdHost.appendChild(renderSourceBreakdownBar(engine.getSourceGraph(entry), t));
    }
    const inlineGraphHost = ui.detailScroll.querySelector('[data-role="inline-graph-host"]');
    if (inlineGraphHost) {
      inlineGraphHost.textContent = '';
      inlineGraphHost.appendChild(buildGraphPanel(entry, s, true));
    }
  } else if (state.activeTab === 'graph') {
    const fullBdHost = ui.detailScroll.querySelector('[data-role="full-breakdown-host"]');
    if (fullBdHost) {
      fullBdHost.textContent = '';
      fullBdHost.appendChild(renderSourceBreakdownBar(engine.getSourceGraph(entry), t));
    }
    const fullGraphHost = ui.detailScroll.querySelector('[data-role="full-graph-host"]');
    if (fullGraphHost) {
      fullGraphHost.textContent = '';
      fullGraphHost.appendChild(buildGraphPanel(entry, s, false));
    }
  } else if (state.activeTab === 'peers') {
    const host = ui.detailScroll.querySelector('[data-role="peers-table-host"]');
    if (host) {
      host.textContent = '';
      host.appendChild(buildPeersTable(entry));
    }
  }
}

function selectEntry(entryId) {
  if (state.selectedId === entryId) return;
  closePreview(true);
  state.selectedId = entryId;
  state.activeTab = 'files';
  renderQueueList();
  renderDetail(true);
}

function handleTogglePause(entryId) {
  const entry = engine.togglePause(entryId);
  if (!entry) return;
  showToast(t(entry.paused ? 'pausedToast' : 'resumedToast', { name: entry.name }), 'info');
  renderQueueList();
  renderDetail(true);
}

function handleRemoveEntry(entryId) {
  const entry = engine.getEntry(entryId);
  if (!entry) return;
  if (state.preview && state.preview.entryId === entryId) {
    closePreview(true);
  }
  engine.remove(entryId);
  showToast(t('removedToast', { name: entry.name || entry.infoHash || 'Torrent' }), 'info');
  if (state.selectedId === entryId) {
    state.selectedId = engine.entries.length > 0 ? engine.entries[0].id : null;
  }
  renderQueueList();
  renderDetail(true);
  updateGlobalStats();
}

async function handleDownloadFile(entryId, fileIndex) {
  const entry = engine && engine.getEntry(entryId);
  if (!entry) return;
  try {
    await engine.downloadFile(entry, fileIndex);
  } catch (err) {
    showToast(err && err.message ? err.message : String(err), 'error');
  }
}

async function handleDownloadZip(entryId) {
  const entry = engine && engine.getEntry(entryId);
  if (!entry) return;
  state.zipStatus = { entryId, percent: 0, file: '' };
  renderDetail(true);

  try {
    const zipName = await engine.downloadAllAsZip(entry, ({ percent, file }) => {
      state.zipStatus = { entryId, percent, file };
      const txt = ui.detailScroll.querySelector('[data-role="zip-text"]');
      const bar = ui.detailScroll.querySelector('[data-role="zip-bar"]');
      if (txt) txt.textContent = t('zipStarting', { pct: percent, file });
      if (bar) bar.style.width = `${percent}%`;
    });
    showToast(t('zipCompleteToast', { name: zipName }), 'success');
  } catch (err) {
    if (err.code === 'ZIP_UNAVAILABLE') showToast(t('errZipUnavailable'), 'error');
    else if (err.code === 'ZIP_NO_FILES') showToast(t('errZipNoFiles'), 'warn');
    else if (err.code === 'ZIP_TOO_LARGE') showToast(t('errZipTooLarge', { size: formatBytes(MAX_ZIP_BYTES) }), 'error');
    else showToast(t('errZipFailed', { msg: err.message || String(err) }), 'error');
  } finally {
    state.zipStatus = null;
    renderDetail(true);
  }
}

function handleAddSubmit(rawInput, displayName = '') {
  setAddError('');
  if (!engine || !engine.ready) {
    setAddError(t('errEngineUnavailable'));
    return false;
  }

  const parsed = parseTorrentInput(rawInput, engine.trackers);
  if (!parsed.ok) {
    setAddError(t(parsed.errorKey));
    return false;
  }

  if (parsed.warnings && parsed.warnings.includes('mixed-content')) {
    showToast('HTTP URL under HTTPS page may be blocked by browser mixed-content policy.', 'warn');
  }

  try {
    const entry = engine.add(parsed.source, {
      infoHash: parsed.infoHash,
      inputKind: parsed.kind,
      displayName,
    });
    state.selectedId = entry.id;
    state.activeTab = 'files';
    showToast(t('addedToast', { name: entry.name }), 'success');
    renderQueueList();
    renderDetail(true);
    updateGlobalStats();
    return true;
  } catch (err) {
    if (err.code === 'DUPLICATE_TORRENT') {
      setAddError(t('errDuplicateTorrent'));
      const dup = engine.findDuplicate(parsed.infoHash);
      if (dup) selectEntry(dup.id);
    } else {
      setAddError(t('errAddFailed', { msg: err.message || String(err) }));
    }
    return false;
  }
}

function handleLocalTorrentFile(file) {
  setAddError('');
  if (!file) return;
  if (!file.name.toLowerCase().endsWith('.torrent')) {
    setAddError(t('errNotTorrentFile'));
    return;
  }
  if (!engine || !engine.ready) {
    setAddError(t('errEngineUnavailable'));
    return;
  }
  try {
    const entry = engine.add(file, { inputKind: 'file', displayName: file.name.replace(/\.torrent$/i, '') });
    state.selectedId = entry.id;
    state.activeTab = 'files';
    showToast(t('addedToast', { name: entry.name }), 'success');
    renderQueueList();
    renderDetail(true);
    updateGlobalStats();
  } catch (err) {
    setAddError(t('errAddFailed', { msg: err.message || String(err) }));
  }
}

function handleDemoClick(demo) {
  ui.magnetInput.value = demo.magnetURI;
  const ok = handleAddSubmit(demo.magnetURI, demo.title);
  if (ok) ui.magnetInput.value = '';
}

function openTrackersModal() {
  if (!engine) return;
  ui.trackersTextarea.value = engine.trackers.join('\n');
  ui.autoSelectChk.checked = engine.autoSelect;
  ui.trackersModal.classList.remove('hidden');
}

function closeTrackersModal() {
  ui.trackersModal.classList.add('hidden');
}

function applyLanguage() {
  if (I18n) I18n.applyDom(document);
  renderDemoButtons(ui.demoRow);
  updateEngineBadge();
  renderQueueList();
  renderDetail(true);
}

function initAmbientCanvas() {
  const canvas = $('bgCanvas');
  if (!canvas) return;
  bgTopo = new AmbientTopologyCanvas(canvas, {
    getTheme: () => state.currentTheme,
    onSelectNode: handleSelectTopologyNode,
  });
}

function setupSplitter() {
  // Full-page editorial layout (no IDE vertical splitter)
}

function setupDragAndDrop() {
  window.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types).includes('Files')) return;
    e.preventDefault();
    dragDepth += 1;
    ui.dropOverlay.classList.remove('hidden');
    ui.dropMini.classList.add('drag-over');
  });
  window.addEventListener('dragover', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types).includes('Files')) return;
    e.preventDefault();
  });
  window.addEventListener('dragleave', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types).includes('Files')) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      ui.dropOverlay.classList.add('hidden');
      ui.dropMini.classList.remove('drag-over');
    }
  });
  window.addEventListener('drop', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files || e.dataTransfer.files.length === 0) return;
    e.preventDefault();
    dragDepth = 0;
    ui.dropOverlay.classList.add('hidden');
    ui.dropMini.classList.remove('drag-over');
    for (const file of e.dataTransfer.files) {
      handleLocalTorrentFile(file);
    }
  });
}

function setupNoticeBanner() {
  if (location.protocol === 'file:') {
    ui.fileProtoWarning.classList.remove('hidden');
  } else if (!isWebCryptoSupported() && ui.cryptoWarning) {
    ui.cryptoWarning.classList.remove('hidden');
  }
  let dismissed = false;
  try {
    dismissed = localStorage.getItem(NOTICE_STORAGE_KEY) === '1';
  } catch (_) {
    // ignore
  }
  if (dismissed) {
    ui.webrtcNotice.classList.add('hidden');
    ui.showNoticeBtn.classList.remove('hidden');
  }

  ui.dismissNoticeBtn.addEventListener('click', () => {
    ui.webrtcNotice.classList.add('hidden');
    ui.showNoticeBtn.classList.remove('hidden');
    try {
      localStorage.setItem(NOTICE_STORAGE_KEY, '1');
    } catch (_) {
      // ignore
    }
  });

  ui.showNoticeBtn.addEventListener('click', () => {
    ui.webrtcNotice.classList.remove('hidden');
    ui.showNoticeBtn.classList.add('hidden');
    try {
      localStorage.setItem(NOTICE_STORAGE_KEY, '0');
    } catch (_) {
      // ignore
    }
  });
}

function initEventListeners() {
  ui.themeSelect.addEventListener('change', () => applyTheme(ui.themeSelect.value));

  ui.langToggleBtn.addEventListener('click', () => {
    const next = (state.pendingLang || getLang()) === 'en' ? 'zh-Hant' : 'en';
    state.pendingLang = next;
    const runSwap = () => {
      state.pendingLang = null;
      if (I18n) I18n.setLang(next);
      applyLanguage();
    };
    if (window.EFPageTransition && typeof window.EFPageTransition.switchLang === 'function') {
      window.EFPageTransition.switchLang(next, runSwap, ui.langToggleBtn);
    } else {
      runSwap();
    }
  });

  document.querySelectorAll('.layout-switch .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => setLayout(btn.getAttribute('data-layout')));
  });

  ui.addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = handleAddSubmit(ui.magnetInput.value);
    if (ok) ui.magnetInput.value = '';
  });

  ui.magnetInput.addEventListener('input', () => {
    if (!ui.addError.classList.contains('hidden')) setAddError('');
  });

  ui.torrentFileInput.addEventListener('change', () => {
    const files = ui.torrentFileInput.files;
    if (files && files.length > 0) {
      for (const f of files) handleLocalTorrentFile(f);
    }
    ui.torrentFileInput.value = '';
  });

  ui.clearDoneBtn.addEventListener('click', () => {
    if (!engine) return;
    engine.clearDone();
    if (state.selectedId && !engine.getEntry(state.selectedId)) {
      closePreview(true);
      state.selectedId = engine.entries.length > 0 ? engine.entries[0].id : null;
    }
    renderQueueList();
    renderDetail(true);
    updateGlobalStats();
  });

  ui.openTrackersBtn.addEventListener('click', openTrackersModal);
  ui.closeTrackersModal.addEventListener('click', closeTrackersModal);
  ui.cancelTrackersBtn.addEventListener('click', closeTrackersModal);
  ui.trackersModal.addEventListener('click', (e) => {
    if (e.target === ui.trackersModal) closeTrackersModal();
  });
  if (ui.exitFocusBtn) {
    ui.exitFocusBtn.addEventListener('click', () => setGraphFocusMode(false));
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!ui.trackersModal.classList.contains('hidden')) closeTrackersModal();
      else if (document.body.classList.contains('is-graph-focus')) setGraphFocusMode(false);
    }
  });

  ui.resetTrackersBtn.addEventListener('click', () => {
    if (!engine) return;
    ui.trackersTextarea.value = DEFAULT_WSS_TRACKERS.join('\n');
    engine.resetTrackers();
    showToast(t('trackersResetToast'), 'info');
  });

  ui.saveTrackersBtn.addEventListener('click', () => {
    if (!engine) return;
    const { ignored } = engine.setTrackers(ui.trackersTextarea.value);
    engine.setAutoSelect(ui.autoSelectChk.checked);
    closeTrackersModal();
    showToast(
      ignored > 0 ? `${t('trackersSavedToast')} · ${t('modalInvalidTrackerHint')}` : t('trackersSavedToast'),
      ignored > 0 ? 'warn' : 'success',
    );
  });

  window.addEventListener('beforeunload', () => {
    if (statsTimer) clearInterval(statsTimer);
    if (bgTopo) bgTopo.destroy();
    closePreview(true);
    if (engine) engine.destroy();
  });
}

function prefillFromUrlHash() {
  const hash = (location.hash || '').slice(1).trim();
  if (!hash) return;
  try {
    const decoded = decodeURIComponent(hash);
    const check = parseTorrentInput(decoded, DEFAULT_WSS_TRACKERS);
    if (check.ok) {
      ui.magnetInput.value = decoded;
    }
  } catch (_) {
    // ignore malformed hash
  }
}

async function bootstrap() {
  // Theme init matching kmb-eta / sbc-log-viewer fallback order
  try {
    const savedTheme =
      localStorage.getItem(THEME_STORAGE_KEY) ||
      localStorage.getItem('kmb_eta_theme') ||
      localStorage.getItem('sbc_viewer_theme');
    applyTheme(savedTheme || 'endfield-dark');
  } catch (_) {
    applyTheme('endfield-dark');
  }

  initAmbientCanvas();
  setupNoticeBanner();
  setupSplitter();
  setupDragAndDrop();
  initEventListeners();
  prefillFromUrlHash();
  applyLanguage();

  engine = new TorrentEngine({
    onChange: (reason, entry, meta) => {
      updateGlobalStats();
      if (reason === 'duplicate' && meta && meta.duplicateOf) {
        if (state.preview && state.preview.entryId === meta.removedId) {
          closePreview(true);
        }
        if (state.selectedId === meta.removedId || !state.selectedId) {
          state.selectedId = meta.duplicateOf;
        }
        renderQueueList();
        renderDetail(true);
        return;
      }
      if (reason === 'metadata' || reason === 'ready' || reason === 'error' || reason === 'done' || reason === 'remove' || reason === 'clear-done' || reason === 'infoHash') {
        if (state.selectedId && !engine.getEntry(state.selectedId)) {
          if (state.preview && state.preview.entryId === state.selectedId) {
            closePreview(true);
          }
          state.selectedId = engine.entries.length > 0 ? engine.entries[0].id : null;
        }
        renderQueueList();
        if (!entry || entry.id === state.selectedId) {
          renderDetail(reason === 'metadata' || reason === 'error' || reason === 'ready' || reason === 'remove' || reason === 'clear-done');
        }
      } else if (reason === 'file-select') {
        if (entry && entry.id === state.selectedId) {
          updateDetailInPlace(entry);
        }
      }
    },
    onNotice: (level, msg) => {
      if (msg === 'DUPLICATE_TORRENT') showToast(t('errDuplicateTorrent'), 'warn');
      else showToast(msg, level);
    },
  });

  await engine.init();
  updateEngineBadge();

  if (engine.error) {
    setAddError(t('errEngineUnavailable'));
  }

  statsTimer = setInterval(() => {
    if (!document.hidden && engine && engine.entries.length > 0) {
      updateGlobalStats();
      updateQueueCardsInPlace();
      if (state.selectedId) {
        const entry = engine.getEntry(state.selectedId);
        if (entry) {
          engine.refreshPeerAddresses(entry);
          updateDetailInPlace(entry);
          syncBackgroundTopology();
          refreshFocusInspector();
        }
      }
    }
  }, 1000);
}

bootstrap();

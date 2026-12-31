/**
 * Live Topology HUD & Byte Origin Breakdown (Pure DOM, zero innerHTML).
 * The interactive orbital constellation itself renders directly on the
 * full-viewport background canvas (src/bgCanvas.js).
 */

import { formatBytes, formatSpeed } from './torrent.js?v=20261231i';

function domEl(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'textContent') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      node.setAttribute(k, String(v));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === undefined || child === null || child === false) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function truncate(str, max) {
  const s = String(str || '');
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

function inputKindLabel(kind, t) {
  switch (kind) {
    case 'magnet': return t('graphInputMagnet');
    case 'hash': return t('graphInputHash');
    case 'url': return t('graphInputUrl');
    case 'file': return t('graphInputFile');
    default: return t('graphInputMagnet');
  }
}

export function buildNodeLookup(graph, stats, t) {
  const map = new Map();
  map.set('local', {
    key: 'local',
    kind: 'local',
    title: t('graphYouLabel'),
    fullAddr: graph.localInfo.address && !/\.local$/i.test(graph.localInfo.address)
      ? `${graph.localInfo.address}${graph.localInfo.port ? `:${graph.localInfo.port}` : ''}`
      : graph.localInfo.streamMode,
    downloaded: stats.downloaded,
    dlSpeed: stats.downloadSpeed,
    ulSpeed: stats.uploadSpeed,
    sharePct: 100,
    rttMs: null,
    roleDesc: t('graphRoleLocal'),
  });
  map.set('origin', {
    key: 'origin',
    kind: 'origin',
    title: inputKindLabel(graph.inputKind, t),
    fullAddr: graph.sourceHost || graph.infoHash || graph.sourceLabel || 'LOCAL',
    downloaded: 0,
    dlSpeed: 0,
    rttMs: null,
    roleDesc: t('graphRoleOrigin'),
  });

  const sortedPeers = [...(graph.peers || [])].sort(
    (a, b) => (b.dlSpeed - a.dlSpeed) || (b.downloaded - a.downloaded),
  );
  for (const p of sortedPeers) {
    const label = p.isWebSeed
      ? (p.host || p.address || 'web seed')
      : (p.address && p.address !== 'WebRTC' && !p.isPrivateMdns
          ? `${p.address}${p.port ? `:${p.port}` : ''}`
          : `PEER ${p.shortId}`);
    map.set(`peer:${p.id}`, {
      key: `peer:${p.id}`,
      kind: p.isWebSeed ? 'webseed' : 'webrtc',
      title: truncate(label, 28),
      sub: p.isWebSeed ? 'WEB SEED' : (p.candidateType ? `${p.protocol} · ${p.candidateType.toUpperCase()}` : p.protocol),
      fullAddr: p.isWebSeed ? p.address : (p.port ? `${p.address}:${p.port}` : p.address),
      dlSpeed: p.dlSpeed,
      ulSpeed: p.ulSpeed,
      downloaded: p.downloaded,
      sharePct: p.sharePct,
      rttMs: p.rttMs,
      roleDesc: p.isWebSeed ? t('graphRoleWebSeed') : t('graphRoleWebrtc'),
    });
  }

  for (const tr of graph.trackers || []) {
    map.set(`tr:${tr.url}`, {
      key: `tr:${tr.url}`,
      kind: 'tracker',
      title: truncate(tr.host, 28),
      sub: tr.status === 'warning' ? t('trackerWarning') : 'WSS',
      fullAddr: tr.url,
      dlSpeed: 0,
      downloaded: 0,
      rttMs: null,
      status: tr.status,
      roleDesc: t('graphRoleTracker'),
    });
  }
  return map;
}

/**
 * Render the minimal transparent HUD over the full-viewport orbital canvas.
 */
export function renderSourceGraph({
  graph,
  stats,
  t,
  selectedKey,
  onSelectNode,
  compact = false,
}) {
  const wrap = domEl('div', { className: `live-topo-hud${compact ? ' is-compact' : ''}` });
  const nodeMap = buildNodeLookup(graph, stats, t);
  const activeKey = selectedKey && nodeMap.has(selectedKey) ? selectedKey : 'local';
  const sel = nodeMap.get(activeKey);

  // Unobstructed transparent stage window: the viewport canvas locks the orbital
  // constellation right into the center of this open window (zero cards covering it!).
  // Only render the spacer inside the main detail scroll (not inside the Focus Mode bar).
  if (!compact || document.body && !document.body.classList.contains('is-graph-focus')) {
    wrap.appendChild(
      domEl('div', {
        className: `topo-viewport-stage${compact ? ' is-compact' : ''}`,
        'data-role': 'topo-stage',
      }),
    );
  }

  if (!compact) {
    // Interactive roster chips synced with the live orbiting background nodes
    const roster = domEl('div', { className: 'topo-roster' });
    for (const node of nodeMap.values()) {
      if (node.key === 'origin') continue;
      if (node.kind === 'tracker' && roster.querySelectorAll('.topo-chip.is-tracker').length >= 6) continue;
      const chip = domEl(
        'button',
        {
          type: 'button',
          className: `topo-chip is-${node.kind}${node.key === activeKey ? ' is-selected' : ''}${node.status === 'warning' ? ' is-warn' : ''}`,
          onClick: () => onSelectNode && onSelectNode(node.key),
        },
        [
          domEl('span', { className: 'topo-chip-dot' }),
          domEl('span', { className: 'topo-chip-label', textContent: truncate(node.title, 24) }),
          node.dlSpeed > 0
            ? domEl('span', { className: 'topo-chip-speed', textContent: formatSpeed(node.dlSpeed) })
            : (node.sub ? domEl('span', { className: 'topo-chip-sub', textContent: node.sub }) : null),
        ],
      );
      roster.appendChild(chip);
    }
    wrap.appendChild(roster);
  }

  // Open inspector strip showing details of selected orbiting node
  const inspectorItems = [
    [t('graphInspType'), sel.kind.toUpperCase()],
    [t('graphInspAddr'), sel.fullAddr || sel.title],
  ];
  if (sel.dlSpeed > 0) {
    inspectorItems.push([t('metricDlSpeed'), formatSpeed(sel.dlSpeed)]);
  }
  if (sel.downloaded > 0) {
    const pctStr = sel.sharePct !== undefined && sel.kind !== 'local' ? ` (${sel.sharePct.toFixed(1)}%)` : '';
    inspectorItems.push([t('graphInspTransferred'), `↓ ${formatBytes(sel.downloaded)}${pctStr}`]);
  }
  if (sel.rttMs !== null && sel.rttMs !== undefined) {
    inspectorItems.push(['RTT', `${sel.rttMs} ms`]);
  }

  const inspector = domEl('div', { className: 'ig-inspector' }, [
    domEl('div', { className: 'ig-inspector-head' }, [
      domEl('span', { className: `ig-insp-tag is-${sel.kind}`, textContent: sel.title }),
      domEl('span', { className: 'ig-insp-role', textContent: sel.roleDesc }),
    ]),
    domEl(
      'div',
      { className: 'ig-inspector-grid' },
      inspectorItems.map(([k, v]) =>
        domEl('div', { className: 'ig-insp-kv' }, [
          domEl('span', { className: 'ig-insp-k', textContent: k }),
          domEl('span', { className: 'ig-insp-v', textContent: String(v) }),
        ]),
      ),
    ),
  ]);
  wrap.appendChild(inspector);

  return wrap;
}

/**
 * Compact breakdown bar showing bytes contributed by WebRTC Peers vs HTTPS Web Seeds.
 */
export function renderSourceBreakdownBar(graph, t) {
  const { webrtcBytes, webSeedBytes, webrtcCount, webSeedCount, webrtcSpeed, webSeedSpeed } = graph.totals;
  const total = webrtcBytes + webSeedBytes;
  const rtcPct = total > 0 ? (webrtcBytes / total) * 100 : 0;
  const wsPct = total > 0 ? (webSeedBytes / total) * 100 : 0;

  return domEl('div', { className: 'source-breakdown' }, [
    domEl('div', { className: 'source-breakdown-head' }, [
      domEl('span', { className: 'sb-title', textContent: t('graphBreakdownTitle') }),
      domEl('span', { className: 'sb-legend' }, [
        domEl('span', { className: 'sb-chip is-rtc', textContent: `WebRTC ${webrtcCount} · ${formatBytes(webrtcBytes)} (${rtcPct.toFixed(0)}%) · ${formatSpeed(webrtcSpeed)}` }),
        domEl('span', { className: 'sb-chip is-ws', textContent: `Web Seed ${webSeedCount} · ${formatBytes(webSeedBytes)} (${wsPct.toFixed(0)}%) · ${formatSpeed(webSeedSpeed)}` }),
      ]),
    ]),
    domEl('div', { className: 'sb-bar' }, [
      domEl('div', { className: 'sb-seg is-rtc', style: `width: ${rtcPct.toFixed(1)}%` }),
      domEl('div', { className: 'sb-seg is-ws', style: `width: ${wsPct.toFixed(1)}%` }),
    ]),
  ]);
}

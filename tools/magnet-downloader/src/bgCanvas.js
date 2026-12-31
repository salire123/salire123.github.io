/**
 * Full-Viewport Ambient & Live P2P Orbital Constellation Engine.
 *
 * - Idle state: Renders the main page's Endfield square-node constellation.
 * - Active torrent state: Transforms the ENTIRE viewport background canvas into
 *   a live orbital IP topology map:
 *     · Center: THIS BROWSER (local WebTorrent node)
 *     · Inner orbit: WebRTC Peers & HTTP Web Seeds (with live speed labels)
 *     · Outer orbit: wss:// Trackers (signaling discovery)
 *     · Straight thin lines linking nodes to center (+ subtle neighbor triangles)
 *     · Glowing square data packets flying inward along edges scaled by speed
 */

import { formatBytes, formatSpeed } from './torrent.js?v=20261231f';

function truncate(str, max) {
  const s = String(str || '');
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export class AmbientTopologyCanvas {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.options = options;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.rafId = 0;
    this.lastTs = 0;
    this.elapsed = 0;

    this.innerPhase = 0;
    this.outerPhase = 0.35;
    this.dustNodes = [];

    // Live orbital topology nodes persisted by key (prevents jumping on 1s ticks)
    this.orbitalMap = new Map(); // key -> node state
    this.packets = []; // { key, t, speed, dir: 'in'|'out', color, size }
    this.hasActiveTorrent = false;
    this.localLabel = '';
    this.localSub = '';
    this.localSpeedIn = 0;
    this.localSpeedOut = 0;
    this.selectedKey = 'local';
    this.hoveredKey = null;

    this.mouse = { x: -9999, y: -9999 };
    this._boundResize = () => this.resize();
    this._boundMove = (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    };
    this._boundLeave = () => {
      this.mouse.x = -9999;
      this.mouse.y = -9999;
      this.hoveredKey = null;
    };
    this._boundClick = (e) => this._handleCanvasClick(e);

    if (this.ctx) {
      window.addEventListener('resize', this._boundResize);
      window.addEventListener('mousemove', this._boundMove);
      window.addEventListener('mouseleave', this._boundLeave);
      window.addEventListener('click', this._boundClick);
      this.resize();
      this.lastTs = performance.now();
      this._tick(this.lastTs);
    }
  }

  _isLightTheme() {
    const th = typeof this.options.getTheme === 'function' ? this.options.getTheme() : 'endfield-dark';
    return th === 'endfield-light' || th === 'light' || th === 'warm' || th === 'ba-style';
  }

  _palette() {
    const light = this._isLightTheme();
    if (light) {
      return {
        bgHalo: '#f4f4f4',
        textPrimary: '#161616',
        textMuted: '#525252',
        accent: '#161616',
        accentLine: 'rgba(170, 148, 0, ',
        rtc: '#00539a',
        rtcLine: 'rgba(0, 83, 154, ',
        ws: '#198038',
        wsLine: 'rgba(25, 128, 56, ',
        tracker: '#525252',
        trackerLine: 'rgba(22, 22, 22, ',
        dust: 'rgba(22, 22, 22, ',
        ring: 'rgba(22, 22, 22, 0.08)',
        warn: '#da1e28',
        packetAccent: '#161616',
      };
    }
    return {
      bgHalo: '#050505',
      textPrimary: '#f4f4f4',
      textMuted: '#9ea3ab',
      accent: '#fffa00',
      accentLine: 'rgba(255, 250, 0, ',
      rtc: '#33b1ff',
      rtcLine: 'rgba(51, 177, 255, ',
      ws: '#42be65',
      wsLine: 'rgba(66, 190, 101, ',
      tracker: '#8d8d8d',
      trackerLine: 'rgba(255, 255, 255, ',
      dust: 'rgba(255, 255, 255, ',
      ring: 'rgba(255, 255, 255, 0.06)',
      warn: '#fa4d56',
      packetAccent: '#fffa00',
    };
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth || window.innerWidth;
    this.height = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const count = Math.min(54, Math.max(22, Math.floor((this.width * this.height) / 26000)));
    this.dustNodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      accent: i % 5 === 0,
    }));
  }

  /**
   * Sync real torrent graph data into persistent orbiting nodes.
   * Call with graph = null when no torrent is active/selected.
   */
  setTopology(graph, stats, selectedKey, t) {
    this.selectedKey = selectedKey || 'local';
    if (!graph) {
      this.hasActiveTorrent = false;
      this.orbitalMap.clear();
      this.packets = [];
      return;
    }

    this.hasActiveTorrent = true;
    const localAddr = graph.localInfo && graph.localInfo.address && !/\.local$/i.test(graph.localInfo.address)
      ? `${truncate(graph.localInfo.address, 20)}${graph.localInfo.port ? `:${graph.localInfo.port}` : ''}`
      : (graph.localInfo ? graph.localInfo.streamMode : 'WebTorrent');
    this.localLabel = t ? t('graphYouLabel') : 'THIS BROWSER';
    this.localSub = localAddr;
    this.localSpeedIn = stats ? Number(stats.downloadSpeed) || 0 : 0;
    this.localSpeedOut = stats ? Number(stats.uploadSpeed) || 0 : 0;

    const incoming = [];

    // Inner orbit: active data sources (WebRTC peers + HTTP web seeds, max 14 cleanly distributed)
    const peersSorted = [...(graph.peers || [])].sort(
      (a, b) => (b.dlSpeed - a.dlSpeed) || (b.downloaded - a.downloaded),
    );
    const maxPeers = 12;
    const shownPeers = peersSorted.slice(0, maxPeers);
    shownPeers.forEach((p, idx) => {
      const label = p.isWebSeed
        ? truncate(p.host || p.address || 'web seed', 20)
        : (p.address && p.address !== 'WebRTC' && !p.isPrivateMdns
            ? truncate(`${p.address}${p.port ? `:${p.port}` : ''}`, 22)
            : `PEER ${p.shortId}`);
      incoming.push({
        key: `peer:${p.id}`,
        kind: p.isWebSeed ? 'webseed' : 'webrtc',
        orbit: 'inner',
        label,
        speedText: p.dlSpeed > 0 ? formatSpeed(p.dlSpeed) : (p.downloaded > 0 ? formatBytes(p.downloaded) : ''),
        dlSpeed: p.dlSpeed || 0,
        ulSpeed: p.ulSpeed || 0,
        downloaded: p.downloaded || 0,
        status: 'active',
        slot: idx,
        slotTotal: Math.max(1, shownPeers.length),
      });
    });

    if (peersSorted.length > maxPeers) {
      const rest = peersSorted.slice(maxPeers);
      const restSpeed = rest.reduce((s, p) => s + p.dlSpeed, 0);
      const restBytes = rest.reduce((s, p) => s + p.downloaded, 0);
      incoming.push({
        key: 'peer:more',
        kind: 'webrtc',
        orbit: 'inner',
        label: `+${rest.length} ${t ? t('graphMorePeers') : 'peers'}`,
        speedText: restSpeed > 0 ? formatSpeed(restSpeed) : formatBytes(restBytes),
        dlSpeed: restSpeed,
        ulSpeed: rest.reduce((s, p) => s + p.ulSpeed, 0),
        downloaded: restBytes,
        status: 'active',
        slot: maxPeers,
        slotTotal: maxPeers + 1,
      });
    }

    // Outer orbit: wss:// trackers (max 6)
    const trackers = graph.trackers || [];
    const maxTr = 6;
    const shownTr = trackers.slice(0, maxTr);
    shownTr.forEach((tr, idx) => {
      incoming.push({
        key: `tr:${tr.url}`,
        kind: 'tracker',
        orbit: 'outer',
        label: truncate(tr.host, 22),
        speedText: tr.status === 'warning' ? (t ? t('trackerWarning') : 'WARN') : 'WSS',
        dlSpeed: 0,
        ulSpeed: 0,
        downloaded: 0,
        status: tr.status,
        slot: idx,
        slotTotal: Math.max(1, shownTr.length),
      });
    });

    const keepKeys = new Set();
    for (const item of incoming) {
      keepKeys.add(item.key);
      const existing = this.orbitalMap.get(item.key);
      const slotRatio = item.slot / Math.max(1, item.slotTotal);
      if (existing) {
        // Keep phase smooth; smoothly ease targetSlotAngle for collision-free spacing
        existing.label = item.label;
        existing.speedText = item.speedText;
        existing.dlSpeed = item.dlSpeed;
        existing.ulSpeed = item.ulSpeed;
        existing.downloaded = item.downloaded;
        existing.status = item.status;
        existing.kind = item.kind;
        existing.orbit = item.orbit;
        existing.targetSlotAngle = slotRatio * Math.PI * 2;
      } else {
        this.orbitalMap.set(item.key, {
          ...item,
          slotAngle: slotRatio * Math.PI * 2,
          targetSlotAngle: slotRatio * Math.PI * 2,
          wobblePhase: item.slot * 1.15,
          wobbleAmp: item.orbit === 'inner' ? 10 : 12,
          wobbleFreq: 0.45 + (item.slot % 3) * 0.15,
          x: this.width * 0.5,
          y: this.height * 0.5,
          spawnAccum: Math.random() * 0.5,
        });
      }
    }

    for (const key of this.orbitalMap.keys()) {
      if (!keepKeys.has(key)) this.orbitalMap.delete(key);
    }
  }

  _handleCanvasClick(e) {
    if (!this.hasActiveTorrent || typeof this.options.onSelectNode !== 'function') return;
    // Ignore clicks on buttons, inputs, links, cards, modals
    const interactive = e.target && e.target.closest && e.target.closest('button, a, input, select, textarea, label, .modal-card, .file-row, .torrent-card, .command-bar, .topbar');
    if (interactive) return;

    const hit = this._findNodeAt(e.clientX, e.clientY, 26);
    if (hit) {
      this.selectedKey = hit;
      this.options.onSelectNode(hit);
    }
  }

  _getStageRect() {
    const focus = document.body.classList.contains('is-graph-focus');
    if (focus) {
      return { cx: this.width * 0.5, cy: this.height * 0.48, w: this.width, h: this.height, isWindow: false };
    }
    const stage = document.querySelector('[data-role="topo-stage"]');
    if (stage) {
      const r = stage.getBoundingClientRect();
      if (r.width > 120 && r.height > 120) {
        return {
          cx: r.left + r.width * 0.5,
          cy: r.top + r.height * 0.5,
          w: r.width,
          h: r.height,
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
          isWindow: true,
        };
      }
    }
    return null;
  }

  _centerY() {
    const sr = this._getStageRect();
    return sr ? sr.cy : this.height * 0.5;
  }

  _findNodeAt(mx, my, maxDist = 24) {
    if (!this.hasActiveTorrent) return null;
    const sr = this._getStageRect();
    if (!sr) return null;
    if (Math.hypot(mx - sr.cx, my - sr.cy) < maxDist + 10) return 'local';

    let best = null;
    let bestD = maxDist;
    for (const n of this.orbitalMap.values()) {
      const d = Math.hypot(mx - n.x, my - n.y);
      if (d < bestD) {
        bestD = d;
        best = n.key;
      }
    }
    return best;
  }

  _tick(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    if (!this.reducedMotion) this.elapsed += dt;

    if (!document.documentElement.classList.contains('ef-tx-busy')) {
      this._draw(dt);
    }

    this.rafId = window.requestAnimationFrame((nextTs) => this._tick(nextTs));
  }

  _draw(dt) {
    const ctx = this.ctx;
    if (!ctx) return;
    const pal = this._palette();
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // 1. Always render subtle background dust constellation (dimmer when live P2P orbit is active)
    const dustFade = this.hasActiveTorrent ? 0.45 : 1.0;
    this._drawDust(ctx, pal, w, h, dustFade);

    if (!this.hasActiveTorrent) {
      // Idle radar arc matching main page hero canvas
      ctx.strokeStyle = pal.ring;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(w * 0.78, h * 0.36, Math.min(w, h) * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    // 2. Live P2P Orbital Constellation anchored cleanly inside the unobstructed stage window!
    const stage = this._getStageRect();
    if (!stage) {
      // Inline graph collapsed (and not in focus mode): keep subtle ambient dust only so nothing collides behind cards
      return;
    }

    const cx = stage.cx;
    const cy = stage.cy;
    const focus = document.body.classList.contains('is-graph-focus');
    const rInner = stage.isWindow
      ? Math.max(82, Math.min(stage.h * 0.31, stage.w * 0.16))
      : Math.max(125, Math.min(stage.w, stage.h) * 0.27);
    const rOuter = stage.isWindow
      ? Math.max(132, Math.min(stage.h * 0.44, stage.w * 0.25))
      : Math.max(210, Math.min(stage.w, stage.h) * 0.43);
    // Stretch horizontally inside wide stage windows so labels never overlap vertically
    const xStretch = stage.isWindow
      ? Math.min(2.35, Math.max(1.2, (stage.w * 0.36) / Math.max(1, rOuter)))
      : Math.min(1.48, Math.max(1.0, (w / Math.max(1, h)) * 0.85));

    // Clip neatly to the open stage rectangle when inline (prevents drawing over cards above/below!)
    ctx.save();
    if (stage.isWindow) {
      ctx.beginPath();
      ctx.rect(stage.left, stage.top, stage.w, stage.h);
      ctx.clip();
    }

    // Faint orbital rings (echoing Image 2's radar arc)
    ctx.save();
    ctx.strokeStyle = pal.ring;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 7]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rInner * xStretch, rInner, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rOuter * xStretch, rOuter, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const nodes = Array.from(this.orbitalMap.values());

    // Advance cohesive orbital rings (same direction per ring -> zero node/label overlap!)
    const anyInnerHovered = nodes.some((n) => n.orbit === 'inner' && this.hoveredKey === n.key);
    const anyOuterHovered = nodes.some((n) => n.orbit === 'outer' && this.hoveredKey === n.key);
    if (!this.reducedMotion) {
      if (!anyInnerHovered) this.innerPhase += 0.042 * dt;
      if (!anyOuterHovered) this.outerPhase -= 0.022 * dt;
    }

    // Update orbital positions with smooth angular easing
    for (const n of nodes) {
      let diff = n.targetSlotAngle - n.slotAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      n.slotAngle += diff * Math.min(1, dt * 3.5);

      const angle = n.slotAngle + (n.orbit === 'inner' ? this.innerPhase : this.outerPhase);
      const baseR = n.orbit === 'inner' ? rInner : rOuter;
      const wobble = Math.sin(this.elapsed * n.wobbleFreq + n.wobblePhase) * n.wobbleAmp;
      const r = baseR + wobble;
      n.x = cx + Math.cos(angle) * r * xStretch;
      n.y = cy + Math.sin(angle) * r;
    }

    // Hover detection
    this.hoveredKey = this._findNodeAt(this.mouse.x, this.mouse.y, 26);

    // 3. Draw faint neighbor constellation lines (creates Image 2's triangle look!)
    const innerNodes = nodes.filter((n) => n.orbit === 'inner');
    for (let i = 0; i < innerNodes.length; i += 1) {
      const a = innerNodes[i];
      for (let j = i + 1; j < innerNodes.length; j += 1) {
        const b = innerNodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < Math.min(260, rInner * 1.45)) {
          const alpha = (1 - dist / Math.min(260, rInner * 1.45)) * 0.14;
          ctx.strokeStyle = `${pal.accentLine}${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // 4. Draw primary straight lines from every orbital node -> Center (THIS BROWSER)
    for (const n of nodes) {
      const isActive = n.dlSpeed > 0 || n.ulSpeed > 0;
      const isSel = this.selectedKey === n.key || this.hoveredKey === n.key;

      ctx.beginPath();
      if (n.kind === 'tracker') {
        ctx.setLineDash([3, 6]);
        ctx.strokeStyle = n.status === 'warning'
          ? 'rgba(250, 77, 86, 0.45)'
          : (isSel ? `${pal.accentLine}0.75)` : `${pal.trackerLine}0.16)`);
        ctx.lineWidth = isSel ? 1.25 : 0.8;
      } else if (n.kind === 'webseed') {
        ctx.setLineDash([]);
        ctx.strokeStyle = isSel ? `${pal.accentLine}0.9)` : `${pal.wsLine}${isActive ? 0.65 : 0.25})`;
        ctx.lineWidth = isActive ? Math.min(2.2, 1.0 + Math.log10(n.dlSpeed / 1024 + 1) * 0.4) : 0.9;
      } else {
        ctx.setLineDash([]);
        ctx.strokeStyle = isSel ? `${pal.accentLine}0.9)` : (isActive ? `${pal.accentLine}0.48)` : `${pal.rtcLine}0.26)`);
        ctx.lineWidth = isActive ? Math.min(2.0, 0.95 + Math.log10(n.dlSpeed / 1024 + 1) * 0.35) : 0.85;
      }
      ctx.moveTo(n.x, n.y);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Spawn flying data packets along active edges (speed & density scale with dlSpeed!)
      if (!this.reducedMotion && n.dlSpeed > 0) {
        const rate = Math.min(4.2, 0.45 + Math.log10(n.dlSpeed / 1024 + 1) * 1.15); // packets/sec
        n.spawnAccum += dt * rate;
        while (n.spawnAccum >= 1) {
          n.spawnAccum -= 1;
          this.packets.push({
            key: n.key,
            t: 0,
            speed: Math.min(1.8, 0.38 + Math.log10(n.dlSpeed / 1024 + 1) * 0.35),
            dir: 'in',
            color: n.kind === 'webseed' ? pal.ws : pal.packetAccent,
            size: n.dlSpeed > 512 * 1024 ? 4.5 : 3.5,
          });
        }
      }
      if (!this.reducedMotion && n.ulSpeed > 1024) {
        if (Math.random() < dt * 0.8) {
          this.packets.push({
            key: n.key,
            t: 0,
            speed: 0.65,
            dir: 'out',
            color: pal.rtc,
            size: 2.8,
          });
        }
      }
    }

    // 5. Update & draw flying square data packets!
    for (let i = this.packets.length - 1; i >= 0; i -= 1) {
      const pk = this.packets[i];
      pk.t += pk.speed * dt;
      if (pk.t >= 1) {
        this.packets.splice(i, 1);
        continue;
      }
      const node = this.orbitalMap.get(pk.key);
      if (!node) {
        this.packets.splice(i, 1);
        continue;
      }
      const u = pk.dir === 'in' ? pk.t : 1 - pk.t;
      const px = node.x + (cx - node.x) * u;
      const py = node.y + (cy - node.y) * u;
      const half = pk.size / 2;

      // Subtle tail trail
      const uPrev = Math.max(0, Math.min(1, pk.dir === 'in' ? pk.t - 0.045 : 1 - (pk.t - 0.045)));
      const tx = node.x + (cx - node.x) * uPrev;
      const ty = node.y + (cy - node.y) * uPrev;
      ctx.strokeStyle = pk.color;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.fillStyle = pk.color;
      ctx.fillRect(px - half, py - half, pk.size, pk.size);
    }

    // Cap packet count for guaranteed smooth 60fps
    if (this.packets.length > 140) {
      this.packets.splice(0, this.packets.length - 140);
    }

    // 6. Mouse interaction line to nearest hovered node
    if (this.hoveredKey) {
      const hn = this.hoveredKey === 'local' ? { x: cx, y: cy } : this.orbitalMap.get(this.hoveredKey);
      if (hn) {
        ctx.strokeStyle = `${pal.accentLine}0.42)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(this.mouse.x, this.mouse.y);
        ctx.lineTo(hn.x, hn.y);
        ctx.stroke();
      }
    }

    // 7. Draw orbital square nodes + crisp minimal inline labels
    ctx.font = '600 10.5px "IBM Plex Mono", monospace';
    ctx.textBaseline = 'middle';

    const labelScale = focus ? 1.0 : 0.96;
    for (const n of nodes) {
      const isSel = this.selectedKey === n.key || this.hoveredKey === n.key;
      const dotSize = n.kind === 'tracker' ? (isSel ? 7 : 5) : (n.dlSpeed > 0 ? 7.5 : 6);
      const half = dotSize / 2;

      if (isSel) {
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1;
        ctx.strokeRect(n.x - half - 4, n.y - half - 4, dotSize + 8, dotSize + 8);
      }

      ctx.fillStyle = n.status === 'warning'
        ? pal.warn
        : n.kind === 'webseed'
          ? pal.ws
          : n.kind === 'tracker'
            ? (isSel ? pal.accent : pal.tracker)
            : (n.dlSpeed > 0 ? pal.accent : pal.rtc);
      ctx.fillRect(n.x - half, n.y - half, dotSize, dotSize);

      // Minimal label positioned radially outward so lines never cross text
      const onRight = n.x >= cx;
      const lx = n.x + (onRight ? half + 9 : -(half + 9));
      ctx.textAlign = onRight ? 'left' : 'right';

      const titleAlpha = (n.kind === 'tracker' && !isSel ? 0.62 : 0.96) * (isSel ? 1.0 : labelScale);
      ctx.globalAlpha = titleAlpha;
      ctx.fillStyle = n.kind === 'tracker' && !isSel ? pal.textMuted : pal.textPrimary;
      ctx.fillText(n.label, lx, n.y - (n.speedText ? 5 : 0));

      if (n.speedText) {
        ctx.font = '500 9.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = n.kind === 'webseed'
          ? pal.ws
          : n.kind === 'tracker'
            ? pal.textMuted
            : (n.dlSpeed > 0 ? pal.accent : pal.rtc);
        ctx.fillText(n.speedText, lx, n.y + 7);
        ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      }
      ctx.globalAlpha = 1;
    }

    // 8. Draw Center Node: THIS BROWSER
    const isCenterSel = this.selectedKey === 'local' || this.hoveredKey === 'local';
    const pulse = 1 + Math.sin(this.elapsed * 2.4) * 0.18;

    ctx.strokeStyle = `${pal.accentLine}${isCenterSel ? 0.65 : 0.3})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 10 * pulse, cy - 10 * pulse, 20 * pulse, 20 * pulse);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(cx - 5, cy - 5, 10, 10);

    // Center label below dot
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = pal.bgHalo;
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    ctx.strokeText(this.localLabel, cx, cy + 20);
    ctx.fillStyle = pal.textPrimary;
    ctx.fillText(this.localLabel, cx, cy + 20);

    ctx.font = '500 9.5px "IBM Plex Mono", monospace';
    const subLine = `${this.localSub}  ·  ↓ ${formatSpeed(this.localSpeedIn)}`;
    ctx.strokeText(subLine, cx, cy + 33);
    ctx.fillStyle = pal.accent;
    ctx.fillText(subLine, cx, cy + 33);

    // Restore stage clip
    ctx.restore();
  }

  _drawDust(ctx, pal, w, h, alphaScale) {
    const nodes = this.dustNodes;
    for (let i = 0; i < nodes.length; i += 1) {
      const n = nodes[i];
      if (!this.reducedMotion) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
      }

      for (let j = i + 1; j < nodes.length; j += 1) {
        const m = nodes[j];
        const dist = Math.hypot(n.x - m.x, n.y - m.y);
        if (dist < 150) {
          const a = (1 - dist / 150) * 0.17 * alphaScale;
          ctx.strokeStyle = n.accent || m.accent
            ? `${pal.accentLine}${(a * 1.15).toFixed(3)})`
            : `${pal.dust}${a.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(m.x, m.y);
          ctx.stroke();
        }
      }

      if (!this.hasActiveTorrent) {
        const md = Math.hypot(n.x - this.mouse.x, n.y - this.mouse.y);
        if (md < 185) {
          ctx.strokeStyle = `${pal.accentLine}${((1 - md / 185) * 0.34).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(this.mouse.x, this.mouse.y);
          ctx.stroke();
        }
      }

      ctx.fillStyle = n.accent
        ? `${pal.accentLine}${(0.85 * alphaScale).toFixed(3)})`
        : `${pal.dust}${(0.5 * alphaScale).toFixed(3)})`;
      ctx.fillRect(n.x - 1.5, n.y - 1.5, n.accent ? 4 : 3, n.accent ? 4 : 3);
    }
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._boundResize);
    window.removeEventListener('mousemove', this._boundMove);
    window.removeEventListener('mouseleave', this._boundLeave);
    window.removeEventListener('click', this._boundClick);
  }
}

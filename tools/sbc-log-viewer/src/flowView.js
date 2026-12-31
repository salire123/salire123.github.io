(function (root) {
  'use strict';

  function t(key, vars) {
    return root.SbcI18n ? root.SbcI18n.t(key, vars) : key;
  }

  function eventLabel(ev) {
    return ev && ev.labelKey ? t(ev.labelKey) : (ev ? ev.label : '');
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDelta(prevMs, currMs) {
    if (prevMs === null || currMs === null) return '';
    const diff = currMs - prevMs;
    if (diff < 0) return '';
    if (diff < 1000) return `+${diff}ms`;
    return `+${(diff / 1000).toFixed(2)}s`;
  }

  function getMsgColor(msg) {
    if (msg.isTrunk) {
      if (/Disconnect|RELEASE/i.test(msg.trunkEvent || '')) return '#ff832b';
      return '#08bdba';
    }
    if (msg.isRequest) {
      if (msg.method === 'INVITE') return '#33b1ff';
      if (msg.method === 'ACK') return '#78a9ff';
      if (msg.method === 'BYE' || msg.method === 'CANCEL') return '#be95ff';
      return '#82cfff';
    }
    if (msg.statusCode >= 200 && msg.statusCode < 300) return '#42be65';
    if (msg.statusCode >= 100 && msg.statusCode < 200) return '#fffa00';
    if (msg.statusCode >= 300 && msg.statusCode < 400) return '#f1c21b';
    return '#fa4d56';
  }

  function buildColumns(session, mergeIpCols) {
    const sbcCol = {
      key: '__SBC__',
      ip: session.host || 'SBC',
      sub: session.logVendor === 'ribbon' ? 'Ribbon SBC' : 'AudioCodes SBC',
      isSbc: true,
    };

    const msgs = session.flowMessages || session.sipMessages || [];
    if (msgs.length === 0) {
      return { columns: [sbcCol], getPeerKey: () => '__SBC__' };
    }

    const peerKeyFn = (m) => {
      if (m.isTrunk) return m.remoteAddr;
      if (mergeIpCols) {
        const ipOnly = (m.remoteAddr || '').split(':')[0];
        return `${ipOnly}|${m.sipInterfaceName}`;
      }
      return `${m.remoteAddr}|${m.sipInterfaceName}|${m.transport}`;
    };

    const leftCols = [];
    const rightCols = [];
    const seen = new Set();

    const first = msgs[0];
    if (first.direction === 'in') {
      const k = peerKeyFn(first);
      seen.add(k);
      leftCols.push({
        key: k,
        ip: first.isTrunk ? first.remoteAddr : (mergeIpCols ? first.remoteAddr.split(':')[0] : first.remoteAddr),
        sub: `${first.sipInterfaceName} (${first.transport})`,
        isSbc: false,
        isTrunk: Boolean(first.isTrunk),
      });
    }

    for (const m of msgs) {
      const k = peerKeyFn(m);
      if (!seen.has(k)) {
        seen.add(k);
        rightCols.push({
          key: k,
          ip: m.isTrunk ? m.remoteAddr : (mergeIpCols ? m.remoteAddr.split(':')[0] : m.remoteAddr),
          sub: `${m.sipInterfaceName} (${m.transport})`,
          isSbc: false,
          isTrunk: Boolean(m.isTrunk),
        });
      }
    }

    return {
      columns: [...leftCols, sbcCol, ...rightCols],
      getPeerKey: peerKeyFn,
    };
  }

  function renderLadder(container, session, options) {
    const { selectedMsgId, mergeIpCols, showInlineEvents, onSelectMsg, onSelectEvent } = options;

    if (!session) {
      container.innerHTML = `
        <div class="empty-state">
          <p class="muted-text">${escapeHtml(t('ladderEmpty'))}</p>
        </div>`;
      return;
    }

    const { columns, getPeerKey } = buildColumns(session, mergeIpCols);
    const colIndexMap = new Map();
    columns.forEach((c, idx) => colIndexMap.set(c.key, idx));
    const sbcIdx = colIndexMap.get('__SBC__');
    const colCount = columns.length;

    // Build timeline items: SIP + Trunk messages + optional key internal events
    const flowMsgs = session.flowMessages || session.sipMessages || [];
    const timeline = [];
    for (const msg of flowMsgs) {
      timeline.push({
        kind: 'sip',
        line: msg.startLine,
        time: msg.timestamp,
        timeMs: msg.timestampMs,
        msg,
      });
    }
    if (showInlineEvents) {
      const importantTypes = new Set(['route', 'trunk', 'route-fail', 'manip', 'warn']);
      for (const ev of session.events) {
        if (importantTypes.has(ev.type)) {
          timeline.push({
            kind: 'event',
            line: ev.lineIndex,
            time: ev.time,
            timeMs: null,
            ev,
          });
        }
      }
    }
    timeline.sort((a, b) => a.line - b.line);

    const headerHtml = columns
      .map(
        (c) => `
      <div class="seq-participant-head">
        <div class="participant-box ${c.isSbc ? 'is-sbc' : ''} ${c.isTrunk ? 'is-trunk' : ''}">
          <div class="participant-ip">${escapeHtml(c.ip)}</div>
          <div class="participant-sub">${escapeHtml(c.sub)}</div>
        </div>
      </div>`
      )
      .join('');

    const lifelinesHtml = columns
      .map(
        () => `
      <div class="seq-lifeline-col"><div class="seq-lifeline-bar"></div></div>`
      )
      .join('');

    let prevSipMs = null;
    const rowsHtml = timeline
      .map((item, idx) => {
        if (item.kind === 'event') {
          const sbcCenterPct = ((sbcIdx + 0.5) / colCount) * 100;
          const isWarn = item.ev.level === 'warn';
          return `
            <div class="seq-row event-row" data-ev-line="${item.ev.lineIndex}">
              <div class="seq-time-cell">
                <span>${escapeHtml(item.time)}</span>
              </div>
              <div class="seq-arrow-area">
                <div class="seq-event-pill ${isWarn ? 'warn' : ''}" style="left:${sbcCenterPct}%" title="${escapeHtml(item.ev.detail)}">
                  <svg class="ibm-icon" viewBox="0 0 32 32" width="12" height="12" fill="currentColor" aria-hidden="true" focusable="false"><path d="M27,16.76c0-.25,0-.5,0-.76s0-.51,0-.77l1.92-1.68A2,2,0,0,0,29.3,11L26.94,7a2,2,0,0,0-1.73-1,2,2,0,0,0-.64.1l-2.43.82a11.35,11.35,0,0,0-1.31-.75l-.51-2.52a2,2,0,0,0-2-1.61H13.64a2,2,0,0,0-2,1.61l-.51,2.52a11.48,11.48,0,0,0-1.32.75L7.43,6.06A2,2,0,0,0,6.79,6,2,2,0,0,0,5.06,7L2.7,11a2,2,0,0,0,.41,2.51L5,15.24c0,.25,0,.5,0,.76s0,.51,0,.77L3.11,18.45A2,2,0,0,0,2.7,21L5.06,25a2,2,0,0,0,1.73,1,2,2,0,0,0,.64-.1l2.43-.82a11.35,11.35,0,0,0,1.31.75l.51,2.52a2,2,0,0,0,2,1.61h4.72a2,2,0,0,0,2-1.61l.51-2.52a11.48,11.48,0,0,0,1.32-.75l2.42.82a2,2,0,0,0,.64.1,2,2,0,0,0,1.73-1L29.3,21a2,2,0,0,0-.41-2.51ZM25.21,24l-3.43-1.16a8.86,8.86,0,0,1-2.71,1.57L18.36,28H13.64l-.71-3.55a9.36,9.36,0,0,1-2.7-1.57L6.79,24,4.43,20l2.72-2.4a8.9,8.9,0,0,1,0-3.13L4.43,12,6.79,8l3.43,1.16a8.86,8.86,0,0,1,2.71-1.57L13.64,4h4.72l.71,3.55a9.36,9.36,0,0,1,2.7,1.57L25.21,8,27.57,12l-2.72,2.4a8.9,8.9,0,0,1,0,3.13L27.57,20Z"/><path d="M16,22a6,6,0,1,1,6-6A5.94,5.94,0,0,1,16,22Zm0-10a3.91,3.91,0,0,0-4,4,3.91,3.91,0,0,0,4,4,3.91,3.91,0,0,0,4-4A3.91,3.91,0,0,0,16,12Z"/></svg>
                  <span>${escapeHtml(eventLabel(item.ev))}: ${escapeHtml(item.ev.detail)}</span>
                </div>
              </div>
            </div>`;
        }

        const msg = item.msg;
        const delta = formatDelta(prevSipMs, msg.timestampMs);
        if (msg.timestampMs !== null) prevSipMs = msg.timestampMs;

        const peerIdx = colIndexMap.get(getPeerKey(msg));
        const fromIdx = msg.direction === 'in' ? peerIdx : sbcIdx;
        const toIdx = msg.direction === 'in' ? sbcIdx : peerIdx;

        const fromPct = ((fromIdx + 0.5) / colCount) * 100;
        const toPct = ((toIdx + 0.5) / colCount) * 100;
        const leftPct = Math.min(fromPct, toPct);
        const widthPct = Math.max(Math.abs(toPct - fromPct), 2);
        const goingRight = toPct >= fromPct;

        const color = getMsgColor(msg);
        const isSelected = msg.id === selectedMsgId;
        const portTag = !msg.isTrunk && mergeIpCols && msg.remoteAddr.includes(':')
          ? `:${msg.remoteAddr.split(':')[1]}`
          : '';

        const arrowLine = goingRight
          ? `<line x1="0%" y1="22" x2="100%" y2="22" stroke="${color}" stroke-width="2" />
             <polygon points="100,22 92,17 92,27" fill="${color}" style="transform-box:fill-box" />`
          : `<line x1="0%" y1="22" x2="100%" y2="22" stroke="${color}" stroke-width="2" />`;

        // Use SVG with viewBox 0 0 100 36 preserveAspectRatio="none" for line, and CSS triangle for crisp arrowhead!
        const arrowHeadCss = goingRight
          ? `right: 0; border-left: 8px solid ${color}; border-top: 5px solid transparent; border-bottom: 5px solid transparent;`
          : `left: 0; border-right: 8px solid ${color}; border-top: 5px solid transparent; border-bottom: 5px solid transparent;`;

        return `
          <div class="seq-row ${isSelected ? 'selected' : ''}" data-msg-id="${msg.id}">
            <div class="seq-time-cell">
              <span>${escapeHtml(msg.timestamp)}</span>
              <span class="seq-delta">${escapeHtml(delta)}</span>
            </div>
            <div class="seq-arrow-area">
              <div style="position:absolute; left:${leftPct}%; width:${widthPct}%; top:0; bottom:0;">
                <div style="position:absolute; top:3px; left:6px; right:6px; text-align:center; font-family:var(--font-mono); font-size:11px; font-weight:700; color:${color}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${escapeHtml(msg.summaryLabel)}${portTag ? ` <span style="opacity:.65;font-weight:400">${escapeHtml(portTag)}</span>` : ''}
                </div>
                <div style="position:absolute; top:23px; left:${goingRight ? 0 : 7}px; right:${goingRight ? 7 : 0}px; height:2px; background:${color};"></div>
                <div style="position:absolute; top:19px; width:0; height:0; ${arrowHeadCss}"></div>
              </div>
            </div>
          </div>`;
      })
      .join('');

    const isCompact = typeof window !== 'undefined' && window.innerWidth <= 768;
    const minWidth = (isCompact ? 84 : 116) + colCount * (isCompact ? 120 : 165);
    container.innerHTML = `
      <div class="seq-wrapper" style="width:100%; min-width:${minWidth}px;">
        <div class="seq-header">
          <div class="seq-time-col">${escapeHtml(t('seqTimeCol'))}</div>
          ${headerHtml}
        </div>
        <div class="seq-body">
          <div class="seq-lifelines">${lifelinesHtml}</div>
          ${rowsHtml || `<div class="empty-state"><p class="muted-text">${escapeHtml(t('seqEmptyMsgs'))}</p></div>`}
        </div>
      </div>`;

    container.querySelectorAll('.seq-row[data-msg-id]').forEach((el) => {
      el.addEventListener('click', () => {
        const msgId = el.getAttribute('data-msg-id');
        if (onSelectMsg) onSelectMsg(msgId);
      });
    });

    container.querySelectorAll('.seq-row[data-ev-line]').forEach((el) => {
      el.addEventListener('click', () => {
        const line = Number(el.getAttribute('data-ev-line'));
        if (onSelectEvent) onSelectEvent(line);
      });
    });
  }

  function renderTrunkDetail(msg) {
    const dirText = msg.direction === 'out'
      ? t('trunkDirOut', { remote: msg.remoteAddr, ifName: msg.sipInterfaceName, transport: msg.transport })
      : t('trunkDirIn', { remote: msg.remoteAddr, ifName: msg.sipInterfaceName, transport: msg.transport });

    return `
      <div class="detail-banner">
        <div>
          <div class="detail-startline" style="color:${getMsgColor(msg)}">PSTN / Trunk: ${escapeHtml(msg.summaryLabel)}</div>
          <div class="muted-text" style="margin-top:3px;">${escapeHtml(msg.timestamp)} · ${escapeHtml(dirText)} · ${escapeHtml(t('rawLineSingle', { line: msg.startLine + 1 }))}</div>
        </div>
      </div>
      <div class="detail-grid">
        <div class="card">
          <div class="card-title">${escapeHtml(t('trunkCardTitle'))}</div>
          <table class="kv-table">
            <tr><th>${escapeHtml(t('trunkEventLabel'))}</th><td>${escapeHtml(msg.trunkEvent)}</td></tr>
            <tr><th>${escapeHtml(t('trunkChannelLabel'))}</th><td>Trunk ${escapeHtml(msg.trunkId)} · BChannel ${escapeHtml(msg.bChannel || '-')}${msg.trunkGroupId ? ` · TrunkGroup ${escapeHtml(msg.trunkGroupId)}` : ''}</td></tr>
            <tr><th>${escapeHtml(t('trunkPartiesLabel'))}</th><td>${escapeHtml(msg.srcPn || '-')} → ${escapeHtml(msg.dstPn || '-')}</td></tr>
            <tr><th>${escapeHtml(t('trunkCauseLabel'))}</th><td>${escapeHtml(msg.cause || msg.retCause || msg.reason || '-')}</td></tr>
          </table>
        </div>
        <div class="card">
          <div class="card-title">${escapeHtml(t('rawLogLineTitle'))}</div>
          <pre class="raw-sip-pre">${escapeHtml(msg.rawText)}</pre>
        </div>
      </div>`;
  }

  function renderSipTab(msg) {
    if (!msg) {
      return `<div class="empty-state"><p class="muted-text">${escapeHtml(t('detailSelectPrompt'))}</p></div>`;
    }
    if (msg.isTrunk) {
      return renderTrunkDetail(msg);
    }

    const dirText = msg.direction === 'in'
      ? t('sipDirIn', { remote: msg.remoteAddr, ifId: msg.sipInterfaceId, ifName: msg.sipInterfaceName, transport: msg.transport })
      : t('sipDirOut', { remote: msg.remoteAddr, ifId: msg.sipInterfaceId, ifName: msg.sipInterfaceName, transport: msg.transport });

    const headerRows = msg.headers
      .map((h) => `<tr><th>${escapeHtml(h.name)}</th><td>${escapeHtml(h.value)}</td></tr>`)
      .join('');

    let sdpHtml = '';
    if (msg.sdp) {
      const mediaCards = msg.sdp.media
        .map((m) => {
          const codecs = m.codecs
            .map((c) => `<span class="codec-chip">${escapeHtml(c.pt)}: ${escapeHtml(c.name)}${c.fmtp ? ` (${escapeHtml(c.fmtp)})` : ''}</span>`)
            .join('');
          return `
            <div class="card">
              <div class="card-title">${escapeHtml(t('mediaStreamTitle', { type: m.type.toUpperCase() }))}</div>
              <table class="kv-table">
                <tr><th>${escapeHtml(t('mediaAddrLabel'))}</th><td>${escapeHtml(m.connectionIp || msg.sdp.connectionIp)}:${escapeHtml(m.port)}</td></tr>
                <tr><th>${escapeHtml(t('mediaProtoLabel'))}</th><td>${escapeHtml(m.proto)} ${m.direction ? `(${escapeHtml(m.direction)})` : ''}</td></tr>
                <tr><th>${escapeHtml(t('mediaCodecLabel'))}</th><td>${codecs || '-'}</td></tr>
              </table>
            </div>`;
        })
        .join('');

      const secInfo = msg.sdp.crypto.length > 0 || msg.sdp.iceUfrag
        ? `<div class="card">
            <div class="card-title">${escapeHtml(t('secInfoTitle'))}</div>
            <table class="kv-table">
              <tr><th>ICE</th><td>${msg.sdp.iceLite ? 'ice-lite · ' : ''}ufrag=${escapeHtml(msg.sdp.iceUfrag || '-')} · ${escapeHtml(t('iceCandidates', { n: msg.sdp.candidatesCount }))}</td></tr>
              <tr><th>SRTP Crypto</th><td>${msg.sdp.crypto.map((c) => escapeHtml(c)).join('<br/>') || '-'}</td></tr>
            </table>
          </div>`
        : '';

      sdpHtml = `<div class="detail-grid">${mediaCards}${secInfo}</div>`;
    }

    return `
      <div class="detail-banner">
        <div>
          <div class="detail-startline" style="color:${getMsgColor(msg)}">${escapeHtml(msg.firstLine)}</div>
          <div class="muted-text" style="margin-top:3px;">${escapeHtml(msg.timestamp)} · ${escapeHtml(dirText)} · ${escapeHtml(t('rawLineRange', { start: msg.startLine + 1, end: msg.endLine + 1 }))}</div>
        </div>
      </div>
      ${sdpHtml}
      <div class="detail-grid">
        <div class="card">
          <div class="card-title">SIP Headers (${msg.headers.length})</div>
          <table class="kv-table">${headerRows}</table>
        </div>
        <div class="card">
          <div class="card-title">${escapeHtml(t('sipRawTitle'))}</div>
          <pre class="raw-sip-pre">${escapeHtml(msg.rawText)}</pre>
        </div>
      </div>`;
  }

  function renderCdrTab(session) {
    if (!session) return `<div class="empty-state"><p class="muted-text">${escapeHtml(t('noSessionSelected'))}</p></div>`;

    if (session.cdrs.length === 0 && session.mediaReports.length === 0) {
      return `<div class="empty-state"><p class="muted-text">${escapeHtml(t('noCdrRecords'))}</p></div>`;
    }

    const cdrHtml = session.cdrs
      .map((c, idx) => {
        const trunkRow = (c.Trunk || c.TrunkGroup || c.BChannel)
          ? `<tr><th>${escapeHtml(t('cdrTrunkLabel'))}</th><td>Trunk ${escapeHtml(c.Trunk || '0')} · BChannel ${escapeHtml(c.BChannel || '-')} · TrunkGroup ${escapeHtml(c.TrunkGroup || '-')} (${escapeHtml(c.EPTyp || 'ISDN')})</td></tr>`
          : `<tr><th>${escapeHtml(t('cdrIpGroupLabel'))}</th><td>${escapeHtml(c.IPGroup || '-')} / ${escapeHtml(c.SIPInterfaceId || '-')}</td></tr>`;
        const gwMediaRow = c.isGatewayCdr && c.Coder
          ? `<tr><th>${escapeHtml(t('cdrGwMediaLabel'))}</th><td>${escapeHtml(c.Coder)} (${escapeHtml(c.Intrv)}ms) · ${escapeHtml(c.LocalRtpIp)}:${escapeHtml(c.LocalRtpPort)} ↔ ${escapeHtml(c.RemoteRtpIp)}:${escapeHtml(c.RemoteRtpPort)} · In/Out ${escapeHtml(c.InPackets)}/${escapeHtml(c.OutPackets)}</td></tr>`
          : '';
        const cardTitle = c.isGatewayCdr
          ? t('cdrCardGwTitle', { leg: c.LegId || String(idx + 1), orig: c.Orig || '-' })
          : t('cdrCardTitle', { leg: c.LegId || String(idx + 1), orig: c.Orig || '-' });
        return `
        <div class="card">
          <div class="card-title">${escapeHtml(cardTitle)}</div>
          <table class="kv-table">
            <tr><th>Call-ID</th><td>${escapeHtml(c.SIPCallId)}</td></tr>
            <tr><th>${escapeHtml(t('cdrSrcDstLabel'))}</th><td>${escapeHtml(c.SourceIp)}:${escapeHtml(c.SourcePort || '-')} → ${escapeHtml(c.DestIp)}:${escapeHtml(c.DestPort || '-')} (${escapeHtml(c.TransportType || c.EPTyp || '-')})</td></tr>
            <tr><th>${escapeHtml(t('cdrPartiesLabel'))}</th><td>${escapeHtml(c.Caller || '-')} / ${escapeHtml(c.DstURI || '-')}</td></tr>
            ${trunkRow}
            ${gwMediaRow}
            <tr><th>${escapeHtml(t('cdrSetupConnLabel'))}</th><td>${escapeHtml(c.SetupTime || '-')} / ${escapeHtml(c.ConnectTime || t('cdrNotConnected'))}</td></tr>
            <tr><th>${escapeHtml(t('cdrRelDurLabel'))}</th><td>${escapeHtml(c.ReleaseTime || '-')} · <strong>${escapeHtml(t('cdrDurationSec', { sec: c.Duration }))}</strong></td></tr>
            <tr><th>${escapeHtml(t('cdrTermReasonLabel'))}</th><td>${escapeHtml(c.TrmReasonCategory)} (${escapeHtml(c.TrmReason)}) · ${escapeHtml(c.SIPTrmReason)} ${escapeHtml(c.SIPTermDesc)}</td></tr>
            <tr><th>${escapeHtml(t('cdrBeforeMapLabel'))}</th><td>${escapeHtml(c.SrcURIBeforeMap || '-')} → ${escapeHtml(c.SrcURI || '-')}</td></tr>
          </table>
        </div>`;
      })
      .join('');

    const mediaHtml = session.mediaReports
      .map((m, idx) => `
        <div class="card">
          <div class="card-title">${escapeHtml(t('mediaReportTitle', { leg: m.LegId || String(idx + 1), cid: m.Cid }))}</div>
          <table class="kv-table">
            <tr><th>${escapeHtml(t('mediaTranscodeLabel'))}</th><td>${escapeHtml(m.Coder)} (${escapeHtml(m.Intrv)}ms) · ${escapeHtml(m.CoderTranscoding)}</td></tr>
            <tr><th>${escapeHtml(t('mediaLocalRtpLabel'))}</th><td>${escapeHtml(m.LocalRtpIp)}:${escapeHtml(m.LocalRtpPort)}</td></tr>
            <tr><th>${escapeHtml(t('mediaRemoteRtpLabel'))}</th><td>${escapeHtml(m.RemoteRtpIp)}:${escapeHtml(m.RemoteRtpPort)}${m.LatchedRtpIp ? ` (Latched: ${escapeHtml(m.LatchedRtpIp)}:${escapeHtml(m.LatchedRtpPort)})` : ''}</td></tr>
            <tr><th>${escapeHtml(t('mediaPacketsLabel'))}</th><td>${escapeHtml(m.InPackets)} / ${escapeHtml(m.OutPackets)}</td></tr>
            <tr><th>${escapeHtml(t('mediaLossLabel'))}</th><td>${escapeHtml(m.LocalPackLoss)} / ${escapeHtml(m.RemotePackLoss)}</td></tr>
            <tr><th>${escapeHtml(t('mediaDelayJitterLabel'))}</th><td>Delay: ${escapeHtml(m.RTPdelay)} ms · Jitter: ${escapeHtml(m.RTPjitter)} ms</td></tr>
          </table>
        </div>`)
      .join('');

    return `<div class="detail-grid">${cdrHtml}${mediaHtml}</div>`;
  }

  function renderEventsTab(session, onSelectLine) {
    if (!session || session.events.length === 0) {
      return {
        html: `<div class="empty-state"><p class="muted-text">${escapeHtml(t('eventsEmpty'))}</p></div>`,
        bind: () => {},
      };
    }

    const rows = session.events
      .map(
        (ev) => `
        <div class="event-row-item" data-line="${ev.lineIndex}">
          <span class="muted-text" style="font-family:var(--font-mono);white-space:nowrap;">${escapeHtml(ev.time)}</span>
          <span class="event-tag ${ev.level === 'warn' ? 'warn' : ''}">${escapeHtml(eventLabel(ev))}</span>
          <span style="font-family:var(--font-mono);word-break:break-all;flex:1;">${escapeHtml(ev.detail)}</span>
          <span class="muted-text">#${ev.lineIndex + 1}</span>
        </div>`
      )
      .join('');

    return {
      html: `<div class="card" style="padding:0;">${rows}</div>`,
      bind: (container) => {
        container.querySelectorAll('.event-row-item[data-line]').forEach((el) => {
          el.addEventListener('click', () => {
            const line = Number(el.getAttribute('data-line'));
            if (onSelectLine) onSelectLine(line);
          });
        });
      },
    };
  }

  function renderDetail(container, session, msg, activeTab, callbacks) {
    if (activeTab === 'sip') {
      container.innerHTML = renderSipTab(msg);
    } else if (activeTab === 'cdr') {
      container.innerHTML = renderCdrTab(session);
    } else if (activeTab === 'events') {
      const res = renderEventsTab(session, callbacks.onJumpLine);
      container.innerHTML = res.html;
      res.bind(container);
    }
  }

  root.SbcFlowView = {
    renderLadder,
    renderDetail,
  };
}(typeof self !== 'undefined' ? self : this));

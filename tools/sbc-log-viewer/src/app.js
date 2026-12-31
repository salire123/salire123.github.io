(function () {
  'use strict';

  const t = (key, vars) => (window.SbcI18n ? window.SbcI18n.t(key, vars) : key);

  const state = {
    fileName: '',
    fileNameKey: '',
    parseMs: 0,
    parsed: null,
    filterMode: 'calls', // 'all' | 'calls' | 'redirects' | 'refer' | 'register' | 'options' | 'subscribe' | 'failed'
    searchQuery: '',
    selectedSid: '',
    selectedMsgId: '',
    detailTab: 'sip', // 'sip' | 'cdr' | 'events'
    mergeIpCols: true,
    showInlineEvents: true,
    layout: 'split', // 'split' | 'flow' | 'raw'
  };

  // DOM refs
  const $ = (id) => document.getElementById(id);
  const workspace = $('workspace');
  const fileInput = $('fileInput');
  const loadAcSampleBtn = $('loadAcSampleBtn');
  const loadRibbonSampleBtn = $('loadRibbonSampleBtn');
  const vendorBadge = $('vendorBadge');
  const fileMeta = $('fileMeta');
  const langToggleBtn = $('langToggleBtn');
  const dropOverlay = $('dropOverlay');

  const sessionSearch = $('sessionSearch');
  const clearSessionSearch = $('clearSessionSearch');
  const sessionListEl = $('sessionList');
  const visibleSessionCount = $('visibleSessionCount');

  const countAll = $('countAll');
  const countCalls = $('countCalls');
  const countRedirects = $('countRedirects');
  const countRefer = $('countRefer');
  const countReg = $('countReg');
  const countOptions = $('countOptions');
  const countSub = $('countSub');
  const countTrunk = $('countTrunk');
  const countFail = $('countFail');

  const ladderSubtitle = $('ladderSubtitle');
  const ladderContainer = $('ladderContainer');
  const mergeIpColsChk = $('mergeIpCols');
  const showInlineEventsChk = $('showInlineEvents');

  const detailContent = $('detailContent');
  const eventsBadge = $('eventsBadge');
  const jumpRawBtn = $('jumpRawBtn');
  const copySipBtn = $('copySipBtn');

  const rawStats = $('rawStats');
  const rawOnlySessionChk = $('rawOnlySession');
  const rawSearchInput = $('rawSearch');
  const rawMatchInfo = $('rawMatchInfo');
  const rawPrevMatch = $('rawPrevMatch');
  const rawNextMatch = $('rawNextMatch');

  const rawViewer = new window.SbcRawViewer({
    viewport: $('rawViewport'),
    spacer: $('rawSpacer'),
    layer: $('rawLinesLayer'),
    onSelectSid: (sid) => jumpToSessionBySid(sid),
  });

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function getSelectedSession() {
    if (!state.parsed || !state.selectedSid) return null;
    return state.parsed.sessions.find((s) => s.sid === state.selectedSid) || null;
  }

  function getSelectedMessage(session) {
    if (!session || !state.selectedMsgId) return null;
    const msgs = session.flowMessages || session.sipMessages || [];
    return msgs.find((m) => m.id === state.selectedMsgId) || null;
  }

  function getFilteredSessions() {
    if (!state.parsed) return [];
    const q = state.searchQuery.trim().toLowerCase();

    return state.parsed.sessions.filter((s) => {
      if (state.filterMode === 'calls') {
        if (!s.hasInvite) return false;
      } else if (state.filterMode === 'redirects') {
        if (!s.hasRedirect) return false;
      } else if (state.filterMode === 'refer') {
        if (!s.hasRefer) return false;
      } else if (state.filterMode === 'register') {
        if (!s.hasRegister) return false;
      } else if (state.filterMode === 'options') {
        if (!s.hasOptions) return false;
      } else if (state.filterMode === 'subscribe') {
        if (!s.hasSubscribe) return false;
      } else if (state.filterMode === 'trunk') {
        if (!s.hasTrunk) return false;
      } else if (state.filterMode === 'failed') {
        const isFail = s.statusCategory === 'failed' || s.warnings > 0;
        if (!isFail) return false;
      }
      // 'all' includes every session without hiding OPTIONS

      if (q) {
        const hay = [
          s.sid,
          s.caller,
          s.callee,
          s.routeSummary,
          s.statusLabel,
          s.primaryMethod,
          s.trunkInfo ? `trunk ${s.trunkInfo.trunkId} bch ${s.trunkInfo.bChannel} tg ${s.trunkInfo.trunkGroupId}` : '',
          ...(s.flowMessages || s.sipMessages).map((m) => `${m.callId || ''} ${m.remoteAddr} ${m.summaryLabel}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function getSessionStatusLabel(s) {
    return s && s.statusKey ? t(s.statusKey, s.statusArgs) : (s ? s.statusLabel : '');
  }

  function updateHeaderFileInfo() {
    if (!state.parsed) {
      vendorBadge.classList.add('hidden');
      fileMeta.textContent = t('fileMetaEmpty');
      return;
    }
    const parsed = state.parsed;
    vendorBadge.classList.remove('hidden', 'vendor-audiocodes', 'vendor-ribbon', 'vendor-unknown');
    if (parsed.logVendor === 'ribbon') {
      vendorBadge.textContent = t('vendorRibbon');
      vendorBadge.classList.add('vendor-ribbon');
    } else if (parsed.logVendor === 'audiocodes') {
      vendorBadge.textContent = t('vendorAudioCodes');
      vendorBadge.classList.add('vendor-audiocodes');
    } else {
      vendorBadge.textContent = t('vendorUnknown');
      vendorBadge.classList.add('vendor-unknown');
    }

    const vendorShort = parsed.logVendor === 'ribbon'
      ? 'Ribbon'
      : (parsed.logVendor === 'audiocodes' ? 'AudioCodes' : t('vendorShortGeneric'));
    const displayFileName = state.fileNameKey ? t(state.fileNameKey) : state.fileName;
    fileMeta.textContent = t('fileMetaLoaded', {
      vendor: vendorShort,
      fileName: displayFileName,
      lines: parsed.totalLines.toLocaleString(),
      calls: parsed.stats.inviteCount,
      sessions: parsed.stats.totalSessions,
      ms: state.parseMs,
    });
  }

  function loadLogText(text, fileName, fileNameKey) {
    const t0 = performance.now();
    const parsed = window.SbcParser.parseLog(text);
    const ms = Math.round(performance.now() - t0);

    state.fileName = fileName;
    state.fileNameKey = fileNameKey || '';
    state.parseMs = ms;
    state.parsed = parsed;

    // Smart default filter: prefer INVITE calls if present, else 'all'
    if (parsed.stats.inviteCount > 0) {
      state.filterMode = 'calls';
    } else {
      state.filterMode = 'all';
    }

    syncFilterPillsUI();
    updateCounts();
    updateHeaderFileInfo();

    rawViewer.setData(parsed.rawLines);
    updateRawStats();

    const filtered = getFilteredSessions();
    if (filtered.length > 0) {
      selectSession(filtered[0].sid, { scrollRaw: true });
    } else {
      state.selectedSid = '';
      state.selectedMsgId = '';
      renderAll();
    }
  }

  function updateCounts() {
    if (!state.parsed) return;
    const { stats } = state.parsed;
    countAll.textContent = stats.totalSessions;
    countCalls.textContent = stats.inviteCount;
    countRedirects.textContent = stats.redirectCount;
    countRefer.textContent = stats.referCount;
    countReg.textContent = stats.registerCount;
    countOptions.textContent = stats.optionsCount;
    countSub.textContent = stats.subscribeCount;
    countTrunk.textContent = stats.trunkCount || 0;
    countFail.textContent = stats.failedCount;
  }

  function updateRawStats() {
    if (!state.parsed) {
      rawStats.textContent = t('rawLinesCount', { n: 0 });
      return;
    }
    const showing = rawViewer.getDisplayCount();
    const total = state.parsed.totalLines;
    rawStats.textContent = showing === total
      ? t('rawLinesCount', { n: total.toLocaleString() })
      : t('rawLinesFiltered', { showing: showing.toLocaleString(), total: total.toLocaleString() });
  }

  function syncFilterPillsUI() {
    document.querySelectorAll('.filter-pills .pill').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-filter') === state.filterMode);
    });
  }

  function selectSession(sid, opts = {}) {
    state.selectedSid = sid;
    const sess = getSelectedSession();
    const msgs = sess ? (sess.flowMessages || sess.sipMessages || []) : [];
    if (msgs.length > 0) {
      state.selectedMsgId = msgs[0].id;
    } else {
      state.selectedMsgId = '';
    }
    renderAll();

    if (sess) {
      const msg = getSelectedMessage(sess);
      rawViewer.setSelection(sess.sid, msg ? msg.startLine : -1, msg ? msg.endLine : -1);
      updateRawStats();
      if (opts.scrollRaw && sess.startLine !== null) {
        rawViewer.scrollToOriginalLine(sess.startLine);
      }
    }
  }

  function selectMessage(msgId, opts = {}) {
    state.selectedMsgId = msgId;
    const sess = getSelectedSession();
    const msg = getSelectedMessage(sess);
    renderLadderAndDetail();

    if (sess && msg) {
      rawViewer.setSelection(sess.sid, msg.startLine, msg.endLine);
      if (opts.scrollRaw !== false) {
        rawViewer.scrollToOriginalLine(msg.startLine);
      }
    }
  }

  function jumpToSessionBySid(sid) {
    if (!state.parsed) return;
    const target = state.parsed.sessions.find((s) => s.sid === sid);
    if (!target) return;

    // Ensure current filter includes this session
    if (!getFilteredSessions().some((s) => s.sid === sid)) {
      state.filterMode = 'all';
      syncFilterPillsUI();
    }

    selectSession(sid, { scrollRaw: false });
    // If currently in RAW-only mode, switch to split so user sees FLOW
    if (state.layout === 'raw') {
      setLayout('split');
    }
  }

  function renderSessionList() {
    const filtered = getFilteredSessions();
    visibleSessionCount.textContent = t('sessionsCount', { n: filtered.length });

    if (!state.parsed) {
      sessionListEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon" aria-hidden="true">
            <svg class="ibm-icon" viewBox="0 0 32 32" width="32" height="32" fill="currentColor" aria-hidden="true" focusable="false"><path d="M25.7,9.3l-7-7C18.5,2.1,18.3,2,18,2H8C6.9,2,6,2.9,6,4v24c0,1.1,0.9,2,2,2h16c1.1,0,2-0.9,2-2V10C26,9.7,25.9,9.5,25.7,9.3z M18,4.4l5.6,5.6H18V4.4z M24,28H8V4h8v6c0,1.1,0.9,2,2,2h6V28z"/><rect x="10" y="22" width="12" height="2"/><rect x="10" y="17" width="12" height="2"/></svg>
          </div>
          <p>${escapeHtml(t('emptySessionsLine1'))}</p>
          <p class="muted-text">${escapeHtml(t('emptySessionsLine2'))}</p>
        </div>`;
      return;
    }
    if (filtered.length === 0) {
      sessionListEl.innerHTML = `
        <div class="empty-state">
          <p class="muted-text">${escapeHtml(t('noMatchSessions'))}</p>
        </div>`;
      return;
    }

    const html = filtered
      .map((s) => {
        const isSelected = s.sid === state.selectedSid;
        const knownMethods = ['INVITE', 'OPTIONS', 'REGISTER', 'REFER', 'SUBSCRIBE', 'NOTIFY'];
        const methodCls = knownMethods.includes(s.primaryMethod)
          ? `method-${s.primaryMethod}`
          : 'method-OTHER';
        const extraTags = [];
        if (s.hasTrunk) extraTags.push('<span class="tag-trunk">TRUNK</span>');
        if (s.hasRedirect) extraTags.push('<span class="tag-extra">3xx</span>');
        if (s.hasRefer && s.primaryMethod !== 'REFER') extraTags.push('<span class="tag-extra">REFER</span>');
        const msgCount = (s.flowMessages || s.sipMessages).length;
        const partiesText =
          s.caller || s.callee
            ? `${s.caller || '?'} → ${s.callee || '?'}`
            : `SIP ${s.primaryMethod}`;

        return `
          <div class="session-card ${isSelected ? 'selected' : ''}" data-sid="${escapeHtml(s.sid)}">
            <div class="session-card-top">
              <div class="session-badges-left">
                <span class="method-badge ${methodCls}">${escapeHtml(s.primaryMethod)}</span>
                ${extraTags.join('')}
              </div>
              <span class="status-badge status-${escapeHtml(s.statusCategory)}">${escapeHtml(getSessionStatusLabel(s))}</span>
            </div>
            <div class="session-parties" title="${escapeHtml(partiesText)}">${escapeHtml(partiesText)}</div>
            <div class="session-meta">
              <span>${escapeHtml(s.startTime)}</span>
              <span class="session-route" title="${escapeHtml(s.routeSummary)}">${escapeHtml(s.routeSummary || s.sid)}</span>
              <span class="session-msg-meta">${escapeHtml(t('sessionMsgCount', { n: msgCount }))}${s.warnings > 0 ? `<span class="session-warn-tag"><svg class="ibm-icon" viewBox="0 0 32 32" width="12" height="12" fill="currentColor" aria-hidden="true" focusable="false"><path d="M16,23a1.5,1.5,0,1,0,1.5,1.5A1.5,1.5,0,0,0,16,23Z"/><rect x="15" y="12" width="2" height="9"/><path d="M29,30H3a1,1,0,0,1-.8872-1.4614l13-25a1,1,0,0,1,1.7744,0l13,25A1,1,0,0,1,29,30ZM4.6507,28H27.3493l.002-.0033L16.002,6.1714h-.004L4.6487,27.9967Z"/></svg>${s.warnings}</span>` : ''}</span>
            </div>
          </div>`;
      })
      .join('');

    sessionListEl.innerHTML = html;
    sessionListEl.querySelectorAll('.session-card[data-sid]').forEach((card) => {
      card.addEventListener('click', () => {
        selectSession(card.getAttribute('data-sid'), { scrollRaw: true });
        if (window.innerWidth <= 900) {
          const ladderEl = $('ladderPane');
          if (ladderEl) ladderEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  function jumpToRawSection(sid, startLine, endLine) {
    if (state.layout === 'flow') setLayout('split');
    rawViewer.setSelection(sid, startLine, endLine);
    rawViewer.scrollToOriginalLine(startLine);
    if (window.innerWidth <= 900) {
      const rawEl = $('rawSection');
      if (rawEl) rawEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderLadderAndDetail() {
    const sess = getSelectedSession();
    const msg = getSelectedMessage(sess);

    if (sess) {
      const parties = sess.caller || sess.callee ? `${sess.caller} → ${sess.callee}` : sess.primaryMethod;
      ladderSubtitle.textContent = `[SID ${sess.sid}] ${parties} · ${sess.routeSummary || ''}`;
      eventsBadge.textContent = sess.events.length;
    } else {
      ladderSubtitle.textContent = t('ladderSubtitleEmpty');
      eventsBadge.textContent = '0';
    }

    window.SbcFlowView.renderLadder(ladderContainer, sess, {
      selectedMsgId: state.selectedMsgId,
      mergeIpCols: state.mergeIpCols,
      showInlineEvents: state.showInlineEvents,
      onSelectMsg: (msgId) => selectMessage(msgId, { scrollRaw: true }),
      onSelectEvent: (lineIndex) => {
        jumpToRawSection(sess.sid, lineIndex, lineIndex);
      },
    });

    const showMsgButtons = state.detailTab === 'sip' && Boolean(msg);
    jumpRawBtn.classList.toggle('hidden', !showMsgButtons);
    copySipBtn.classList.toggle('hidden', !showMsgButtons);

    window.SbcFlowView.renderDetail(detailContent, sess, msg, state.detailTab, {
      onJumpLine: (lineIndex) => {
        jumpToRawSection(sess.sid, lineIndex, lineIndex);
      },
    });
  }

  function renderAll() {
    renderSessionList();
    renderLadderAndDetail();
  }

  function setLayout(layout) {
    state.layout = layout;
    workspace.classList.remove('layout-split', 'layout-flow', 'layout-raw');
    workspace.classList.add(`layout-${layout}`);
    document.querySelectorAll('.segmented .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-layout') === layout);
    });
    rawViewer.renderNow();
  }

  // Event listeners
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const text = await file.text();
    loadLogText(text, file.name);
    fileInput.value = '';
  });

  const BUILTIN_DEMO_AC_LOG = `09:31:13.681  10.10.1.100  local3.notice  [S=3905] [SID=demo:28:101]  (N    18904) (#70)Route found (4), Route by IPGroup, IP Group 2 -> 1 (SIP -> CloudTrunk)
                                             (N    18905) ---- Incoming SIP Message from 10.10.1.20:5060 to SIPInterface #2 (Sip) UDP TO(#2) ----
09:31:13.682  10.10.1.100  local3.notice  [S=3906] [SID=demo:28:101]  INVITE sip:2002@10.10.2.100 SIP/2.0
                                             Via: SIP/2.0/UDP 10.10.1.20:5060;branch=z9hG4bKdemo101
                                             From: "Alice" <sip:1001@10.10.2.100>;tag=1c1001tag
                                             To: <sip:2002@10.10.2.100>
                                             Call-ID: demo-ac-call-101@10.10.1.20
                                             CSeq: 1 INVITE
                                             Content-Type: application/sdp
                                             Content-Length: 135
                                             v=0
                                             o=UserA 2027090585 1462601403 IN IP4 10.10.1.20
                                             s=Session SDP
                                             c=IN IP4 10.10.1.20
                                             t=0 0
                                             m=audio 6000 RTP/AVP 0 8
                                             a=rtpmap:0 PCMU/8000
                                             a=rtpmap:8 PCMA/8000
09:31:13.690  10.10.1.100  local3.notice  [S=3908] [SID=demo:28:101]  (N    18922) ---- Outgoing SIP Message to 10.10.1.20:5060 from SIPInterface #2 (Sip) UDP TO(#2) ----
                                             SIP/2.0 100 Trying
                                             Via: SIP/2.0/UDP 10.10.1.20:5060;branch=z9hG4bKdemo101
                                             From: "Alice" <sip:1001@10.10.2.100>;tag=1c1001tag
                                             To: <sip:2002@10.10.2.100>
                                             Call-ID: demo-ac-call-101@10.10.1.20
                                             CSeq: 1 INVITE
                                             Content-Length: 0
09:31:13.697  10.10.1.100  local3.notice  [S=3911] [SID=demo:28:101]  (N    18924) SBCRoutingMngr::OutboundManipulateHosts: Source host was changed from 10.10.2.100 to sbc.example.com
                                             (N    18965) ---- Outgoing SIP Message to 198.51.100.20:5061 from SIPInterface #1 (CloudTrunk) TLS TO(#53) ----
09:31:13.698  10.10.1.100  local3.notice  [S=3912] [SID=demo:28:101]  INVITE sip:2002@10.10.2.100 SIP/2.0
                                             Via: SIP/2.0/TLS sbc.example.com:5061;alias;branch=z9hG4bKdemo102
                                             From: "Alice" <sip:1001@sbc.example.com>;tag=1c2001tag
                                             To: <sip:2002@10.10.2.100>
                                             Call-ID: demo-ac-leg2-101@sbc.example.com
                                             CSeq: 1 INVITE
                                             Content-Type: application/sdp
                                             Content-Length: 185
                                             v=0
                                             o=UserA 761397799 350832259 IN IP4 10.10.1.100
                                             s=Session SDP
                                             c=IN IP4 10.10.1.100
                                             t=0 0
                                             m=audio 7010 RTP/SAVP 0 8
                                             a=rtpmap:0 PCMU/8000
                                             a=rtpmap:8 PCMA/8000
                                             a=crypto:1 AES_CM_128_HMAC_SHA1_80 inline:demoFakeKeyMaterialNotReal1234567890|2^31
09:31:15.551  10.10.1.100  local3.notice  [S=3927] [SID=demo:28:101]  (N    19012) ---- Incoming SIP Message from 198.51.100.20:5061 to SIPInterface #1 (CloudTrunk) TLS TO(#53) ----
                                             SIP/2.0 180 Ringing
                                             From: "Alice" <sip:1001@sbc.example.com>;tag=1c2001tag
                                             To: <sip:2002@10.10.2.100>;tag=remote101
                                             Call-ID: demo-ac-leg2-101@sbc.example.com
                                             CSeq: 1 INVITE
                                             Content-Length: 0
09:31:15.552  10.10.1.100  local3.notice  [S=3928] [SID=demo:28:101]  (N    19024) ---- Outgoing SIP Message to 10.10.1.20:5060 from SIPInterface #2 (Sip) UDP TO(#2) ----
                                             SIP/2.0 180 Ringing
                                             From: "Alice" <sip:1001@10.10.2.100>;tag=1c1001tag
                                             To: <sip:2002@10.10.2.100>;tag=remote101
                                             Call-ID: demo-ac-call-101@10.10.1.20
                                             CSeq: 1 INVITE
                                             Content-Length: 0
09:31:18.989  10.10.1.100  local3.notice  [S=3942] [SID=demo:28:101]  (N    19042) ---- Incoming SIP Message from 198.51.100.20:5061 to SIPInterface #1 (CloudTrunk) TLS TO(#53) ----
                                             SIP/2.0 200 OK
                                             From: "Alice" <sip:1001@sbc.example.com>;tag=1c2001tag
                                             To: <sip:2002@10.10.2.100>;tag=remote101
                                             Call-ID: demo-ac-leg2-101@sbc.example.com
                                             CSeq: 1 INVITE
                                             Content-Type: application/sdp
                                             Content-Length: 130
                                             v=0
                                             o=- 0 1 IN IP4 198.51.100.55
                                             s=session
                                             c=IN IP4 198.51.100.55
                                             t=0 0
                                             m=audio 3479 RTP/SAVP 0
                                             a=rtpmap:0 PCMU/8000
09:31:19.027  10.10.1.100  local3.notice  [S=3950] [SID=demo:28:101]  (N    19069) ---- Outgoing SIP Message to 10.10.1.20:5060 from SIPInterface #2 (Sip) UDP TO(#2) ----
                                             SIP/2.0 200 OK
                                             From: "Alice" <sip:1001@10.10.2.100>;tag=1c1001tag
                                             To: <sip:2002@10.10.2.100>;tag=remote101
                                             Call-ID: demo-ac-call-101@10.10.1.20
                                             CSeq: 1 INVITE
                                             Content-Type: application/sdp
                                             Content-Length: 110
                                             v=0
                                             o=UserA 1 1 IN IP4 10.10.1.100
                                             s=Session SDP
                                             c=IN IP4 10.10.1.100
                                             t=0 0
                                             m=audio 6010 RTP/AVP 0
                                             a=rtpmap:0 PCMU/8000
09:31:19.062  10.10.1.100  local3.notice  [S=3960] [SID=demo:28:101]  (N    19080) ---- Incoming SIP Message from 10.10.1.20:5060 to SIPInterface #2 (Sip) UDP TO(#2) ----
                                             ACK sip:10.10.1.100:5060 SIP/2.0
                                             From: "Alice" <sip:1001@10.10.2.100>;tag=1c1001tag
                                             To: <sip:2002@10.10.2.100>;tag=remote101
                                             Call-ID: demo-ac-call-101@10.10.1.20
                                             CSeq: 1 ACK
                                             Content-Length: 0
09:31:19.064  10.10.1.100  local3.notice  [S=3965] [SID=demo:28:101]  (N    19085) ---- Outgoing SIP Message to 198.51.100.20:5061 from SIPInterface #1 (CloudTrunk) TLS TO(#53) ----
                                             ACK sip:sip.example.net:443 SIP/2.0
                                             From: "Alice" <sip:1001@sbc.example.com>;tag=1c2001tag
                                             To: <sip:2002@10.10.2.100>;tag=remote101
                                             Call-ID: demo-ac-leg2-101@sbc.example.com
                                             CSeq: 1 ACK
                                             Content-Length: 0
09:31:27.873  10.10.1.100  local3.notice  [S=4009] [SID=demo:28:101]  (N    19356) ---- Incoming SIP Message from 10.10.1.20:5060 to SIPInterface #2 (Sip) UDP TO(#2) ----
                                             BYE sip:10.10.1.100:5060 SIP/2.0
                                             From: "Alice" <sip:1001@10.10.2.100>;tag=1c1001tag
                                             To: <sip:2002@10.10.2.100>;tag=remote101
                                             Call-ID: demo-ac-call-101@10.10.1.20
                                             CSeq: 2 BYE
                                             Reason: Q.850 ;cause=16 ;text="Normal call clearing"
                                             Content-Length: 0
09:31:27.876  10.10.1.100  local3.notice  [S=4011] [SID=demo:28:101]  (N    19363) ---- Outgoing SIP Message to 198.51.100.20:7557 from SIPInterface #1 (CloudTrunk) TLS TO(#52) ----
                                             BYE sip:sip.example.net:443 SIP/2.0
                                             From: "Alice" <sip:1001@sbc.example.com>;tag=1c2001tag
                                             To: <sip:2002@10.10.2.100>;tag=remote101
                                             Call-ID: demo-ac-leg2-101@sbc.example.com
                                             CSeq: 2 BYE
                                             Reason: Q.850 ;cause=16 ;text="Normal call clearing"
                                             Content-Length: 0
09:31:27.963  10.10.1.100  local3.notice  [S=4013] [SID=demo:28:101]  (N    19367) ---- Incoming SIP Message from 198.51.100.20:7557 to SIPInterface #1 (CloudTrunk) TLS TO(#52) ----
                                             SIP/2.0 200 OK
                                             From: "Alice" <sip:1001@sbc.example.com>;tag=1c2001tag
                                             To: <sip:2002@10.10.2.100>;tag=remote101
                                             Call-ID: demo-ac-leg2-101@sbc.example.com
                                             CSeq: 2 BYE
                                             Content-Length: 0
09:31:27.976  10.10.1.100  local3.notice  [S=4020] [SID=demo:28:101]  (N    19381) ---- Outgoing SIP Message to 10.10.1.20:5060 from SIPInterface #2 (Sip) UDP TO(#2) ----
                                             SIP/2.0 200 OK
                                             From: "Alice" <sip:1001@10.10.2.100>;tag=1c1001tag
                                             To: <sip:2002@10.10.2.100>;tag=remote101
                                             Call-ID: demo-ac-call-101@10.10.1.20
                                             CSeq: 2 BYE
                                             Content-Length: 0
09:31:27.978  10.10.1.100  local1.notice  [S=4024] |CALL_END        |SBC       |demo-ac-leg2-101@sbc.example.com                                  |demo:28:101             |LCL  |203.0.113.10        |5061         |198.51.100.20       |7557       |TLS             |1001@sbc.example.com                     |1001@10.10.2.100                         |2002@10.10.2.100                         |2002@10.10.2.100                         |8       |LCL  |GWAPP_NORMAL_CALL_CLEAR                 |NORMAL_CALL_CLEAR|17:31:13.689  UTC Wed Dec 02 2026  |17:31:19.062  UTC Wed Dec 02 2026  |17:31:27.976  UTC Wed Dec 02 2026  |-1             |                                         |                                         |24             |CloudTrunk                      |DefaultSRD                      |CloudTrunk                      |CloudTrunk                      |CloudTrunk                      |CloudTrunk                      |no         |BYE         |Q.850 ;cause=16 ;text="Normal call clearing"|1001                                               |                                     |Normal  |2    |`;

  const BUILTIN_DEMO_RIBBON_LOG = `[2026-12-06 19:02:09,278] 1050 0035 com.sonus.sbc.sip <PID 4889> INFO (sipApplication.cpp:3509) - tlDataReceived:Received message on [10.10.1.10]:5061 from [198.51.100.30]:8504
[2026-12-06 19:02:09,278] 1052 0047 MSGID:101 SIZE:420 PART:001-001

INVITE sip:2002@sbc.example.com:5061;user=phone;transport=tls SIP/2.0
From: "Demo User" <sip:1001@sip.example.net:5061;user=phone>;tag=demo-tag-1
To: <sip:2002@sbc.example.com:5061;user=phone>
Via: SIP/2.0/TLS 198.51.100.30;branch=z9hG4bKdemoRibbon1
CSeq: 1 INVITE
Call-ID: demo-ribbon-leg1@sip.example.net
Content-Type: application/sdp
Content-Length: 130

v=0
o=- 100 0 IN IP4 198.51.100.30
s=session
c=IN IP4 198.51.100.30
t=0 0
m=audio 50000 RTP/SAVP 0 8
a=rtpmap:0 PCMU/8000
a=rtpmap:8 PCMA/8000

[2026-12-06 19:02:09,278] 1060 004c com.sonus.sbc.sip <PID 4889> DEBUG (sipApplication.cpp:3759) - tlDataReceived:NEW DSCP: SG: 1 (Cloud SIP Trunk), 40 -> 40
[2026-12-06 19:02:09,278] 1074 00d9 com.sonus.sbc.sip <PID 4889> INFO (sipSignalingGroup.cpp:3196) - {SG(1) 0x307edc0} AddSession:AddSession GCID: 12 Call ID: demo-ribbon-leg1@sip.example.net, Total = 1, sgid = 1
[2026-12-06 19:02:09,279] 1124 00d3 com.sonus.sbc.ccc <PID 4580> INFO (fsmco.cpp:3857) - [CID:12] Requesting call route for route table 3, called# [2002]
[2026-12-06 19:02:09,280] 1129 00d1 com.sonus.sbc.route <PID 4541> INFO (callrouter.cpp:2567) - Using table Cloud <-> Internal PBX (3) to route call.
[2026-12-06 19:02:09,280] 1142 00c7 com.sonus.sbc.route <PID 4541> INFO (translation.cpp:1602) - Transformation table(Demo Transform:5) is a SUCCESS
[2026-12-06 19:02:09,280] 1144 00c5 com.sonus.sbc.ccc <PID 4580> INFO (smmgr.h:287) - FSMCo[CID:12] Received RSP MSG_CR_ROUTE_ACK
[2026-12-06 19:02:09,281] 1303 0094 com.sonus.sbc.sip <PID 4889> INFO (TransportLayer.cpp:899) - 0x3476480 sending from [10.10.1.10]:5061 to [198.51.100.30]:8504 GCID=12, size=280 over 00TLS76-5061 attempt(1) (If:38) ln(2613):
[2026-12-06 19:02:09,281] 1304 0093 MSGID:102 SIZE:280 PART:001-001

SIP/2.0 100 Trying
Via: SIP/2.0/TLS 198.51.100.30;branch=z9hG4bKdemoRibbon1
From: "Demo User" <sip:1001@sip.example.net:5061;user=phone>;tag=demo-tag-1
To: <sip:2002@sbc.example.com:5061;user=phone>
Call-ID: demo-ribbon-leg1@sip.example.net
CSeq: 1 INVITE
Content-Length: 0

[2026-12-06 19:02:09,368] 1653 0013 com.sonus.sbc.sip <PID 4889> INFO (TransportLayer.cpp:899) - 0x32cd400 sending from [10.10.2.10]:5060 to [10.10.2.20]:5060 GCID=12, size=430 over 10UDP4-5060 attempt(1) (If:37) ln(858):
[2026-12-06 19:02:09,368] 1654 0012 MSGID:103 SIZE:430 PART:001-001

INVITE sip:2002@10.10.2.20:5060;user=phone SIP/2.0
Via: SIP/2.0/UDP 10.10.2.10:5060;branch=z9hG4bKdemoRibbon2
From: "Demo User" <sip:1001@10.10.2.10:5060;user=phone>;tag=demo-tag-2;sgid=2
To: <sip:2002@10.10.2.20:5060;user=phone>
Call-ID: demo-ribbon-leg2@10.10.2.10
CSeq: 2 INVITE
Content-Type: application/sdp
Content-Length: 120

v=0
o=Sonus 100 0 IN IP4 10.10.2.10
s=SIP Call
c=IN IP4 10.10.2.10
t=0 0
m=audio 16402 RTP/AVP 0 8
a=rtpmap:0 PCMU/8000

[2026-12-06 19:02:12,158] 3550 0010 com.sonus.sbc.sip <PID 4889> INFO (sipApplication.cpp:3509) - tlDataReceived:Received message on [10.10.2.10]:5060 from [10.10.2.20]:5060
[2026-12-06 19:02:12,158] 3551 000f MSGID:104 SIZE:350 PART:001-001

SIP/2.0 200 OK
Via: SIP/2.0/UDP 10.10.2.10:5060;branch=z9hG4bKdemoRibbon2
From: "Demo User" <sip:1001@10.10.2.10:5060;user=phone>;tag=demo-tag-2;sgid=2
To: <sip:2002@10.10.2.20:5060;user=phone>;tag=pbx-tag-2
Call-ID: demo-ribbon-leg2@10.10.2.10
CSeq: 2 INVITE
Content-Type: application/sdp
Content-Length: 110

v=0
o=PBX 55 0 IN IP4 10.10.2.20
s=-
c=IN IP4 10.10.2.20
t=0 0
m=audio 40200 RTP/AVP 0
a=rtpmap:0 PCMU/8000

[2026-12-06 19:02:12,160] 3598 00a9 com.sonus.sbc.sip <PID 4889> INFO (TransportLayer.cpp:899) - 0x3476480 sending from [10.10.1.10]:5061 to [198.51.100.30]:8504 GCID=12, size=360 over 00TLS76-5061 attempt(1) (If:38) ln(2613):
[2026-12-06 19:02:12,160] 3599 00a8 MSGID:105 SIZE:360 PART:001-001

SIP/2.0 200 OK
Via: SIP/2.0/TLS 198.51.100.30;branch=z9hG4bKdemoRibbon1
From: "Demo User" <sip:1001@sip.example.net:5061;user=phone>;tag=demo-tag-1
To: <sip:2002@sbc.example.com:5061;user=phone>;tag=sbc-tag-1
Call-ID: demo-ribbon-leg1@sip.example.net
CSeq: 1 INVITE
Content-Type: application/sdp
Content-Length: 110

v=0
o=Sonus 101 0 IN IP4 10.10.1.10
s=SIP Call
c=IN IP4 10.10.1.10
t=0 0
m=audio 16400 RTP/SAVP 0
a=rtpmap:0 PCMU/8000

[2026-12-06 19:02:14,710] 6560 005a com.sonus.sbc.sip <PID 4889> INFO (sipApplication.cpp:3509) - tlDataReceived:Received message on [10.10.1.10]:5061 from [198.51.100.30]:8504
[2026-12-06 19:02:14,710] 6561 0059 MSGID:106 SIZE:240 PART:001-001

BYE sip:2002@sbc.example.com:5061 SIP/2.0
Via: SIP/2.0/TLS 198.51.100.30;branch=z9hG4bKdemoRibbonBye
From: "Demo User" <sip:1001@sip.example.net:5061;user=phone>;tag=demo-tag-1
To: <sip:2002@sbc.example.com:5061;user=phone>;tag=sbc-tag-1
Call-ID: demo-ribbon-leg1@sip.example.net
CSeq: 2 BYE
Content-Length: 0

[2026-12-06 19:02:14,711] 6645 0010 com.sonus.sbc.sip <PID 4889> INFO (TransportLayer.cpp:899) - 0x2ff6780 sending from [10.10.2.10]:5060 to [10.10.2.20]:5060 GCID=12, size=240 over 10UDP4-5060 attempt(1) (If:37) ln(2613):
[2026-12-06 19:02:14,711] 6646 000f MSGID:107 SIZE:240 PART:001-001

BYE sip:2002@10.10.2.20:5060 SIP/2.0
Via: SIP/2.0/UDP 10.10.2.10:5060;branch=z9hG4bKdemoRibbonBye2
From: "Demo User" <sip:1001@10.10.2.10:5060;user=phone>;tag=demo-tag-2;sgid=2
To: <sip:2002@10.10.2.20:5060;user=phone>;tag=pbx-tag-2
Call-ID: demo-ribbon-leg2@10.10.2.10
CSeq: 3 BYE
Content-Length: 0

[2026-12-06 19:02:14,714] 6663 004d com.sonus.sbc.sip <PID 4889> INFO (sipApplication.cpp:3509) - tlDataReceived:Received message on [10.10.2.10]:5060 from [10.10.2.20]:5060
[2026-12-06 19:02:14,714] 6665 004b MSGID:108 SIZE:220 PART:001-001

SIP/2.0 200 OK
Via: SIP/2.0/UDP 10.10.2.10:5060;branch=z9hG4bKdemoRibbonBye2
From: "Demo User" <sip:1001@10.10.2.10:5060;user=phone>;tag=demo-tag-2;sgid=2
To: <sip:2002@10.10.2.20:5060;user=phone>;tag=pbx-tag-2
Call-ID: demo-ribbon-leg2@10.10.2.10
CSeq: 3 BYE
Content-Length: 0`;

  loadAcSampleBtn.addEventListener('click', () => {
    loadLogText(BUILTIN_DEMO_AC_LOG, t('demoAcFileName'), 'demoAcFileName');
  });

  loadRibbonSampleBtn.addEventListener('click', () => {
    loadLogText(BUILTIN_DEMO_RIBBON_LOG, t('demoRibbonFileName'), 'demoRibbonFileName');
  });

  // Drag & drop anywhere
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    dropOverlay.classList.remove('hidden');
  });
  window.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropOverlay.classList.add('hidden');
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', async (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay.classList.add('hidden');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) {
      const text = await file.text();
      loadLogText(text, file.name);
    }
  });

  // Layout switcher & single unified theme
  document.querySelectorAll('.segmented .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => setLayout(btn.getAttribute('data-layout')));
  });

  document.documentElement.setAttribute('data-theme', 'endfield-dark');

  function applyLanguage() {
    if (window.SbcI18n) {
      window.SbcI18n.applyDom(document);
    }
    updateHeaderFileInfo();
    updateRawStats();
    renderAll();
    rawViewer.renderNow();
  }

  if (langToggleBtn && window.SbcI18n) {
    let pendingLang = null;
    langToggleBtn.addEventListener('click', () => {
      const next = (pendingLang || window.SbcI18n.getLang()) === 'en' ? 'zh-Hant' : 'en';
      pendingLang = next;
      const runSwap = () => {
        pendingLang = null;
        window.SbcI18n.setLang(next);
        applyLanguage();
      };
      if (window.EFPageTransition && typeof window.EFPageTransition.switchLang === 'function') {
        window.EFPageTransition.switchLang(next, runSwap, langToggleBtn);
      } else {
        runSwap();
      }
    });
  }
  applyLanguage();

  // Filters
  document.querySelectorAll('.filter-pills .pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filterMode = btn.getAttribute('data-filter');
      syncFilterPillsUI();
      renderSessionList();
    });
  });

  sessionSearch.addEventListener('input', () => {
    state.searchQuery = sessionSearch.value;
    clearSessionSearch.classList.toggle('hidden', !state.searchQuery);
    renderSessionList();
  });

  clearSessionSearch.addEventListener('click', () => {
    sessionSearch.value = '';
    state.searchQuery = '';
    clearSessionSearch.classList.add('hidden');
    renderSessionList();
  });

  // Ladder toggles
  mergeIpColsChk.addEventListener('change', () => {
    state.mergeIpCols = mergeIpColsChk.checked;
    renderLadderAndDetail();
  });

  showInlineEventsChk.addEventListener('change', () => {
    state.showInlineEvents = showInlineEventsChk.checked;
    renderLadderAndDetail();
  });

  // Detail tabs
  document.querySelectorAll('.detail-tabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.detailTab = btn.getAttribute('data-tab');
      document.querySelectorAll('.detail-tabs .tab-btn').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-tab') === state.detailTab);
      });
      renderLadderAndDetail();
    });
  });

  jumpRawBtn.addEventListener('click', () => {
    const sess = getSelectedSession();
    const msg = getSelectedMessage(sess);
    if (!msg) return;
    jumpToRawSection(sess.sid, msg.startLine, msg.endLine);
  });

  let copyResetTimer = null;
  copySipBtn.addEventListener('click', async () => {
    const sess = getSelectedSession();
    const msg = getSelectedMessage(sess);
    if (!msg) return;
    try {
      await navigator.clipboard.writeText(msg.rawText);
      const lbl = copySipBtn.querySelector('span');
      if (lbl) lbl.textContent = t('copiedSip');
      copySipBtn.classList.add('is-copied');
      if (copyResetTimer) clearTimeout(copyResetTimer);
      copyResetTimer = setTimeout(() => {
        const curLbl = copySipBtn.querySelector('span');
        if (curLbl) curLbl.textContent = t('copySip');
        copySipBtn.classList.remove('is-copied');
        copyResetTimer = null;
      }, 1200);
    } catch {
      // Fallback ignored
    }
  });

  // RAW controls
  rawOnlySessionChk.addEventListener('change', () => {
    rawViewer.setOnlySelectedSid(rawOnlySessionChk.checked);
    updateRawStats();
  });

  function updateRawSearchUI(info) {
    rawMatchInfo.textContent = info.total > 0 ? `${info.current}/${info.total}` : (rawSearchInput.value ? '0/0' : '');
  }

  rawSearchInput.addEventListener('input', () => {
    updateRawSearchUI(rawViewer.runSearch(rawSearchInput.value));
  });
  rawSearchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      updateRawSearchUI(rawViewer.stepSearch(e.shiftKey ? -1 : 1));
    }
  });
  rawPrevMatch.addEventListener('click', () => updateRawSearchUI(rawViewer.stepSearch(-1)));
  rawNextMatch.addEventListener('click', () => updateRawSearchUI(rawViewer.stepSearch(1)));

  // Resizable Splitters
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
        rawViewer.renderNow();
      };
      const onUp = () => {
        splitterEl.classList.remove('dragging');
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
  }

  function setupHorizontalSplitter(splitterEl, topEl, minPx, maxRatio) {
    splitterEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
      splitterEl.classList.add('dragging');
      const startY = e.clientY;
      const startH = topEl.getBoundingClientRect().height;
      const parentH = topEl.parentElement.getBoundingClientRect().height;

      const onMove = (ev) => {
        const nextH = Math.min(parentH * maxRatio, Math.max(minPx, startH + (ev.clientY - startY)));
        topEl.style.height = `${nextH}px`;
      };
      const onUp = () => {
        splitterEl.classList.remove('dragging');
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
  }

  setupVerticalSplitter($('splitterMain'), $('flowSection'), 340, 0.85);
  setupVerticalSplitter($('splitterFlowCol'), $('sessionPane'), 180, 0.55);
  setupHorizontalSplitter($('splitterLadderRow'), $('ladderPane'), 140, 0.8);

  let lastCompact = window.innerWidth <= 768;
  window.addEventListener('resize', () => {
    rawViewer.renderNow();
    const nowCompact = window.innerWidth <= 768;
    if (nowCompact !== lastCompact) {
      lastCompact = nowCompact;
      renderLadderAndDetail();
    }
  });

  // Auto-load local sample log if present via HTTP (omitted on GitHub Pages)
  if (location.protocol.startsWith('http')) {
    fetch('real-logs/audiocodestempsyslog.txt')
      .then((res) => (res.ok ? res.text().then((t) => loadLogText(t, 'audiocodestempsyslog.txt')) : null))
      .catch(() => {});
  }
}());

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SbcParser = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SYSLOG_PREFIX_RE =
    /^(?:<\d+>)?(?:[A-Z][a-z]{2}\s+\d+\s+\d{2}:\d{2}:\d{2}\s+\S+\s+)?(\d{2}:\d{2}:\d{2}(?:\.\d+)?)\s+(\S+)\s+(\S+)\s+(?:\[S=(\d+)\]\s*)?(?:\[(SID|BID)=([^\]]+)\]\s*)?(.*)$/;

  const TIME_TAIL_RE = /\s*\[Time:[^\]]+\]\s*\[\d+\]\s*$/;
  const INTERNAL_N_RE = /^\(N\s+(\d+)\)\s*(.*)$/;
  const SIP_BANNER_RE =
    /^----\s+(Incoming|Outgoing)\s+SIP\s+Message\s+(?:from|to)\s+([^\s]+)\s+(?:to|from)\s+SIPInterface\s+#(\d+)\s+\(((?:[^()]|\([^()]*\))+)\)\s+([A-Za-z0-9_-]+)(?:\s+.*)?\s+----$/;

  const SIP_REQUEST_RE =
    /^(INVITE|ACK|BYE|CANCEL|OPTIONS|REGISTER|PRACK|UPDATE|INFO|REFER|NOTIFY|SUBSCRIBE|PUBLISH|MESSAGE)\s+(\S+)\s+SIP\/2\.0$/i;
  const SIP_RESPONSE_RE = /^SIP\/2\.0\s+(\d{3})\s*(.*)$/i;
  const SIP_HEADER_RE = /^([A-Za-z0-9!#$%&'*+.^_`|~-]+)\s*:\s*(.*)$/;
  const SDP_LINE_RE = /^[a-z]=/;

  const RIBBON_LINE_RE =
    /^\[(\d{4}-\d{2}-\d{2}\s+(\d{2}:\d{2}:\d{2}),(\d+))\]\s+\d+\s+[0-9a-fA-F]+\s+(.*)$/;
  const RIBBON_MSGID_RE = /^MSGID:(\d+)\s+SIZE:(\d+)\s+PART:(\d+)-(\d+)\s*$/;
  const RIBBON_LOG_BODY_RE =
    /^(\S+)(?:\s+<PID\s+\d+>)?\s+(DEBUG|INFO|WARNING|WARN|ERROR|ERR|CRITICAL)\s+\(([^)]+)\)\s+-\s+(.*)$/;

  function detectLogVendor(rawLineStrings) {
    let ribbonScore = 0;
    let acScore = 0;
    const limit = Math.min(rawLineStrings.length, 250);
    for (let i = 0; i < limit; i++) {
      const line = rawLineStrings[i];
      if (!line) continue;
      if (
        RIBBON_LINE_RE.test(line) ||
        line.includes('com.sonus.') ||
        line.includes('SONUS SBCSWeLite') ||
        line.includes('X-MS-SBC: Ribbon')
      ) {
        ribbonScore += 2;
      }
      if (
        SYSLOG_PREFIX_RE.test(line) ||
        line.includes('[SID=') ||
        line.includes('[BID=') ||
        line.includes('---- Incoming SIP Message') ||
        line.includes('---- Outgoing SIP Message') ||
        line.includes('Audiocodes/Mediant')
      ) {
        acScore += 2;
      }
    }
    if (ribbonScore > acScore && ribbonScore > 0) return 'ribbon';
    if (acScore > 0) return 'audiocodes';
    return 'unknown';
  }

  function parseTimestampMs(timeStr) {
    if (!timeStr) return null;
    const m = timeStr.match(/^(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?$/);
    if (!m) return null;
    const h = Number(m[1]);
    const min = Number(m[2]);
    const s = Number(m[3]);
    const ms = m[4] ? Number(m[4].padEnd(3, '0').slice(0, 3)) : 0;
    return ((h * 60 + min) * 60 + s) * 1000 + ms;
  }

  function stripTimeTail(text) {
    return text.replace(TIME_TAIL_RE, '');
  }

  function extractSipUriDisplay(headerVal) {
    if (!headerVal) return { display: '', user: '', host: '', raw: '' };
    const displayMatch = headerVal.match(/^"([^"]+)"\s*</);
    const uriMatch = headerVal.match(/<sips?:([^>]+)>/i) || headerVal.match(/sips?:([^\s;>]+)/i);
    let user = '';
    let host = '';
    if (uriMatch) {
      const addr = uriMatch[1].split(';')[0];
      const atIdx = addr.indexOf('@');
      if (atIdx !== -1) {
        user = addr.slice(0, atIdx);
        host = addr.slice(atIdx + 1);
      } else {
        host = addr;
      }
    }
    return {
      display: displayMatch ? displayMatch[1] : '',
      user,
      host,
      raw: headerVal,
    };
  }

  function parseSdp(sdpLines) {
    if (!sdpLines || sdpLines.length === 0) return null;
    const sdp = {
      origin: '',
      sessionName: '',
      connectionIp: '',
      media: [],
      iceUfrag: '',
      iceLite: false,
      crypto: [],
      candidatesCount: 0,
      rawLines: sdpLines.slice(),
    };

    let currentMedia = null;
    const rtpmap = new Map();
    const fmtp = new Map();

    for (const line of sdpLines) {
      if (line.startsWith('o=')) {
        sdp.origin = line.slice(2).trim();
      } else if (line.startsWith('s=')) {
        sdp.sessionName = line.slice(2).trim();
      } else if (line.startsWith('c=')) {
        const parts = line.slice(2).trim().split(/\s+/);
        const ip = parts[parts.length - 1] || '';
        if (currentMedia) currentMedia.connectionIp = ip;
        else sdp.connectionIp = ip;
      } else if (line === 'a=ice-lite') {
        sdp.iceLite = true;
      } else if (line.startsWith('a=ice-ufrag:')) {
        sdp.iceUfrag = line.slice('a=ice-ufrag:'.length).trim();
      } else if (line.startsWith('a=candidate:')) {
        sdp.candidatesCount++;
      } else if (line.startsWith('a=crypto:')) {
        sdp.crypto.push(line.slice('a=crypto:'.length).trim());
      } else if (line.startsWith('m=')) {
        const parts = line.slice(2).trim().split(/\s+/);
        currentMedia = {
          type: parts[0] || 'audio',
          port: parts[1] || '',
          proto: parts[2] || '',
          payloadTypes: parts.slice(3),
          connectionIp: '',
          codecs: [],
          direction: '',
        };
        sdp.media.push(currentMedia);
      } else if (line.startsWith('a=rtpmap:')) {
        const m = line.match(/^a=rtpmap:(\d+)\s+(.+)$/);
        if (m) rtpmap.set(m[1], m[2].trim());
      } else if (line.startsWith('a=fmtp:')) {
        const m = line.match(/^a=fmtp:(\d+)\s+(.+)$/);
        if (m) fmtp.set(m[1], m[2].trim());
      } else if (/^a=(sendrecv|sendonly|recvonly|inactive)$/.test(line)) {
        if (currentMedia) currentMedia.direction = line.slice(2);
      }
    }

    const staticPayloads = {
      '0': 'PCMU/8000',
      '8': 'PCMA/8000',
      '9': 'G722/8000',
      '18': 'G729/8000',
    };

    for (const m of sdp.media) {
      if (!m.connectionIp) m.connectionIp = sdp.connectionIp;
      m.codecs = m.payloadTypes.map((pt) => ({
        pt,
        name: rtpmap.get(pt) || staticPayloads[pt] || `PT-${pt}`,
        fmtp: fmtp.get(pt) || '',
      }));
    }

    return sdp;
  }

  function parseSipMessageText(pending) {
    const lines = pending.lines;
    if (!lines || lines.length === 0) return null;

    // Find start line (skip leading blank lines)
    let idx = 0;
    while (idx < lines.length && !lines[idx].trim()) idx++;
    if (idx >= lines.length) return null;

    const firstLine = lines[idx].trim();
    let isRequest = false;
    let method = '';
    let requestUri = '';
    let statusCode = null;
    let statusReason = '';

    const reqMatch = firstLine.match(SIP_REQUEST_RE);
    const resMatch = firstLine.match(SIP_RESPONSE_RE);

    if (reqMatch) {
      isRequest = true;
      method = reqMatch[1].toUpperCase();
      requestUri = reqMatch[2];
    } else if (resMatch) {
      isRequest = false;
      statusCode = Number(resMatch[1]);
      statusReason = resMatch[2] || '';
    } else {
      return null;
    }

    const headers = [];
    const headerMap = {};
    const sdpLines = [];
    let inSdp = false;

    for (let i = idx + 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      if (!inSdp && SDP_LINE_RE.test(line)) {
        inSdp = true;
      }
      if (inSdp) {
        sdpLines.push(line);
      } else {
        const hm = line.match(SIP_HEADER_RE);
        if (hm) {
          const key = hm[1];
          const val = hm[2].trim();
          headers.push({ name: key, value: val });
          const lower = key.toLowerCase();
          if (!headerMap[lower]) headerMap[lower] = val;
          else headerMap[lower] += '\n' + val;
        } else if (headers.length > 0 && /^\s+/.test(line)) {
          headers[headers.length - 1].value += ' ' + line.trim();
        }
      }
    }

    const cseq = headerMap['cseq'] || '';
    const cseqMatch = cseq.match(/^\s*(\d+)\s+([A-Za-z]+)/);
    const cseqMethod = cseqMatch ? cseqMatch[2].toUpperCase() : '';
    if (!isRequest && cseqMethod) {
      method = cseqMethod;
    }

    const sdp = parseSdp(sdpLines);
    const callId = headerMap['call-id'] || headerMap['i'] || '';
    const fromParsed = extractSipUriDisplay(headerMap['from'] || headerMap['f'] || '');
    const toParsed = extractSipUriDisplay(headerMap['to'] || headerMap['t'] || '');
    const paiParsed = extractSipUriDisplay(headerMap['p-asserted-identity'] || '');

    let summaryLabel = isRequest
      ? method
      : `${statusCode} ${statusReason}`.trim();
    if (!isRequest && cseqMethod) {
      summaryLabel = `${statusCode} ${statusReason} (${cseqMethod})`.trim();
    }
    if (sdp && sdp.media.length > 0) {
      summaryLabel += ' [SDP]';
    }

    return {
      id: pending.id,
      sid: pending.sid,
      direction: pending.direction, // 'in' | 'out'
      remoteAddr: pending.remoteAddr,
      sipInterfaceId: pending.sipInterfaceId,
      sipInterfaceName: pending.sipInterfaceName,
      transport: pending.transport,
      timestamp: pending.timestamp,
      timestampMs: pending.timestampMs,
      startLine: pending.startLine,
      endLine: pending.endLine,
      firstLine,
      isRequest,
      method,
      cseqMethod,
      requestUri,
      statusCode,
      statusReason,
      summaryLabel,
      callId,
      from: fromParsed,
      to: toParsed,
      pai: paiParsed,
      cseq,
      reason: headerMap['reason'] || '',
      userAgent: headerMap['user-agent'] || headerMap['server'] || '',
      headers,
      headerMap,
      sdp,
      rawText: lines.slice(idx).join('\n'),
    };
  }

  function parsePipeRecord(text, headerColumns) {
    const trimmed = text.trim();
    if (!trimmed.startsWith('|')) return null;
    const cols = trimmed.slice(1).split('|').map((c) => c.trim());
    if (cols.length < 3) return null;
    const obj = {};
    for (let i = 0; i < cols.length; i++) {
      const key = (headerColumns && headerColumns[i]) ? headerColumns[i] : `col_${i}`;
      obj[key] = cols[i];
    }
    return obj;
  }

  const DEFAULT_CDR_COLS = [
    'SBCReportType', 'EPTyp', 'SIPCallId', 'SessionId', 'Orig',
    'SourceIp', 'SourcePort', 'DestIp', 'DestPort', 'TransportType',
    'SrcURI', 'SrcURIBeforeMap', 'DstURI', 'DstURIBeforeMap', 'Duration',
    'TrmSd', 'TrmReason', 'TrmReasonCategory', 'SetupTime', 'ConnectTime',
    'ReleaseTime', 'RedirectReason', 'RedirectURINum', 'RedirectURINumBeforeMap',
    'TxSigIPDiffServ', 'IPGroup', 'SrdId', 'SIPInterfaceId', 'ProxySetId',
    'IpProfileId', 'MediaRealmId', 'DirectMedia', 'SIPTrmReason', 'SIPTermDesc',
    'Caller', 'Callee', 'Trigger', 'LegId', 'VoiceAIConnectorName',
  ];

  function parseGatewayCdrRecord(trimmedContent) {
    const cols = trimmedContent.slice(1).split('|').map((c) => c.trim());
    if (cols.length < 36) return null;
    return {
      SBCReportType: cols[0] || 'CALL_END',
      Cid: cols[1] || '',
      SessionId: cols[2] || '',
      TrunkGroup: cols[3] || '',
      Trunk: cols[4] || '',
      BChannel: cols[5] || '',
      EPTyp: cols[8] || 'ISDN',
      Orig: cols[9] || '',
      SourceIp: cols[10] || '',
      DestIp: cols[11] || '',
      SrcURI: cols[14] || '',
      SrcURIBeforeMap: cols[15] || '',
      DstURI: cols[18] || '',
      DstURIBeforeMap: cols[19] || '',
      Duration: cols[20] || '0',
      Coder: cols[21] || '',
      Intrv: cols[22] || '',
      RemoteRtpIp: cols[23] || '',
      RemoteRtpPort: cols[24] || '',
      TrmSd: cols[25] || '',
      TrmReason: cols[26] || '',
      InPackets: cols[28] || '',
      OutPackets: cols[29] || '',
      LocalPackLoss: cols[30] || '',
      RemotePackLoss: cols[31] || '',
      SIPCallId: cols[32] || '',
      SetupTime: cols[33] || '',
      ConnectTime: cols[34] || '',
      ReleaseTime: cols[35] || '',
      Cause: cols[36] || '',
      LocalRtpIp: cols[50] || '',
      LocalRtpPort: cols[51] || '',
      TrmReasonCategory: cols[54] || '',
      SrdId: cols[56] || '',
      SIPInterfaceId: cols[57] || '',
      ProxySetId: cols[58] || '',
      MediaRealmId: cols[60] || '',
      TransportType: cols[61] || '',
      Caller: cols[14] || '',
      Callee: cols[18] || '',
      LegId: cols[1] || '1',
      SIPTrmReason: '',
      SIPTermDesc: '',
      isGatewayCdr: true,
    };
  }

  const PSTN_SIGNAL_RE = /^pstn\s+(send|recv)\s+(?:-->|<--)\s+([A-Za-z0-9_]+)(?:\(\))?[:\s]*(.*)$/i;

  function parsePstnTrunkMessage(nBody, id, sid, timestamp, lineIndex) {
    const m = nBody.match(PSTN_SIGNAL_RE);
    if (!m) return null;
    const direction = m[1].toLowerCase() === 'send' ? 'out' : 'in';
    const trunkEvent = m[2];
    const params = m[3] || '';

    const trunkMatch = params.match(/\bTrunk:(\d+)/i);
    const bchMatch = params.match(/\bBChannel:(-?\d+)/i);
    const connMatch = params.match(/\bConn(?:ID)?:(\d+)/i);
    const causeMatch = params.match(/\b(?:NetCause|Cause):(\d+)/i);
    const reasonMatch = params.match(/\bReason:(\d+)/i);
    const retCauseMatch = params.match(/\bRetCause:(\d+)/i);
    const srcPnMatch = params.match(/\bSrcPN=([^\s]+)/i);
    const dstPnMatch = params.match(/\bDstPN=([^\s]+)/i);

    const trunkId = trunkMatch ? trunkMatch[1] : '0';
    const bChannel = bchMatch && bchMatch[1] !== '-1' ? bchMatch[1] : '';
    const cause = causeMatch ? causeMatch[1] : '';
    const srcPn = srcPnMatch ? srcPnMatch[1] : '';
    const dstPn = dstPnMatch ? dstPnMatch[1] : '';

    let summaryLabel = trunkEvent;
    if (trunkEvent === 'PlaceCall' && dstPn) {
      summaryLabel = `PlaceCall (${dstPn})`;
    } else if (cause) {
      summaryLabel = `${trunkEvent} (Cause:${cause})`;
    }

    return {
      id,
      isTrunk: true,
      sid: sid || '',
      direction,
      remoteAddr: `Trunk ${trunkId}`,
      sipInterfaceId: trunkId,
      sipInterfaceName: 'ISDN / PSTN',
      transport: bChannel ? `BCh ${bChannel}` : 'Trunk',
      trunkId,
      bChannel,
      connId: connMatch ? connMatch[1] : '',
      trunkEvent,
      cause,
      reason: reasonMatch ? reasonMatch[1] : '',
      retCause: retCauseMatch ? retCauseMatch[1] : '',
      srcPn,
      dstPn,
      summaryLabel,
      timestamp,
      timestampMs: parseTimestampMs(timestamp),
      startLine: lineIndex,
      endLine: lineIndex,
      rawText: nBody,
    };
  }

  const DEFAULT_MEDIA_COLS = [
    'MediaReportType', 'SIPCallId', 'SessionId', 'Cid', 'MediaType',
    'Coder', 'Intrv', 'LocalRtpIp', 'LocalRtpPort', 'RemoteRtpIp',
    'RemoteRtpPort', 'InPackets', 'OutPackets', 'LocalPackLoss', 'RemotePackLoss',
    'RTPdelay', 'RTPjitter', 'TxRTPssrc', 'RxRTPssrc', 'LocalRFactor',
    'RemoteRFactor', 'LocalMosCQ', 'RemoteMosCQ', 'TxRTPIPDiffServ',
    'LatchedRtpIp', 'LatchedRtpPort', 'LatchedT38Ip', 'LatchedT38Port',
    'CoderTranscoding', 'LegId',
  ];

  function classifyInternalEvent(body) {
    if (/Route found\s*\(/i.test(body)) {
      return { type: 'route', level: 'info', labelKey: 'event.routeMatch', label: '路由匹配', detail: body };
    }
    if (/GetTrunkGroupId-\s*TrunkGroup:/i.test(body)) {
      return { type: 'trunk', level: 'info', labelKey: 'event.trunkRoute', label: 'Trunk 路由', detail: body };
    }
    if (/NewCallState_(?:IP2Tel|Tel2IP)/i.test(body)) {
      return { type: 'route', level: 'info', labelKey: 'event.gwDirection', label: '閘道呼叫方向', detail: body };
    }
    if (/SBCRoutesIterator:\s*Failed|No Next route found/i.test(body)) {
      return { type: 'route-fail', level: 'warn', labelKey: 'event.routeFail', label: '路由結束/未匹配', detail: body };
    }
    if (/Classification Succeeded/i.test(body)) {
      return { type: 'classify', level: 'info', labelKey: 'event.classify', label: '來源分類', detail: body };
    }
    if (/OutboundManipulate|InboundManipulate|PhoneNumber::(?:RemovePrefix|AddPrefix)|NumberMapMngr/i.test(body)) {
      return { type: 'manip', level: 'info', labelKey: 'event.manip', label: '號碼/主機變換', detail: body };
    }
    if (/Near NAT translation/i.test(body)) {
      return { type: 'nat', level: 'info', labelKey: 'event.nat', label: 'NAT 轉換', detail: body };
    }
    if (/OPEN_STREAM|StopSBCSession|DTMF transcoding|DSPUsage|OpenChannel:on Trunk|OPEN_VOICE|RTCP CLOSE report/i.test(body)) {
      return { type: 'media', level: 'info', labelKey: 'event.media', label: '媒體/通道', detail: body };
    }
    if ((/!!\s*\[ERROR\]|TransactionFail|Invalid RTCP|Error|Failed|Reject|Forbidden|Timeout/i.test(body)) && !/Stop search as no matching GRUU|Failed getting ActiveLocalIceCredentials/i.test(body)) {
      return { type: 'warn', level: 'warn', labelKey: 'event.warn', label: '告警/異常', detail: body };
    }
    return null;
  }

  function createSessionStore() {
    const sessionsMap = new Map();
    function getOrCreateSession(sid, fallbackTime, host) {
      if (!sid) return null;
      let sess = sessionsMap.get(sid);
      if (!sess) {
        sess = {
          sid,
          host: host || '',
          globalSessionId: '',
          startTime: fallbackTime || '',
          startTimeMs: parseTimestampMs(fallbackTime),
          endTime: fallbackTime || '',
          endTimeMs: parseTimestampMs(fallbackTime),
          startLine: null,
          endLine: null,
          lineCount: 0,
          sipMessages: [],
          trunkMessages: [],
          events: [],
          cdrs: [],
          mediaReports: [],
          warnings: 0,
          _cdrKeys: new Set(),
          _mediaKeys: new Set(),
        };
        sessionsMap.set(sid, sess);
      }
      if (!sess.host && host) sess.host = host;
      if (fallbackTime) {
        if (!sess.startTime) {
          sess.startTime = fallbackTime;
          sess.startTimeMs = parseTimestampMs(fallbackTime);
        }
        sess.endTime = fallbackTime;
        sess.endTimeMs = parseTimestampMs(fallbackTime);
      }
      return sess;
    }
    return { sessionsMap, getOrCreateSession };
  }

  function parseLog(text) {
    const rawLineStrings = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    // Remove trailing empty line if file ended with \n
    if (rawLineStrings.length > 0 && rawLineStrings[rawLineStrings.length - 1] === '') {
      rawLineStrings.pop();
    }

    const logVendor = detectLogVendor(rawLineStrings);
    if (logVendor === 'ribbon') {
      return parseRibbonLog(rawLineStrings);
    }
    return parseAudioCodesLog(rawLineStrings, logVendor);
  }

  function parseAudioCodesLog(rawLineStrings, logVendor) {
    const rawLines = new Array(rawLineStrings.length);
    const { sessionsMap, getOrCreateSession } = createSessionStore();
    const pendingSipByKey = new Map();
    const allSipMessages = [];
    let cdrHeaderCols = DEFAULT_CDR_COLS;
    let mediaHeaderCols = DEFAULT_MEDIA_COLS;
    let msgCounter = 0;
    let trunkCounter = 0;
    let lastGatewayCdr = null;
    const callIdToSid = new Map();
    const bidSessions = [];

    let currentContext = {
      time: '',
      timeMs: null,
      host: '',
      facility: '',
      seq: '',
      sid: '',
      bid: '',
    };

    function finalizePendingSip(key) {
      const pending = pendingSipByKey.get(key);
      if (!pending) return;
      pendingSipByKey.delete(key);
      const parsed = parseSipMessageText(pending);
      if (!parsed) return;
      allSipMessages.push(parsed);
      if (parsed.sid && parsed.callId) {
        callIdToSid.set(parsed.callId, parsed.sid);
      }
      const sessKey = parsed.sid || parsed.callId;
      const sess = getOrCreateSession(sessKey, parsed.timestamp, pending.host);
      if (sess) {
        if (!parsed.sid && parsed.callId) {
          sess._isBidFallback = true;
          bidSessions.push({ sess, startLine: pending.startLine, endLine: pending.endLine });
        }
        sess.sipMessages.push(parsed);
        if (sess.startLine === null || pending.startLine < sess.startLine) sess.startLine = pending.startLine;
        if (sess.endLine === null || pending.endLine > sess.endLine) sess.endLine = pending.endLine;
      }
    }

    for (let i = 0; i < rawLineStrings.length; i++) {
      const raw = rawLineStrings[i];
      const prefixMatch = raw.match(SYSLOG_PREFIX_RE);
      let time = currentContext.time;
      let host = currentContext.host;
      let facility = currentContext.facility;
      let sid = currentContext.sid;
      let bid = currentContext.bid;
      let isHeaderLine = false;
      let content = '';

      if (prefixMatch) {
        isHeaderLine = true;
        time = prefixMatch[1];
        host = prefixMatch[2];
        facility = prefixMatch[3];
        const seq = prefixMatch[4] || '';
        const idKind = prefixMatch[5] || '';
        const idVal = prefixMatch[6] || '';
        sid = idKind === 'SID' ? idVal : '';
        bid = idKind === 'BID' ? idVal : '';
        content = prefixMatch[7] || '';
        currentContext = {
          time,
          timeMs: parseTimestampMs(time),
          host,
          facility,
          seq,
          sid,
          bid,
        };
      } else {
        // Indented continuation or unprefixed line (e.g. /sbin/tail)
        if (/^\s{10,}/.test(raw) || /^\s*\[Time:[^\]]+\]\s*\[\d+\]\s*$/.test(raw)) {
          content = raw.trimStart();
        } else {
          // System message like /sbin/tail or orphan leading fragment
          content = raw.trim();
          sid = '';
          bid = '';
        }
      }

      const hadTimeTail = TIME_TAIL_RE.test(content);
      const cleanContent = stripTimeTail(content).trimEnd();
      const trimmedContent = cleanContent.trim();

      let lineKind = 'log';
      if (facility && /warning|err|crit|alert/i.test(facility)) {
        lineKind = 'warn';
      }

      // Check CDR / Media report header or rows
      if (trimmedContent.startsWith('|SBCReportType')) {
        cdrHeaderCols = trimmedContent.slice(1).split('|').map((c) => c.trim().replace(/\s+\(.*\)$/, ''));
        lineKind = 'cdr';
        lastGatewayCdr = null;
      } else if (trimmedContent.startsWith('|MediaReportType')) {
        mediaHeaderCols = trimmedContent.slice(1).split('|').map((c) => c.trim().replace(/\s+\(.*\)$/, ''));
        lineKind = 'cdr';
        lastGatewayCdr = null;
      } else if (trimmedContent.startsWith('|CALL_END') || trimmedContent.startsWith('|CALL_START')) {
        lineKind = 'cdr';
        lastGatewayCdr = null;
        const rawCols = trimmedContent.slice(1).split('|').map((c) => c.trim());
        const isSbcFormat = rawCols[1] === 'SBC';
        const rec = isSbcFormat
          ? parsePipeRecord(trimmedContent, cdrHeaderCols)
          : parseGatewayCdrRecord(trimmedContent);
        if (rec && rec.SessionId) {
          const sess = getOrCreateSession(rec.SessionId, time, host);
          const dedupKey = `${rec.SBCReportType}|${rec.LegId}|${rec.SIPCallId}`;
          if (sess && !sess._cdrKeys.has(dedupKey)) {
            sess._cdrKeys.add(dedupKey);
            const cdrObj = { ...rec, lineIndex: i };
            sess.cdrs.push(cdrObj);
            if (!isSbcFormat) lastGatewayCdr = cdrObj;
          }
        }
      } else if (trimmedContent.startsWith('|    |') || (lastGatewayCdr && /^\|[\s]*\|/.test(trimmedContent))) {
        lineKind = 'cdr';
        if (lastGatewayCdr) {
          const contCols = trimmedContent.slice(1).split('|').map((c) => c.trim());
          if (contCols[1]) lastGatewayCdr.SIPTrmReason = contCols[1];
          if (contCols[2]) lastGatewayCdr.SIPTermDesc = contCols[2];
          lastGatewayCdr = null;
        }
      } else if (trimmedContent.startsWith('|MEDIA_END')) {
        lineKind = 'cdr';
        lastGatewayCdr = null;
        const rec = parsePipeRecord(trimmedContent, mediaHeaderCols);
        if (rec && rec.SessionId) {
          const sess = getOrCreateSession(rec.SessionId, time, host);
          const dedupKey = `${rec.MediaReportType}|${rec.LegId}|${rec.Cid}|${rec.SIPCallId}`;
          if (sess && !sess._mediaKeys.has(dedupKey)) {
            sess._mediaKeys.add(dedupKey);
            sess.mediaReports.push({ ...rec, lineIndex: i });
          }
        }
      }

      const pendingKey = sid || '__nosid__';
      const activePending = pendingSipByKey.get(pendingKey);

      const nMatch = trimmedContent.match(INTERNAL_N_RE);
      if (nMatch) {
        // An internal (N ...) line always terminates any pending SIP message for this SID
        if (activePending) {
          finalizePendingSip(pendingKey);
        }
        const nBody = nMatch[2];
        const bannerMatch = nBody.match(SIP_BANNER_RE);
        if (bannerMatch) {
          lineKind = 'sip-banner';
          msgCounter++;
          pendingSipByKey.set(pendingKey, {
            id: `sip-${msgCounter}`,
            sid: sid || '',
            host,
            direction: bannerMatch[1].toLowerCase() === 'incoming' ? 'in' : 'out',
            remoteAddr: bannerMatch[2],
            sipInterfaceId: bannerMatch[3],
            sipInterfaceName: bannerMatch[4],
            transport: bannerMatch[5],
            timestamp: time,
            timestampMs: parseTimestampMs(time),
            startLine: i,
            endLine: i,
            lines: [],
            lastHadTimeTail: hadTimeTail,
          });
        } else if (sid) {
          const sess = getOrCreateSession(sid, time, host);
          if (sess) {
            const gsidMatch = nBody.match(/Global session ID:\s*([0-9a-fA-F]+)/);
            if (gsidMatch) sess.globalSessionId = gsidMatch[1];

            const pstnMsg = parsePstnTrunkMessage(nBody, `trunk-${++trunkCounter}`, sid, time, i);
            if (pstnMsg) {
              lineKind = 'trunk';
              sess.trunkMessages.push(pstnMsg);
            }

            const ev = classifyInternalEvent(nBody);
            if (ev) {
              sess.events.push({
                ...ev,
                time,
                lineIndex: i,
              });
              if (ev.level === 'warn') sess.warnings++;
            }
          }
        }
      } else if (trimmedContent === '') {
        // Ignore pure [Time:...] [seq] trailer lines or blank lines inside an active SIP message
        if (activePending && hadTimeTail) {
          activePending.lastHadTimeTail = true;
        }
      } else if (
        activePending &&
        !trimmedContent.startsWith('States:') &&
        !trimmedContent.startsWith('-> ') &&
        !trimmedContent.startsWith('(#') &&
        !trimmedContent.startsWith('|') &&
        !trimmedContent.startsWith('/sbin/')
      ) {
        // Continuation of active SIP message for this SID!
        lineKind = 'sip';
        activePending.endLine = i;

        const looksLikeNewSipOrSdpLine =
          SIP_REQUEST_RE.test(trimmedContent) ||
          SIP_RESPONSE_RE.test(trimmedContent) ||
          SIP_HEADER_RE.test(trimmedContent) ||
          SDP_LINE_RE.test(trimmedContent);

        if (
          activePending.lastHadTimeTail &&
          activePending.lines.length > 0 &&
          !looksLikeNewSipOrSdpLine
        ) {
          // Reassemble token split across [Time:...] syslog packets
          activePending.lines[activePending.lines.length - 1] += trimmedContent;
        } else {
          activePending.lines.push(trimmedContent);
        }
        activePending.lastHadTimeTail = hadTimeTail;
      } else {
        if (activePending && !trimmedContent.startsWith('/sbin/')) {
          finalizePendingSip(pendingKey);
        }
        if (sid && lineKind === 'warn') {
          const sess = getOrCreateSession(sid, time, host);
          if (sess) {
            sess.warnings++;
            sess.events.push({
              type: 'warn',
              level: 'warn',
              labelKey: 'event.syslogWarn',
              label: 'Syslog 告警',
              detail: trimmedContent,
              time,
              lineIndex: i,
            });
          }
        }
      }

      if (sid) {
        const sess = getOrCreateSession(sid, time, host);
        if (sess) {
          if (sess.startLine === null) sess.startLine = i;
          sess.endLine = i;
          sess.lineCount++;
        }
      }

      rawLines[i] = {
        index: i,
        raw,
        time,
        host,
        facility,
        sid,
        bid,
        isHeaderLine,
        kind: lineKind,
      };
    }

    // Flush any remaining pending SIP messages
    for (const key of Array.from(pendingSipByKey.keys())) {
      finalizePendingSip(key);
    }

    // Merge [BID=...] fallback sessions into matching [SID=...] sessions via Call-ID
    for (const { sess: bidSess, startLine, endLine } of bidSessions) {
      if (bidSess._isBidFallback && callIdToSid.has(bidSess.sid)) {
        const targetSid = callIdToSid.get(bidSess.sid);
        const targetSess = sessionsMap.get(targetSid);
        if (targetSess && targetSess !== bidSess) {
          for (const m of bidSess.sipMessages) {
            m.sid = targetSid;
            targetSess.sipMessages.push(m);
          }
          for (let ln = startLine; ln <= endLine && ln < rawLines.length; ln++) {
            if (!rawLines[ln].sid) rawLines[ln].sid = targetSid;
          }
          targetSess.sipMessages.sort((a, b) => a.startLine - b.startLine);
          if (targetSess.startLine === null || startLine < targetSess.startLine) targetSess.startLine = startLine;
          if (targetSess.endLine === null || endLine > targetSess.endLine) targetSess.endLine = endLine;
          sessionsMap.delete(bidSess.sid);
        }
      }
    }

    return finalizeResult(sessionsMap, rawLines, allSipMessages, logVendor);
  }

  function inferRibbonTransport(connName, port, lines) {
    if (connName) {
      if (/TLS/i.test(connName)) return 'TLS';
      if (/UDP/i.test(connName)) return 'UDP';
      if (/TCP/i.test(connName)) return 'TCP';
    }
    if (lines) {
      for (const l of lines) {
        const vm = l.match(/^Via:\s*SIP\/2\.0\/([A-Za-z]+)/i);
        if (vm) return vm[1].toUpperCase();
      }
    }
    return port === '5061' ? 'TLS' : 'UDP';
  }

  function classifyRibbonEvent(level, comp, body) {
    if (level === 'ERROR' || level === 'ERR' || level === 'CRITICAL' || level === 'WARNING' || level === 'WARN') {
      return { type: 'warn', level: 'warn', label: `Ribbon ${level}`, detail: body };
    }
    if (/Using table\s+.+\s+to route call|First route response:|Requesting call route/i.test(body)) {
      return { type: 'route', level: 'info', labelKey: 'event.routeMatch', label: '路由匹配', detail: body };
    }
    if (/Transformation table\(.+\)\s+is a\s+(SUCCESS|FAILURE)|Regex replacement output/i.test(body)) {
      const isFail = /FAILURE/i.test(body);
      return { type: 'manip', level: isFail ? 'info' : 'info', labelKey: 'event.manipNum', label: '號碼變換', detail: body };
    }
    if (/HandleCCSetup:Destination from initInvite/i.test(body)) {
      return { type: 'route', level: 'info', labelKey: 'event.targetAddr', label: '目標位址', detail: body };
    }
    if (/SelectLocalIP:.*Using NAT/i.test(body)) {
      return { type: 'nat', level: 'info', labelKey: 'event.natMap', label: 'NAT 映射', detail: body };
    }
    if (/ProcessRTPProxyPayload|ManageLicense/i.test(body)) {
      return { type: 'media', level: 'info', labelKey: 'event.mediaRes', label: '媒體/資源', detail: body };
    }
    return null;
  }

  function reassembleRibbonParts(parts) {
    const combined = [];
    for (const partLines of parts) {
      // Trim leading/trailing empty separator lines added around each PART block
      let s = 0;
      let e = partLines.length - 1;
      while (s <= e && partLines[s].trim() === '') s++;
      while (e >= s && partLines[e].trim() === '') e--;
      if (s > e) continue;

      const slice = partLines.slice(s, e + 1);
      if (combined.length === 0) {
        combined.push(...slice);
        continue;
      }

      const first = slice[0];
      const looksLikeNewLine =
        SIP_REQUEST_RE.test(first) ||
        SIP_RESPONSE_RE.test(first) ||
        SIP_HEADER_RE.test(first) ||
        SDP_LINE_RE.test(first);

      if (!looksLikeNewLine) {
        combined[combined.length - 1] += first;
        for (let k = 1; k < slice.length; k++) {
          combined.push(slice[k]);
        }
      } else {
        combined.push(...slice);
      }
    }
    return combined;
  }

  function parseRibbonLog(rawLineStrings) {
    const rawLines = new Array(rawLineStrings.length);
    const { sessionsMap, getOrCreateSession } = createSessionStore();
    const allSipMessages = [];

    const callIdToGcid = new Map();
    const sgNameMap = new Map();
    const partsByMsgId = new Map();
    const completedMsgQueue = [];
    const pendingEvents = [];

    let lastOutBanner = null;
    let lastInBanner = null;
    let activePart = null;
    let activeRouteCid = '';
    let detectedHost = '';
    let msgCounter = 0;

    function flushPart() {
      if (!activePart) return;
      const entry = partsByMsgId.get(activePart.msgid);
      if (entry) {
        entry.parts.push(activePart.lines);
        entry.endLine = activePart.endLine;
        if (entry.parts.length >= entry.totalParts) {
          partsByMsgId.delete(activePart.msgid);
          completedMsgQueue.push(entry);
        }
      }
      activePart = null;
    }

    for (let i = 0; i < rawLineStrings.length; i++) {
      const raw = rawLineStrings[i];
      const lineMatch = raw.match(RIBBON_LINE_RE);

      if (!lineMatch) {
        let kind = 'log';
        if (activePart) {
          activePart.lines.push(raw);
          activePart.endLine = i;
          if (raw.trim() !== '') kind = 'sip';
        }
        rawLines[i] = {
          index: i,
          raw,
          time: activePart ? activePart.timestamp : '',
          host: detectedHost,
          facility: '',
          sid: '',
          bid: '',
          isHeaderLine: false,
          kind,
        };
        continue;
      }

      // New timestamped line terminates any active MSGID body collection
      if (activePart) {
        flushPart();
      }

      const time = `${lineMatch[2]}.${lineMatch[3]}`;
      const rest = lineMatch[4];
      let kind = 'log';
      let lineCid = '';

      const msgIdMatch = rest.match(RIBBON_MSGID_RE);
      if (msgIdMatch) {
        kind = 'sip-banner';
        const msgid = msgIdMatch[1];
        const size = Number(msgIdMatch[2]);
        const partNum = Number(msgIdMatch[3]);
        const totalParts = Number(msgIdMatch[4]);

        let entry = partsByMsgId.get(msgid);
        if (!entry) {
          // Pick closest preceding transport banner (outgoing or incoming)
          let meta = null;
          if (lastOutBanner && (!lastInBanner || lastOutBanner.line >= lastInBanner.line) && i - lastOutBanner.line <= 6) {
            meta = lastOutBanner;
          } else if (lastInBanner && i - lastInBanner.line <= 6) {
            meta = lastInBanner;
          }
          entry = {
            msgid,
            size,
            totalParts,
            timestamp: time,
            timestampMs: parseTimestampMs(time),
            startLine: meta ? meta.line : i,
            endLine: i,
            direction: meta ? meta.direction : 'in',
            localAddr: meta ? meta.localAddr : '',
            remoteAddr: meta ? meta.remoteAddr : '',
            gcid: meta ? meta.gcid : '',
            connName: meta ? meta.connName : '',
            ifId: meta ? meta.ifId : '',
            parts: [],
          };
          partsByMsgId.set(msgid, entry);
        }

        activePart = {
          msgid,
          partNum,
          totalParts,
          timestamp: time,
          endLine: i,
          lines: [],
        };
      } else {
        const bodyMatch = rest.match(RIBBON_LOG_BODY_RE);
        if (bodyMatch) {
          const comp = bodyMatch[1];
          const level = bodyMatch[2];
          const body = bodyMatch[4];

          if (level === 'ERROR' || level === 'ERR' || level === 'CRITICAL' || level === 'WARNING' || level === 'WARN') {
            kind = 'warn';
          }

          // Track SG names
          const sgDef = body.match(/SG:\s*(\d+)\s+\(([^)]+)\)/);
          if (sgDef) {
            sgNameMap.set(sgDef[1], sgDef[2]);
          }

          // Outgoing SIP transport banner
          const outMatch = body.match(
            /sending from \[([^\]]+)\]:(\d+)\s+to\s+\[([^\]]+)\]:(\d+)\s+GCID=(\d+),\s*size=\d+\s+over\s+(\S+)\s+attempt\(\d+\)\s+\(If:(\d+)\)/
          );
          if (outMatch) {
            kind = 'sip-banner';
            if (!detectedHost) detectedHost = outMatch[1];
            const gcidVal = outMatch[5] !== '0' ? outMatch[5] : '';
            if (gcidVal) lineCid = gcidVal;
            lastOutBanner = {
              line: i,
              direction: 'out',
              localAddr: `${outMatch[1]}:${outMatch[2]}`,
              localPort: outMatch[2],
              remoteAddr: `${outMatch[3]}:${outMatch[4]}`,
              gcid: gcidVal,
              connName: outMatch[6],
              ifId: outMatch[7],
            };
          }

          // Incoming SIP transport banner
          const inMatch = body.match(
            /(?:tlDataReceived:Received|DataReadCB:Incoming)\s+message\s+on\s+\[([^\]]+)\]:(\d+)\s+from\s+\[([^\]]+)\](?:\s+after CRLF is truncated)?:(\d+)/
          );
          if (inMatch) {
            kind = 'sip-banner';
            if (!detectedHost) detectedHost = inMatch[1];
            lastInBanner = {
              line: i,
              direction: 'in',
              localAddr: `${inMatch[1]}:${inMatch[2]}`,
              localPort: inMatch[2],
              remoteAddr: `${inMatch[3]}:${inMatch[4]}`,
              gcid: '',
              connName: '',
              ifId: '',
            };
          }

          // AddSession GCID <-> Call-ID mapping
          const addSessMatch = body.match(/AddSession\s+GCID:\s*(\d+)\s+Call ID:\s*([^\s,]+)/);
          if (addSessMatch && addSessMatch[1] !== '0') {
            callIdToGcid.set(addSessMatch[2], addSessMatch[1]);
            lineCid = addSessMatch[1];
          }

          const cidMatch = body.match(/\[CID:(\d+)\]/) || body.match(/GCID[=:]\s*(\d+)/);
          if (cidMatch && cidMatch[1] !== '0') {
            lineCid = cidMatch[1];
          }

          if (/Sent REQ message:MSG_CR_ROUTE/i.test(body) && lineCid) {
            activeRouteCid = lineCid;
          } else if (/Received RSP MSG_CR_ROUTE_ACK/i.test(body)) {
            activeRouteCid = '';
          }

          const eventCid = lineCid || (comp === 'com.sonus.sbc.route' ? activeRouteCid : '');
          const ev = classifyRibbonEvent(level, comp, body);
          if (ev && eventCid) {
            pendingEvents.push({ ...ev, cid: eventCid, time, lineIndex: i });
          }
        }
      }

      rawLines[i] = {
        index: i,
        raw,
        time,
        host: detectedHost,
        facility: '',
        sid: lineCid ? `GCID:${lineCid}` : '',
        bid: '',
        isHeaderLine: true,
        kind,
      };
    }

    if (activePart) flushPart();
    // Flush any remaining incomplete parts
    for (const entry of partsByMsgId.values()) {
      completedMsgQueue.push(entry);
    }

    // Parse all reassembled SIP packets and build Call-ID -> GCID index
    const parsedPackets = [];
    for (const entry of completedMsgQueue) {
      const lines = reassembleRibbonParts(entry.parts);
      if (lines.length === 0) continue;
      msgCounter++;
      const transport = inferRibbonTransport(entry.connName, entry.localAddr.split(':')[1], lines);
      const parsed = parseSipMessageText({
        id: `sip-${msgCounter}`,
        sid: entry.gcid ? `GCID:${entry.gcid}` : '',
        direction: entry.direction,
        remoteAddr: entry.remoteAddr || 'unknown',
        sipInterfaceId: entry.ifId || '',
        sipInterfaceName: entry.ifId ? `If:${entry.ifId}` : '',
        transport,
        timestamp: entry.timestamp,
        timestampMs: entry.timestampMs,
        startLine: entry.startLine,
        endLine: entry.endLine,
        lines,
      });
      if (!parsed) continue;
      if (entry.gcid && parsed.callId) {
        callIdToGcid.set(parsed.callId, entry.gcid);
      }
      parsedPackets.push({ parsed, entry });
    }

    // Build consistent interface labels per remote IP/transport so incoming & outgoing share one column
    const remoteKeyToIf = new Map();
    for (const { parsed, entry } of parsedPackets) {
      const remoteIp = (parsed.remoteAddr || '').split(':')[0];
      const rk = `${remoteIp}|${parsed.transport}`;
      if (entry.ifId && !remoteKeyToIf.has(rk)) {
        remoteKeyToIf.set(rk, `If:${entry.ifId}`);
      }
      const fromSgidMatch = (parsed.headerMap['from'] || '').match(/;sgid=(\d+)/i);
      if (fromSgidMatch) {
        const sgId = fromSgidMatch[1];
        const sgLabel = sgNameMap.has(sgId) ? `SG(${sgId}) ${sgNameMap.get(sgId)}` : `SG(${sgId})`;
        remoteKeyToIf.set(rk, sgLabel);
      }
    }

    // Resolve final SID (GCID:<N> for calls, Call-ID for standalone OPTIONS/REGISTER/etc.)
    for (const { parsed, entry } of parsedPackets) {
      let gcid = entry.gcid;
      if (!gcid && parsed.callId && callIdToGcid.has(parsed.callId)) {
        gcid = callIdToGcid.get(parsed.callId);
      }
      const sid = gcid ? `GCID:${gcid}` : (parsed.callId || `MSG:${entry.msgid}`);
      parsed.sid = sid;

      const remoteIp = (parsed.remoteAddr || '').split(':')[0];
      const rk = `${remoteIp}|${parsed.transport}`;
      if (remoteKeyToIf.has(rk)) {
        parsed.sipInterfaceName = remoteKeyToIf.get(rk);
      } else if (!parsed.sipInterfaceName && parsed.transport === 'TLS' && sgNameMap.has('1')) {
        parsed.sipInterfaceName = `SG(1) ${sgNameMap.get('1')}`;
      } else if (!parsed.sipInterfaceName) {
        parsed.sipInterfaceName = 'SIP';
      }

      allSipMessages.push(parsed);
      const sess = getOrCreateSession(sid, parsed.timestamp, detectedHost || entry.localAddr.split(':')[0]);
      if (sess) {
        sess.sipMessages.push(parsed);
        if (sess.startLine === null || entry.startLine < sess.startLine) sess.startLine = entry.startLine;
        if (sess.endLine === null || entry.endLine > sess.endLine) sess.endLine = entry.endLine;
      }

      // Mark rawLines range with resolved sid so "仅看当前 SID" works in RAW view
      for (let ln = entry.startLine; ln <= entry.endLine && ln < rawLines.length; ln++) {
        if (!rawLines[ln].sid) rawLines[ln].sid = sid;
      }
    }

    // Attach internal events to sessions
    for (const ev of pendingEvents) {
      const sid = `GCID:${ev.cid}`;
      const sess = sessionsMap.get(sid);
      if (sess) {
        sess.events.push({
          type: ev.type,
          level: ev.level,
          labelKey: ev.labelKey,
          label: ev.label,
          detail: ev.detail,
          time: ev.time,
          lineIndex: ev.lineIndex,
        });
        if (ev.level === 'warn') sess.warnings++;
        if (rawLines[ev.lineIndex] && !rawLines[ev.lineIndex].sid) {
          rawLines[ev.lineIndex].sid = sid;
        }
      }
    }

    // Sort each session's SIP messages and events chronologically by line index
    for (const sess of sessionsMap.values()) {
      sess.sipMessages.sort((a, b) => a.startLine - b.startLine);
      sess.events.sort((a, b) => a.lineIndex - b.lineIndex);
    }

    return finalizeResult(sessionsMap, rawLines, allSipMessages, 'ribbon');
  }

  function finalizeResult(sessionsMap, rawLines, allSipMessages, logVendor) {
    const sessions = [];
    for (const sess of sessionsMap.values()) {
      delete sess._cdrKeys;
      delete sess._mediaKeys;

      const trunkMsgs = sess.trunkMessages || [];
      if (sess.sipMessages.length === 0 && trunkMsgs.length === 0 && sess.cdrs.length === 0 && sess.events.length === 0) {
        continue;
      }

      // Extract trunk metadata (Trunk ID, BChannel, TrunkGroup, Gateway IP2Tel/Tel2IP)
      let trunkId = '';
      let bChannel = '';
      let trunkGroupId = '';
      let gwDirection = '';
      for (const tm of trunkMsgs) {
        if (!trunkId && tm.trunkId !== undefined) trunkId = tm.trunkId;
        if (!bChannel && tm.bChannel) bChannel = tm.bChannel;
      }
      for (const ev of sess.events) {
        const tgM = ev.detail.match(/GetTrunkGroupId-\s*TrunkGroup:(\d+)/);
        if (tgM && !trunkGroupId) trunkGroupId = tgM[1];
        const dirM = ev.detail.match(/NewCallState_(IP2Tel|Tel2IP)/);
        if (dirM && !gwDirection) gwDirection = dirM[1];
        const ocM = ev.detail.match(/OpenChannel:on Trunk\s+(\d+)\s+BChannel:(\d+)/);
        if (ocM) {
          if (!trunkId) trunkId = ocM[1];
          if (!bChannel) bChannel = ocM[2];
        }
      }
      for (const cdr of sess.cdrs) {
        if (!trunkId && cdr.Trunk) trunkId = cdr.Trunk;
        if (!bChannel && cdr.BChannel) bChannel = cdr.BChannel;
        if (!trunkGroupId && cdr.TrunkGroup) trunkGroupId = cdr.TrunkGroup;
      }

      // Normalize Trunk message interface/channel labels so all Trunk messages share one column
      for (const tm of trunkMsgs) {
        if (!tm.bChannel && bChannel) tm.bChannel = bChannel;
        if (trunkGroupId) tm.trunkGroupId = trunkGroupId;
        tm.sipInterfaceName = trunkGroupId ? `ISDN / TG:${trunkGroupId}` : 'ISDN / PSTN';
        tm.transport = tm.bChannel ? `BCh ${tm.bChannel}` : 'Trunk';
      }

      const flowMessages = [...sess.sipMessages, ...trunkMsgs].sort((a, b) => a.startLine - b.startLine);

      const hasInvite = sess.sipMessages.some((m) => m.method === 'INVITE');
      const hasRedirect =
        sess.sipMessages.some((m) => !m.isRequest && m.statusCode >= 300 && m.statusCode < 400) ||
        sess.cdrs.some((c) => c.RedirectReason && c.RedirectReason !== '-1' && c.RedirectReason !== '');
      const hasRefer = sess.sipMessages.some((m) => m.method === 'REFER');
      const hasRegister = sess.sipMessages.some((m) => m.method === 'REGISTER');
      const hasOptions = sess.sipMessages.some((m) => m.method === 'OPTIONS');
      const hasSubscribe = sess.sipMessages.some((m) => m.method === 'SUBSCRIBE' || m.method === 'NOTIFY');
      const hasTrunk =
        trunkMsgs.length > 0 ||
        sess.cdrs.some((c) => Boolean(c.Trunk || c.TrunkGroup || c.EPTyp === 'ISDN')) ||
        sess.events.some((e) => e.type === 'trunk');

      const inviteMsg = sess.sipMessages.find((m) => m.isRequest && m.method === 'INVITE');
      const firstReq = sess.sipMessages.find((m) => m.isRequest);
      const primaryMethod = inviteMsg
        ? 'INVITE'
        : (firstReq ? firstReq.method : (sess.sipMessages[0] ? sess.sipMessages[0].method : 'LOG'));

      // Extract caller / callee
      let caller = '';
      let callee = '';
      if (inviteMsg) {
        caller = inviteMsg.pai.user || inviteMsg.from.user || inviteMsg.from.display || inviteMsg.from.host || '';
        callee = inviteMsg.to.user || inviteMsg.to.host || '';
      } else if (sess.cdrs.length > 0) {
        caller = sess.cdrs[0].Caller || sess.cdrs[0].SrcURI || '';
        callee = sess.cdrs[0].DstURI || '';
      } else if (firstReq) {
        caller = firstReq.from.user || firstReq.from.host || '';
        callee = firstReq.to.user || firstReq.to.host || '';
      }

      // Clean trailing @domain if CDR URI
      const shortCallee = callee.includes('@') ? callee.split('@')[0] : callee;
      const shortCaller = caller.includes('@') ? caller.split('@')[0] : caller;

      // Determine status
      let statusCategory = 'other';
      let statusLabel = primaryMethod;
      let statusKey = '';
      let statusArgs = null;
      let durationSec = null;

      if (sess.cdrs.length > 0) {
        const cdr = sess.cdrs[0];
        const dur = Number(cdr.Duration);
        if (!Number.isNaN(dur) && dur >= 0) durationSec = dur;
        const cat = cdr.TrmReasonCategory || '';
        if (cat === 'NORMAL_CALL_CLEAR' || (dur > 0)) {
          statusCategory = 'connected';
          statusKey = 'status.connected';
          statusArgs = { dur };
          statusLabel = `已接通 · ${dur}s`;
        } else if (cat === 'NO_ANSWER' || cdr.SIPTrmReason === 'CANCEL') {
          statusCategory = 'cancelled';
          statusKey = 'status.cancelled';
          statusLabel = '未接聽 / CANCEL';
        } else if (cat) {
          statusCategory = 'failed';
          statusLabel = cat;
        }
      } else if (primaryMethod === 'INVITE') {
        const has200Invite = sess.sipMessages.some((m) => !m.isRequest && m.statusCode === 200 && m.cseqMethod === 'INVITE');
        const redirResp = sess.sipMessages.find((m) => !m.isRequest && m.statusCode >= 300 && m.statusCode < 400);
        const hasCancel = sess.sipMessages.some((m) => (m.isRequest && m.method === 'CANCEL') || (!m.isRequest && m.statusCode === 487));
        const errResp = sess.sipMessages.find((m) => !m.isRequest && m.statusCode >= 400 && m.statusCode !== 487);
        if (has200Invite) {
          statusCategory = 'connected';
          statusLabel = '200 OK';
        } else if (hasCancel) {
          statusCategory = 'cancelled';
          statusLabel = '487 CANCEL';
        } else if (redirResp) {
          statusCategory = 'redirect';
          statusLabel = `${redirResp.statusCode} ${redirResp.statusReason}`.trim();
        } else if (errResp) {
          statusCategory = 'failed';
          statusLabel = `${errResp.statusCode} ${errResp.statusReason}`.trim();
        } else {
          statusCategory = 'ongoing';
          statusKey = 'status.ongoing';
          statusLabel = '進行中 / 未完成';
        }
      } else if (primaryMethod === 'OPTIONS') {
        const ok = sess.sipMessages.some((m) => !m.isRequest && m.statusCode === 200);
        const err = sess.sipMessages.find((m) => !m.isRequest && m.statusCode >= 400);
        statusCategory = ok ? 'options-ok' : (err ? 'failed' : 'other');
        statusLabel = ok ? '200 OK' : (err ? `${err.statusCode}` : 'OPTIONS');
      } else if (primaryMethod === 'REGISTER') {
        const ok = sess.sipMessages.some((m) => !m.isRequest && m.statusCode === 200);
        const unauth = sess.sipMessages.some((m) => !m.isRequest && (m.statusCode === 401 || m.statusCode === 407));
        const err = sess.sipMessages.find((m) => !m.isRequest && m.statusCode >= 400 && m.statusCode !== 401 && m.statusCode !== 407);
        statusCategory = ok ? 'connected' : (err ? 'failed' : 'other');
        if (ok) {
          statusKey = 'status.regOk';
          statusLabel = '200 註冊成功';
        } else if (err) {
          statusLabel = `${err.statusCode}`;
        } else if (unauth) {
          statusKey = 'status.regAuth';
          statusLabel = '401/407 鑑權';
        } else {
          statusLabel = 'REGISTER';
        }
      } else if (primaryMethod === 'REFER' || primaryMethod === 'SUBSCRIBE' || primaryMethod === 'NOTIFY') {
        const ok = sess.sipMessages.find((m) => !m.isRequest && m.statusCode >= 200 && m.statusCode < 300);
        const err = sess.sipMessages.find((m) => !m.isRequest && m.statusCode >= 400);
        statusCategory = ok ? 'connected' : (err ? 'failed' : 'other');
        statusLabel = ok ? `${ok.statusCode} ${ok.statusReason}`.trim() : (err ? `${err.statusCode} ${err.statusReason}`.trim() : primaryMethod);
      } else {
        const redir = sess.sipMessages.find((m) => !m.isRequest && m.statusCode >= 300 && m.statusCode < 400);
        const err = sess.sipMessages.find((m) => !m.isRequest && m.statusCode >= 400);
        if (redir) {
          statusCategory = 'redirect';
          statusLabel = `${redir.statusCode} ${redir.statusReason}`.trim();
        } else if (err) {
          statusCategory = 'failed';
          statusLabel = `${err.statusCode} ${err.statusReason}`.trim();
        }
      }

      // Extract route summary e.g. "SIP -> Teams" or Ribbon route table / SG
      let routeSummary = '';
      for (const ev of sess.events) {
        const rm = ev.detail.match(/IP Group\s+\d+\s*->\s*\d+\s*\(((?:[^()]|\([^()]*\))+)\)/);
        if (rm) {
          routeSummary = rm[1];
          break;
        }
        const ribRoute = ev.detail.match(/Using table\s+(.+?)\s+to route call/);
        if (ribRoute) {
          routeSummary = ribRoute[1];
          break;
        }
      }
      if (!routeSummary && hasTrunk) {
        const sipIfNames = Array.from(new Set(sess.sipMessages.map((m) => m.sipInterfaceName).filter(Boolean)));
        const sipSide = sipIfNames[0] || 'SIP';
        const trunkParts = [`Trunk ${trunkId || '0'}`];
        const trunkSub = [];
        if (trunkGroupId) trunkSub.push(`TG:${trunkGroupId}`);
        if (bChannel) trunkSub.push(`BCh ${bChannel}`);
        const trunkLabel = trunkSub.length > 0 ? `${trunkParts[0]} (${trunkSub.join(' · ')})` : trunkParts[0];
        routeSummary = gwDirection === 'Tel2IP' ? `${trunkLabel} → ${sipSide}` : `${sipSide} → ${trunkLabel}`;
      }
      if (!routeSummary && sess.sipMessages.length > 0) {
        const ifNames = Array.from(new Set(sess.sipMessages.map((m) => m.sipInterfaceName).filter(Boolean)));
        routeSummary = ifNames.join(' ↔ ');
      }

      // Build ordered participants for sequence diagram (includes SIP peers & PSTN Trunk)
      const sbcLabel = sess.host ? `SBC\n${sess.host}` : 'SBC';
      const leftPeers = [];
      const rightPeers = [];
      const seenPeers = new Set();

      if (flowMessages.length > 0) {
        const firstMsg = flowMessages[0];
        if (firstMsg.direction === 'in') {
          const pKey = firstMsg.isTrunk ? firstMsg.remoteAddr : `${firstMsg.remoteAddr}|${firstMsg.sipInterfaceName}|${firstMsg.transport}`;
          seenPeers.add(pKey);
          leftPeers.push({
            key: pKey,
            addr: firstMsg.remoteAddr,
            ifName: firstMsg.sipInterfaceName,
            transport: firstMsg.transport,
            isTrunk: Boolean(firstMsg.isTrunk),
            label: `${firstMsg.remoteAddr}\n${firstMsg.sipInterfaceName} (${firstMsg.transport})`,
          });
        }
        for (const m of flowMessages) {
          const pKey = m.isTrunk ? m.remoteAddr : `${m.remoteAddr}|${m.sipInterfaceName}|${m.transport}`;
          if (!seenPeers.has(pKey)) {
            seenPeers.add(pKey);
            rightPeers.push({
              key: pKey,
              addr: m.remoteAddr,
              ifName: m.sipInterfaceName,
              transport: m.transport,
              isTrunk: Boolean(m.isTrunk),
              label: `${m.remoteAddr}\n${m.sipInterfaceName} (${m.transport})`,
            });
          }
        }
      }

      const sbcVendorLabel = logVendor === 'ribbon' ? 'Ribbon SBC' : 'AudioCodes SBC';
      const participants = [
        ...leftPeers,
        { key: '__SBC__', addr: sess.host || 'SBC', ifName: sbcVendorLabel, transport: '', label: sbcLabel, isSbc: true },
        ...rightPeers,
      ];

      sessions.push({
        ...sess,
        logVendor,
        flowMessages,
        primaryMethod,
        hasInvite,
        hasRedirect,
        hasRefer,
        hasRegister,
        hasOptions,
        hasSubscribe,
        hasTrunk,
        trunkInfo: hasTrunk ? { trunkId, bChannel, trunkGroupId, gwDirection } : null,
        caller: shortCaller,
        callee: shortCallee,
        statusCategory,
        statusLabel,
        statusKey,
        statusArgs,
        durationSec,
        routeSummary,
        participants,
      });
    }

    return {
      logVendor: logVendor || 'audiocodes',
      totalLines: rawLines.length,
      rawLines,
      sessions,
      allSipMessages,
      stats: {
        totalSessions: sessions.length,
        inviteCount: sessions.filter((s) => s.hasInvite).length,
        redirectCount: sessions.filter((s) => s.hasRedirect).length,
        referCount: sessions.filter((s) => s.hasRefer).length,
        registerCount: sessions.filter((s) => s.hasRegister).length,
        optionsCount: sessions.filter((s) => s.hasOptions).length,
        subscribeCount: sessions.filter((s) => s.hasSubscribe).length,
        trunkCount: sessions.filter((s) => s.hasTrunk).length,
        failedCount: sessions.filter((s) => s.statusCategory === 'failed' || s.warnings > 0).length,
        totalSipMessages: allSipMessages.length,
      },
    };
  }

  return {
    parseLog,
    parseSdp,
    parseTimestampMs,
    extractSipUriDisplay,
    detectLogVendor,
  };
}));

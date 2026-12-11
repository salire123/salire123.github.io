# SBC Log Analyzer (`tools/sbc-log-viewer`)

A 100% browser-local Syslog and SIP call-flow analyzer for **AudioCodes SBC / Gateway** and **Ribbon SBC** logs—no backend or file uploads required.

## Features

- **Automatic Vendor Detection**: Distinguishes AudioCodes Syslog (`[SID=...]`, `[BID=...]`, SIP banners, pipe-delimited CDRs) and Ribbon SBC logs (`MSGID`/`PART` chunks, `GCID`, `com.sonus.*`).
- **Interactive SIP Ladder Diagram (`FLOW`)**: Visualizes SIP requests, responses, SDP indicators, ISDN/PSTN trunk events, timestamp deltas, and optional inline routing/manipulation/warning events.
- **Virtualized RAW Log Viewer (`RAW`)**: Smoothly renders large logs using viewport virtualization (`20px` row height), with `Current SID Only` filtering, keyword search + prev/next stepping, and clickable `[SID=...]` / `GCID` cross-links.
- **Detail Inspector**: Inspect decoded SIP headers, SDP media/codecs/SRTP/ICE, `CALL_END` / Gateway CDR & `MEDIA_END` RTP quality metrics, and internal SBC events.
- **Built-in Demo Logs**: Instant **Demo: AudioCodes** and **Demo: Ribbon** samples (works offline / on GitHub Pages without external sample files).
- **8 Themes & Bilingual UI**: Persists theme choice (`localStorage`: `sbc_viewer_theme`) and syncs `zh-Hant` / `en` language (`localStorage`: `simon_portfolio_lang` or `?lang=`).
- **Desktop & Phone Responsive**: Supports `FLOW + RAW`, `FLOW Only`, and `RAW Only` modes with draggable splitters on desktop and stacked scroll + auto-navigation on mobile (`<= 900px`).

---

## Project Structure

```text
tools/sbc-log-viewer/
├── index.html          # App shell, topbar, filter pills, FLOW + RAW panes, drop overlay
├── README.md           # Documentation & architecture guide
└── src/
    ├── i18n.js         # Bilingual dictionary (zh-Hant / en) and DOM translation helper
    ├── parser.js       # AudioCodes & Ribbon log parser, SIP/SDP/CDR/Trunk extraction
    ├── flowView.js     # SIP ladder diagram & SIP / CDR / Events detail renderers
    ├── rawView.js      # Virtualized RAW log viewport, search, and SID cross-linking
    ├── app.js          # App state, filters, themes, splitters, demo logs, event wiring
    └── styles.css      # 8 theme palettes, layout styles, and mobile responsive rules
```

Scripts are loaded in order in `index.html` using global namespaces (`SbcI18n`, `SbcParser`, `SbcFlowView`, `SbcRawViewer`) with no bundler or build step.

---

## How the Code Works

### 1. Parsing Pipeline (`src/parser.js` → `window.SbcParser`)
1. **Vendor Detection (`detectLogVendor`)**: Scans up to the first 250 lines and scores Ribbon signatures (`RIBBON_LINE_RE`, `com.sonus.`, `SONUS SBCSWeLite`, `X-MS-SBC: Ribbon`) vs. AudioCodes signatures (`SYSLOG_PREFIX_RE`, `[SID=`, `[BID=`, `---- Incoming/Outgoing SIP Message`, `Audiocodes/Mediant`).
2. **AudioCodes Parser (`parseAudioCodesLog`)**:
   - Matches syslog prefixes (`SYSLOG_PREFIX_RE`) to track `time`, `host`, `facility`, `[S=seq]`, and `[SID=...]` / `[BID=...]`.
   - Strips trailing `[Time:...] [seq]` markers and stitches SIP/SDP lines split across syslog packets.
   - Extracts `---- Incoming/Outgoing SIP Message ... ----` banners (`SIP_BANNER_RE`), PSTN trunk signaling (`PSTN_SIGNAL_RE`), internal `(N ...)` events (`classifyInternalEvent`), and pipe-delimited CDR / Media records (`|SBCReportType`, `|MediaReportType`, `|CALL_END`, `|CALL_START`, `|MEDIA_END`, and Gateway CDRs via `parseGatewayCdrRecord`).
   - Merges `[BID=...]` fallback sessions into their matching `[SID=...]` session via `Call-ID`.
3. **Ribbon Parser (`parseRibbonLog`)**:
   - Parses timestamped `RIBBON_LINE_RE` entries and multi-part `MSGID:<id> SIZE:<n> PART:<p>-<total>` SIP chunks.
   - Pairs each `MSGID` block with the nearest preceding transport banner (`tlDataReceived:Received` / `DataReadCB:Incoming` or `sending from ... GCID=...`) within 6 lines and reassembles split lines (`reassembleRibbonParts`).
   - Links `Call-ID` ↔ `GCID` (`AddSession GCID:...`), resolves Service Group labels (`SG:` / `;sgid=`), and attaches `classifyRibbonEvent` records to `GCID:<cid>` sessions.
4. **SIP & SDP Decoding (`parseSipMessageText`, `parseSdp`)**: Extracts request method / status code, `CSeq`, `Call-ID`, `From`/`To`/`P-Asserted-Identity` URIs, headers, and SDP attributes (`c=`, `m=`, `a=rtpmap`, `a=fmtp`, `a=ice-lite`, `a=ice-ufrag`, `a=candidate`, `a=crypto`, plus static payload types `0`, `8`, `9`, `18`).
5. **Session Finalization (`finalizeResult`)**: Combines SIP and trunk messages into `flowMessages`, computes filter flags (`hasInvite`, `hasRedirect`, `hasRefer`, `hasRegister`, `hasOptions`, `hasSubscribe`, `hasTrunk`), status metadata (`statusCategory`, `statusKey`, `statusLabel`), `routeSummary`, `participants`, and aggregate `stats`.

### 2. Ladder Diagram & Detail Inspector (`src/flowView.js` → `window.SbcFlowView`)
- **`renderLadder`**: Dynamically creates participant columns (`buildColumns`), optionally merging different remote ports on the same IP + interface (`mergeIpCols`). Merges `flowMessages` with key internal events (`route`, `trunk`, `route-fail`, `manip`, `warn`) when `showInlineEvents` is checked, calculates millisecond/second deltas between SIP frames, and renders directional arrows and lifelines.
- **`renderDetail`**: Renders the active inspector tab:
  - `sip`: Trunk signaling parameters or SIP headers, SDP media streams, and SRTP/ICE summary.
  - `cdr`: `CALL_END` / Gateway CDR records and `MEDIA_END` RTP packet/loss/delay/jitter reports.
  - `events`: Extracted internal SBC events with click-to-jump directly to the source line in the `RAW` pane.

### 3. Virtualized RAW Viewer (`src/rawView.js` → `window.SbcRawViewer`)
- Keeps scrolling fast even on large logs by computing visible line indices (`startPos` to `endPos` based on `ROW_HEIGHT = 20` and `BUFFER_ROWS = 12`), updating `#rawSpacer` height, and translating `#rawLinesLayer` with `translateY(...)` inside `requestAnimationFrame`.
- Maintains `displayIndices` and `origToDisplayPos` so toggling **Current SID Only** or jumping from a ladder message (`scrollToOriginalLine`) maps cleanly between original line numbers and filtered rows.
- Turns `[SID=...]`, `[CID:...]`, and `GCID=...` tokens into clickable `.raw-sid-link` elements to jump straight to that session.

### 4. Application Controller & Responsive UI (`src/app.js`, `src/i18n.js`, `src/styles.css`)
- **`app.js`**: Coordinates file upload / drag-and-drop, built-in demo logs (`BUILTIN_DEMO_AC_LOG`, `BUILTIN_DEMO_RIBBON_LOG`), search and category pill filtering, layout modes (`split`, `flow`, `raw`), desktop drag splitters, and mobile smooth scrolling (`<= 900px`). On HTTP origins, it also checks for an optional local `real-logs/audiocodestempsyslog.txt` and silently skips if absent.
- **`i18n.js`**: Translates static DOM attributes (`data-i18n*`) and dynamic labels (`labelKey`, `statusKey`) so switching between **繁體中文** and **English** updates already-loaded sessions immediately.
- **`styles.css`**: Applies theme CSS variables (`html[data-theme="..."]`) and responsive breakpoints (`1220px`, `900px`, `768px`, `480px`) that stack panes vertically and allow horizontal pill/tab scrolling on phones.

---

## Local Usage

Open `tools/sbc-log-viewer/index.html` directly or serve the repository root over HTTP:

```bash
python3 -m http.server 8000
# Then visit http://localhost:8000/tools/sbc-log-viewer/
```

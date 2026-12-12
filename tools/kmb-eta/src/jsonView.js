(function (root) {
  'use strict';

  const ROW_HEIGHT = 20;
  const BUFFER_ROWS = 12;

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function highlightJsonLine(line) {
    // Match optional leading spaces + "key": rest
    const keyMatch = line.match(/^(\s*)"([^"]+)"(\s*:\s*)(.*)$/);
    if (keyMatch) {
      const [, indent, key, colon, rest] = keyMatch;
      return `${escapeHtml(indent)}<span class="json-key">"${escapeHtml(key)}"</span>${escapeHtml(colon)}${highlightJsonValue(rest)}`;
    }
    return highlightJsonValue(line);
  }

  function highlightJsonValue(val) {
    const m = val.match(/^(\s*)(.*?)(,?)$/);
    if (!m) return escapeHtml(val);
    const [, lead, core, comma] = m;
    let htmlCore = escapeHtml(core);
    if (/^".*"$/.test(core)) {
      htmlCore = `<span class="json-str">${escapeHtml(core)}</span>`;
    } else if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(core)) {
      htmlCore = `<span class="json-num">${escapeHtml(core)}</span>`;
    } else if (core === 'true' || core === 'false') {
      htmlCore = `<span class="json-bool">${escapeHtml(core)}</span>`;
    } else if (core === 'null') {
      htmlCore = `<span class="json-null">${escapeHtml(core)}</span>`;
    }
    return `${escapeHtml(lead)}${htmlCore}${escapeHtml(comma)}`;
  }

  class JsonViewer {
    constructor(opts) {
      this.viewport = opts.viewport;
      this.spacer = opts.spacer;
      this.layer = opts.layer;

      this.lines = [];
      this.rawText = '';
      this.hlLine = -1;

      this.searchQuery = '';
      this.matchLines = [];
      this.activeMatchIdx = -1;
      this.maxLayerWidth = 0;

      this._rafPending = false;
      this.viewport.addEventListener('scroll', () => this._scheduleRender());
      window.addEventListener('resize', () => {
        this.maxLayerWidth = 0;
        this.spacer.style.minWidth = '100%';
        this._scheduleRender();
      });
    }

    setPayload(obj) {
      if (!obj) {
        this.rawText = '';
        this.lines = [];
      } else {
        this.rawText = JSON.stringify(obj, null, 2);
        this.lines = this.rawText.split('\n');
      }
      this.hlLine = -1;
      this.spacer.style.height = `${this.lines.length * ROW_HEIGHT}px`;
      this.maxLayerWidth = 0;
      this.spacer.style.minWidth = '100%';
      this.runSearch(this.searchQuery);
      this.renderNow();
    }

    getLineCount() {
      return this.lines.length;
    }

    getRawText() {
      return this.rawText;
    }

    scrollToLine(lineIdx) {
      if (lineIdx < 0 || lineIdx >= this.lines.length) return;
      this.hlLine = lineIdx;
      const viewH = this.viewport.clientHeight || 400;
      const targetTop = Math.max(0, lineIdx * ROW_HEIGHT - viewH * 0.35);
      this.viewport.scrollTop = targetTop;
      this.renderNow();
    }

    findFirstLineContaining(needle) {
      if (!needle) return -1;
      const lower = String(needle).toLowerCase();
      for (let i = 0; i < this.lines.length; i++) {
        if (this.lines[i].toLowerCase().includes(lower)) return i;
      }
      return -1;
    }

    runSearch(query) {
      this.searchQuery = (query || '').trim();
      this.matchLines = [];
      this.activeMatchIdx = -1;

      if (this.searchQuery) {
        const lowerQ = this.searchQuery.toLowerCase();
        for (let i = 0; i < this.lines.length; i++) {
          if (this.lines[i].toLowerCase().includes(lowerQ)) {
            this.matchLines.push(i);
          }
        }
        if (this.matchLines.length > 0) {
          this.activeMatchIdx = 0;
          this.scrollToLine(this.matchLines[0]);
        }
      }
      this.renderNow();
      return this.getSearchInfo();
    }

    stepSearch(delta) {
      if (this.matchLines.length === 0) return this.getSearchInfo();
      this.activeMatchIdx = (this.activeMatchIdx + delta + this.matchLines.length) % this.matchLines.length;
      this.scrollToLine(this.matchLines[this.activeMatchIdx]);
      return this.getSearchInfo();
    }

    getSearchInfo() {
      return {
        total: this.matchLines.length,
        current: this.activeMatchIdx >= 0 ? this.activeMatchIdx + 1 : 0,
      };
    }

    _scheduleRender() {
      if (this._rafPending) return;
      this._rafPending = true;
      requestAnimationFrame(() => {
        this._rafPending = false;
        this.renderNow();
      });
    }

    renderNow() {
      const total = this.lines.length;
      if (total === 0) {
        this.layer.innerHTML = '';
        this.layer.style.transform = 'translateY(0px)';
        return;
      }

      const scrollTop = this.viewport.scrollTop;
      const viewH = this.viewport.clientHeight || 500;
      const startPos = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - BUFFER_ROWS);
      const endPos = Math.min(total - 1, Math.ceil((scrollTop + viewH) / ROW_HEIGHT) + BUFFER_ROWS);

      this.layer.style.transform = `translateY(${startPos * ROW_HEIGHT}px)`;

      const activeMatchLine = this.activeMatchIdx >= 0 ? this.matchLines[this.activeMatchIdx] : -1;
      const matchSet = this.searchQuery && this.matchLines.length <= 3000 ? new Set(this.matchLines) : null;

      let html = '';
      for (let i = startPos; i <= endPos; i++) {
        const line = this.lines[i];
        let cls = 'raw-line';
        if (i === activeMatchLine) cls += ' hl-match';
        else if (i === this.hlLine) cls += ' hl-sip';
        else if (matchSet && matchSet.has(i)) cls += ' hl-sid';

        html += `<div class="${cls}"><span class="raw-ln">${i + 1}</span><span class="raw-text">${highlightJsonLine(line)}</span></div>`;
      }

      this.layer.innerHTML = html;

      const measuredW = this.layer.scrollWidth;
      if (measuredW > this.maxLayerWidth) {
        this.maxLayerWidth = measuredW;
        this.spacer.style.minWidth = `${measuredW}px`;
      }
    }
  }

  root.KmbJsonViewer = JsonViewer;
}(typeof window !== 'undefined' ? window : globalThis));

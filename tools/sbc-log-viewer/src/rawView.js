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

  class RawViewer {
    constructor(opts) {
      this.viewport = opts.viewport;
      this.spacer = opts.spacer;
      this.layer = opts.layer;
      this.onSelectSid = opts.onSelectSid || (() => {});

      this.rawLines = [];
      this.displayIndices = [];
      this.origToDisplayPos = new Map();

      this.selectedSid = '';
      this.onlySelectedSid = false;
      this.hlStart = -1;
      this.hlEnd = -1;

      this.searchQuery = '';
      this.matchDisplayPositions = [];
      this.activeMatchIdx = -1;
      this.maxLayerWidth = 0;

      this._rafPending = false;
      this.viewport.addEventListener('scroll', () => this._scheduleRender());
      window.addEventListener('resize', () => {
        this.maxLayerWidth = 0;
        this.spacer.style.minWidth = '100%';
        this._scheduleRender();
      });

      this.layer.addEventListener('click', (e) => {
        const sidEl = e.target.closest('.raw-sid-link');
        if (sidEl) {
          const sid = sidEl.getAttribute('data-sid');
          if (sid) this.onSelectSid(sid);
        }
      });
    }

    setData(rawLines) {
      this.rawLines = rawLines || [];
      this.selectedSid = '';
      this.hlStart = -1;
      this.hlEnd = -1;
      this.rebuildDisplayIndices();
      this.runSearch(this.searchQuery);
    }

    setSelection(sid, hlStart, hlEnd) {
      const sidChanged = this.selectedSid !== (sid || '');
      this.selectedSid = sid || '';
      this.hlStart = typeof hlStart === 'number' ? hlStart : -1;
      this.hlEnd = typeof hlEnd === 'number' ? hlEnd : -1;
      if (this.onlySelectedSid && sidChanged) {
        this.rebuildDisplayIndices();
        this.runSearch(this.searchQuery);
      } else {
        this.renderNow();
      }
    }

    setOnlySelectedSid(enabled) {
      if (this.onlySelectedSid === enabled) return;
      this.onlySelectedSid = enabled;
      this.rebuildDisplayIndices();
      this.runSearch(this.searchQuery);
    }

    rebuildDisplayIndices() {
      this.displayIndices = [];
      this.origToDisplayPos.clear();
      const filterSid = this.onlySelectedSid && this.selectedSid ? this.selectedSid : '';
      for (let i = 0; i < this.rawLines.length; i++) {
        if (!filterSid || this.rawLines[i].sid === filterSid) {
          this.origToDisplayPos.set(i, this.displayIndices.length);
          this.displayIndices.push(i);
        }
      }
      this.spacer.style.height = `${this.displayIndices.length * ROW_HEIGHT}px`;
      this.maxLayerWidth = 0;
      this.spacer.style.minWidth = '100%';
      this.renderNow();
    }

    getDisplayCount() {
      return this.displayIndices.length;
    }

    scrollToOriginalLine(origLineIndex) {
      if (origLineIndex < 0 || origLineIndex >= this.rawLines.length) return;
      const pos = this.origToDisplayPos.get(origLineIndex);
      if (pos === undefined) return;
      const viewH = this.viewport.clientHeight || 400;
      const targetTop = Math.max(0, pos * ROW_HEIGHT - viewH * 0.35);
      this.viewport.scrollTop = targetTop;
      this.renderNow();
    }

    runSearch(query) {
      this.searchQuery = (query || '').trim();
      this.matchDisplayPositions = [];
      this.activeMatchIdx = -1;

      if (this.searchQuery) {
        const lowerQ = this.searchQuery.toLowerCase();
        for (let pos = 0; pos < this.displayIndices.length; pos++) {
          const line = this.rawLines[this.displayIndices[pos]];
          if (line.raw.toLowerCase().includes(lowerQ)) {
            this.matchDisplayPositions.push(pos);
          }
        }
        if (this.matchDisplayPositions.length > 0) {
          this.activeMatchIdx = 0;
          this._scrollToDisplayPos(this.matchDisplayPositions[0]);
        }
      }
      this.renderNow();
      return {
        total: this.matchDisplayPositions.length,
        current: this.activeMatchIdx >= 0 ? this.activeMatchIdx + 1 : 0,
      };
    }

    stepSearch(delta) {
      const len = this.matchDisplayPositions.length;
      if (len === 0) return { total: 0, current: 0 };
      this.activeMatchIdx = (this.activeMatchIdx + delta + len) % len;
      this._scrollToDisplayPos(this.matchDisplayPositions[this.activeMatchIdx]);
      this.renderNow();
      return {
        total: len,
        current: this.activeMatchIdx + 1,
      };
    }

    _scrollToDisplayPos(pos) {
      const viewH = this.viewport.clientHeight || 400;
      this.viewport.scrollTop = Math.max(0, pos * ROW_HEIGHT - viewH * 0.4);
    }

    _scheduleRender() {
      if (this._rafPending) return;
      this._rafPending = true;
      requestAnimationFrame(() => {
        this._rafPending = false;
        this.renderNow();
      });
    }

    _formatLineContent(lineObj) {
      const t = (key) => (root.SbcI18n ? root.SbcI18n.t(key) : key);
      let html = escapeHtml(lineObj.raw);
      if (lineObj.sid) {
        if (lineObj.sid.startsWith('GCID:')) {
          const cidNum = escapeHtml(lineObj.sid.slice(5));
          const safeSid = escapeHtml(lineObj.sid);
          const jumpCallTitle = escapeHtml(t('rawJumpCallTitle'));
          html = html
            .replace(
              `[CID:${cidNum}]`,
              `<span class="raw-sid-link" data-sid="${safeSid}" title="${jumpCallTitle}">${`[CID:${cidNum}]`}</span>`
            )
            .replace(
              `GCID=${cidNum}`,
              `<span class="raw-sid-link" data-sid="${safeSid}" title="${jumpCallTitle}">${`GCID=${cidNum}`}</span>`
            )
            .replace(
              `GCID: ${cidNum}`,
              `<span class="raw-sid-link" data-sid="${safeSid}" title="${jumpCallTitle}">${`GCID: ${cidNum}`}</span>`
            );
        } else {
          const token = `[SID=${escapeHtml(lineObj.sid)}]`;
          const jumpSessTitle = escapeHtml(t('rawJumpSessionTitle'));
          html = html.replace(
            token,
            `<span class="raw-sid-link" data-sid="${escapeHtml(lineObj.sid)}" title="${jumpSessTitle}">${token}</span>`
          );
        }
      }
      return html;
    }

    renderNow() {
      const total = this.displayIndices.length;
      if (total === 0) {
        this.layer.innerHTML = '';
        this.layer.style.transform = 'translateY(0px)';
        return;
      }

      const scrollTop = this.viewport.scrollTop;
      const viewH = this.viewport.clientHeight || 600;

      const startPos = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - BUFFER_ROWS);
      const endPos = Math.min(total - 1, Math.ceil((scrollTop + viewH) / ROW_HEIGHT) + BUFFER_ROWS);

      const activeMatchPos =
        this.activeMatchIdx >= 0 ? this.matchDisplayPositions[this.activeMatchIdx] : -1;

      const fragments = [];
      for (let pos = startPos; pos <= endPos; pos++) {
        const lineObj = this.rawLines[this.displayIndices[pos]];
        const classes = ['raw-line', `kind-${lineObj.kind}`];

        if (pos === activeMatchPos) {
          classes.push('hl-match');
        } else if (this.hlStart >= 0 && lineObj.index >= this.hlStart && lineObj.index <= this.hlEnd) {
          classes.push('hl-sip');
        } else if (!this.onlySelectedSid && this.selectedSid && lineObj.sid === this.selectedSid) {
          classes.push('hl-sid');
        }

        fragments.push(
          `<div class="${classes.join(' ')}"><span class="raw-ln">${lineObj.index + 1}</span><span class="raw-txt">${this._formatLineContent(lineObj)}</span></div>`
        );
      }

      this.layer.style.transform = `translateY(${startPos * ROW_HEIGHT}px)`;
      this.layer.innerHTML = fragments.join('');

      const w = this.layer.scrollWidth;
      if (w > this.viewport.clientWidth && w > this.maxLayerWidth) {
        this.maxLayerWidth = w;
        this.spacer.style.minWidth = `${w}px`;
      }
    }
  }

  root.SbcRawViewer = RawViewer;
}(typeof self !== 'undefined' ? self : this));

(function (root) {
  'use strict';

  const HOST_ID = 'aura-floating-widget-host';

  class AuraFloatingWidget {
    constructor(options) {
      this.themesConfig = options.themesConfig;
      this.onCycleTheme = options.onCycleTheme;
      this.onSelectTheme = options.onSelectTheme;
      this.onAdjustmentsChange = options.onAdjustmentsChange;
      this.onTextStylesChange = options.onTextStylesChange;
      this.onToggleSiteRule = options.onToggleSiteRule;
      this.onWidgetStateChange = options.onWidgetStateChange;
      this.hostname = options.hostname || '';

      this.host = null;
      this.shadow = null;
      this.pillEl = null;
      this.panelEl = null;
      this.tuckTabEl = null;

      this.state = {
        themeId: 'original',
        visible: true,
        tucked: false,
        expanded: false,
        xRatio: 0.96,
        yRatio: 0.86,
        snapEdge: 'right',
        rememberPerSite: true,
        isExcluded: false,
        adjustments: {
          warmthBoost: 0,
          contrastBoost: 100,
          imageBrightness: 92,
          pdfDarkMode: true,
          pdfMode: 'ink-scan'
        },
        textStyles: {
          enabled: false,
          fontFamily: 'system',
          fontStyle: 'auto',
          fontWeight: 'default',
          lineHeightScale: 1.0
        }
      };

      this.dragState = null;
      this.resizeHandler = () => this.applyPosition();
      this.fullscreenHandler = () => this.handleFullscreen();
      this.outsideClickHandler = (e) => this.handleOutsideClick(e);
    }

    mount(initialState) {
      if (this.host) return;
      this.state = { ...this.state, ...initialState };

      const host = document.createElement('div');
      host.id = HOST_ID;
      host.setAttribute('data-aura-widget-host', 'true');
      host.style.cssText = [
        'all: initial',
        'position: fixed',
        'top: 0',
        'left: 0',
        'width: 0',
        'height: 0',
        'z-index: 2147483647',
        'pointer-events: none'
      ].join(' !important;') + ' !important;';

      const shadow = host.attachShadow({ mode: 'open' });
      shadow.innerHTML = this.getTemplate();

      const parent = document.documentElement || document.body;
      if (!parent) return;
      parent.appendChild(host);

      this.host = host;
      this.shadow = shadow;
      this.pillEl = shadow.getElementById('aura-pill');
      this.panelEl = shadow.getElementById('aura-panel');
      this.tuckTabEl = shadow.getElementById('aura-tuck-tab');

      this.bindEvents();
      this.render();
      this.applyPosition();

      window.addEventListener('resize', this.resizeHandler, { passive: true });
      document.addEventListener('fullscreenchange', this.fullscreenHandler, { passive: true });
      document.addEventListener('pointerdown', this.outsideClickHandler, true);
    }

    unmount() {
      window.removeEventListener('resize', this.resizeHandler);
      document.removeEventListener('fullscreenchange', this.fullscreenHandler);
      document.removeEventListener('pointerdown', this.outsideClickHandler, true);
      if (this.host && this.host.parentNode) {
        this.host.parentNode.removeChild(this.host);
      }
      this.host = null;
      this.shadow = null;
    }

    updateState(partial) {
      this.state = {
        ...this.state,
        ...partial,
        adjustments: {
          ...this.state.adjustments,
          ...(partial.adjustments || {})
        },
        textStyles: {
          ...this.state.textStyles,
          ...(partial.textStyles || {})
        }
      };
      if (this.shadow) {
        this.render();
        this.applyPosition();
      }
    }

    getTemplate() {
      return `
        <style>
          :host {
            all: initial;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
          }
          * {
            box-sizing: border-box;
            user-select: none;
            -webkit-user-select: none;
          }
          .aura-anchor {
            position: fixed;
            z-index: 2147483647;
            pointer-events: auto;
            touch-action: none;
          }
          .aura-pill {
            display: flex;
            align-items: center;
            gap: 8px;
            height: 40px;
            padding: 0 10px 0 8px;
            border-radius: 999px;
            background: rgba(20, 22, 28, 0.90);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1px solid rgba(255, 255, 255, 0.14);
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35), 0 2px 6px rgba(0, 0, 0, 0.25);
            color: #f3f4f6;
            cursor: grab;
            transition: transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
          }
          .aura-pill:hover {
            transform: translateY(-1px);
            box-shadow: 0 14px 34px rgba(0, 0, 0, 0.44), 0 2px 8px rgba(0, 0, 0, 0.28);
            border-color: rgba(255, 255, 255, 0.24);
          }
          .aura-pill.dragging {
            cursor: grabbing;
            transform: scale(1.03);
            transition: none;
          }
          .aura-grip {
            display: grid;
            grid-template-columns: repeat(2, 3px);
            gap: 2.5px;
            padding: 2px;
            opacity: 0.45;
          }
          .aura-grip span {
            width: 3px;
            height: 3px;
            border-radius: 50%;
            background: currentColor;
          }
          .aura-main-btn {
            display: flex;
            align-items: center;
            gap: 7px;
            border: none;
            background: transparent;
            color: inherit;
            padding: 4px 2px;
            cursor: pointer;
            font: 600 12.5px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            letter-spacing: 0.01em;
          }
          .aura-orb {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            border: 1.5px solid rgba(255, 255, 255, 0.45);
            box-shadow: 0 0 8px rgba(99, 102, 241, 0.45);
            flex-shrink: 0;
          }
          .aura-label {
            white-space: nowrap;
            max-width: 78px;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .aura-expand-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: none;
            background: rgba(255, 255, 255, 0.09);
            color: #d1d5db;
            cursor: pointer;
            font-size: 11px;
            transition: background 0.15s ease, color 0.15s ease, transform 0.15s ease;
          }
          .aura-expand-btn:hover {
            background: rgba(255, 255, 255, 0.18);
            color: #ffffff;
          }
          .aura-expand-btn.open {
            transform: rotate(180deg);
          }

          /* Tuck Tab (edge-docked minimized pill) */
          .aura-tuck-tab {
            display: none;
            align-items: center;
            justify-content: center;
            width: 28px;
            height: 44px;
            border-radius: 10px;
            background: rgba(20, 22, 28, 0.88);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.16);
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.35);
            color: #f3f4f6;
            cursor: pointer;
          }
          .aura-tuck-tab:hover {
            width: 34px;
          }

          /* Expandable Panel */
          .aura-panel {
            position: absolute;
            width: 292px;
            max-height: min(560px, calc(100vh - 68px));
            overflow-y: auto;
            padding: 12px;
            border-radius: 16px;
            background: rgba(18, 20, 26, 0.96);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.14);
            box-shadow: 0 20px 48px rgba(0, 0, 0, 0.5);
            color: #f3f4f6;
            display: none;
            flex-direction: column;
            gap: 10px;
          }
          .aura-panel.open {
            display: flex;
          }
          .aura-panel-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .aura-brand {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 13px;
            font-weight: 700;
            letter-spacing: 0.01em;
          }
          .aura-site-tag {
            font-size: 11px;
            color: #9ca3af;
            max-width: 140px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .aura-theme-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 6px;
          }
          .aura-theme-card {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 7px 8px;
            border-radius: 10px;
            border: 1px solid rgba(255, 255, 255, 0.09);
            background: rgba(255, 255, 255, 0.04);
            color: #e5e7eb;
            cursor: pointer;
            text-align: left;
            transition: background 0.14s ease, border-color 0.14s ease;
          }
          .aura-theme-card:hover {
            background: rgba(255, 255, 255, 0.09);
          }
          .aura-theme-card.active {
            border-color: #818cf8;
            background: rgba(99, 102, 241, 0.18);
            color: #ffffff;
          }
          .aura-swatch {
            width: 20px;
            height: 20px;
            border-radius: 6px;
            border: 1px solid rgba(255, 255, 255, 0.22);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .aura-swatch-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
          }
          .aura-theme-name {
            font-size: 11.5px;
            font-weight: 600;
            line-height: 1.2;
          }
          .aura-section {
            display: flex;
            flex-direction: column;
            gap: 6px;
            padding-top: 8px;
            border-top: 1px solid rgba(255, 255, 255, 0.09);
          }
          .aura-slider-row {
            display: flex;
            flex-direction: column;
            gap: 3px;
          }
          .aura-slider-head {
            display: flex;
            justify-content: space-between;
            font-size: 11px;
            color: #cbd5e1;
          }
          input[type="range"] {
            width: 100%;
            accent-color: #818cf8;
            height: 4px;
            cursor: pointer;
          }
          .aura-actions-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding-top: 6px;
            border-top: 1px solid rgba(255, 255, 255, 0.09);
          }
          .aura-btn-sm {
            flex: 1;
            border: 1px solid rgba(255, 255, 255, 0.12);
            background: rgba(255, 255, 255, 0.06);
            color: #e5e7eb;
            font-size: 10px;
            font-weight: 500;
            padding: 6px 4px;
            border-radius: 8px;
            cursor: pointer;
            white-space: nowrap;
          }
          .aura-btn-sm:hover {
            background: rgba(255, 255, 255, 0.12);
          }
          .aura-btn-sm.active {
            border-color: #f59e0b;
            color: #fde68a;
            background: rgba(245, 158, 11, 0.14);
          }
          .aura-future-note {
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 10.5px;
            color: #94a3b8;
            background: rgba(255, 255, 255, 0.03);
            padding: 5px 8px;
            border-radius: 8px;
          }
          .aura-pill-badge {
            font-size: 9.5px;
            padding: 2px 6px;
            border-radius: 999px;
            background: rgba(129, 140, 248, 0.2);
            color: #c7d2fe;
          }
          .aura-text-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 11px;
            font-weight: 600;
            color: #e5e7eb;
          }
          .aura-text-head-right {
            display: flex;
            align-items: center;
            gap: 6px;
          }
          .aura-link-btn {
            border: none;
            background: none;
            color: #a5b4fc;
            font-size: 10px;
            cursor: pointer;
            padding: 0;
            text-decoration: underline;
          }
          .aura-select {
            width: 100%;
            height: 28px;
            padding: 0 7px;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.14);
            background: rgba(255, 255, 255, 0.06);
            color: #f3f4f6;
            font-size: 11px;
            outline: none;
            cursor: pointer;
          }
          .aura-select optgroup {
            background: #14161c;
            color: #a5b4fc;
            font-weight: 600;
          }
          .aura-select option {
            background: #14161c;
            color: #f3f4f6;
            font-weight: 400;
          }
          .aura-typo-row {
            display: grid;
            grid-template-columns: 1.25fr 1fr;
            gap: 6px;
          }
          .aura-seg {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 2px;
            height: 28px;
            padding: 2px;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.12);
            background: rgba(255, 255, 255, 0.05);
          }
          .aura-seg-btn {
            border: none;
            border-radius: 6px;
            background: transparent;
            color: #cbd5e1;
            font-size: 10px;
            font-weight: 500;
            cursor: pointer;
            padding: 0;
          }
          .aura-seg-btn.active {
            background: rgba(99, 102, 241, 0.45);
            color: #ffffff;
          }
          .hidden {
            display: none !important;
          }
        </style>

        <div class="aura-anchor" id="aura-anchor">
          <div class="aura-panel" id="aura-panel">
            <div class="aura-panel-head">
              <div class="aura-brand">
                <span>AuraDarkMode</span>
              </div>
              <span class="aura-site-tag" id="aura-site-tag"></span>
            </div>

            <div class="aura-theme-grid" id="aura-theme-grid"></div>

            <div class="aura-section">
              <div class="aura-slider-row">
                <div class="aura-slider-head">
                  <span>Eye Comfort Warmth</span>
                  <span id="val-warmth">0%</span>
                </div>
                <input id="range-warmth" type="range" min="0" max="100" step="1" value="0" />
              </div>
              <div class="aura-slider-row">
                <div class="aura-slider-head">
                  <span>Contrast</span>
                  <span id="val-contrast">100%</span>
                </div>
                <input id="range-contrast" type="range" min="80" max="120" step="1" value="100" />
              </div>
              <div class="aura-slider-row">
                <div class="aura-slider-head">
                  <span>Media Brightness</span>
                  <span id="val-brightness">92%</span>
                </div>
                <input id="range-brightness" type="range" min="65" max="100" step="1" value="92" />
              </div>
            </div>

            <div class="aura-actions-row">
              <button class="aura-btn-sm" id="btn-pdf-dark" title="Cycle PDF Reader mode: Ink Scan (best for notes) → Clean Dark → Warm Night → Dimmed → Original">PDF: Ink</button>
              <button class="aura-btn-sm" id="btn-remember" title="Remember theme per website">Site: On</button>
              <button class="aura-btn-sm" id="btn-exclude" title="Disable theming on this domain">Exclude</button>
              <button class="aura-btn-sm" id="btn-tuck" title="Minimize to edge tab">Tuck</button>
            </div>

            <div class="aura-section" id="aura-text-section">
              <div class="aura-text-head">
                <span>Text Styles</span>
                <div class="aura-text-head-right">
                  <button class="aura-link-btn" id="btn-reset-text" type="button" title="Reset font & style">Reset</button>
                  <span class="aura-pill-badge" id="aura-font-count">50 styles</span>
                </div>
              </div>
              <select class="aura-select" id="select-font-family" aria-label="Font or text style"></select>
              <div class="aura-typo-row">
                <div class="aura-seg" role="group" aria-label="Text slant style">
                  <button class="aura-seg-btn" type="button" data-font-style="auto">Auto</button>
                  <button class="aura-seg-btn" type="button" data-font-style="normal">Norm</button>
                  <button class="aura-seg-btn" type="button" data-font-style="italic">Italic</button>
                </div>
                <select class="aura-select" id="select-font-weight" aria-label="Font weight">
                  <option value="default">Weight</option>
                  <option value="300">Light</option>
                  <option value="400">Regular</option>
                  <option value="500">Medium</option>
                  <option value="600">SemiBold</option>
                  <option value="700">Bold</option>
                </select>
              </div>
              <div class="aura-slider-row">
                <div class="aura-slider-head">
                  <span>Line Spacing</span>
                  <span id="val-line-height">1.00×</span>
                </div>
                <input id="range-line-height" type="range" min="0.90" max="1.60" step="0.02" value="1.00" />
              </div>
            </div>
          </div>

          <div class="aura-pill" id="aura-pill" title="Click to toggle/cycle theme • Drag to move anywhere">
            <div class="aura-grip" aria-hidden="true">
              <span></span><span></span>
              <span></span><span></span>
              <span></span><span></span>
            </div>
            <button class="aura-main-btn" id="aura-main-btn" type="button">
              <span class="aura-orb" id="aura-orb"></span>
              <span class="aura-label" id="aura-label">Off</span>
            </button>
            <button class="aura-expand-btn" id="aura-expand-btn" type="button" title="All themes & Eye Comfort">▾</button>
          </div>

          <button class="aura-tuck-tab" id="aura-tuck-tab" type="button" title="Restore AuraDarkMode widget">
            <span class="aura-orb" id="aura-tuck-orb"></span>
          </button>
        </div>
      `;
    }

    bindEvents() {
      const anchor = this.shadow.getElementById('aura-anchor');
      const mainBtn = this.shadow.getElementById('aura-main-btn');
      const expandBtn = this.shadow.getElementById('aura-expand-btn');
      const grid = this.shadow.getElementById('aura-theme-grid');
      const rangeWarmth = this.shadow.getElementById('range-warmth');
      const rangeContrast = this.shadow.getElementById('range-contrast');
      const rangeBrightness = this.shadow.getElementById('range-brightness');
      const btnPdfDark = this.shadow.getElementById('btn-pdf-dark');
      const btnRemember = this.shadow.getElementById('btn-remember');
      const btnExclude = this.shadow.getElementById('btn-exclude');
      const btnTuck = this.shadow.getElementById('btn-tuck');

      // Drag handling on the pill (distinguishes <5px click from drag)
      const startDrag = (e) => {
        if (e.button !== 0) return;
        // Do not start drag when clicking inside the expanded panel
        if (this.panelEl.contains(e.target)) return;
        const rect = anchor.getBoundingClientRect();
        this.dragState = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          originLeft: rect.left,
          originTop: rect.top,
          moved: false,
          sourceTarget: e.target
        };
        this.pillEl.setPointerCapture(e.pointerId);
      };

      const onDragMove = (e) => {
        if (!this.dragState || e.pointerId !== this.dragState.pointerId) return;
        const dx = e.clientX - this.dragState.startX;
        const dy = e.clientY - this.dragState.startY;
        if (!this.dragState.moved && Math.hypot(dx, dy) >= 5) {
          this.dragState.moved = true;
          this.pillEl.classList.add('dragging');
        }
        if (!this.dragState.moved) return;

        const box = this.getActiveBoxRect();
        const margin = 10;
        const maxLeft = Math.max(margin, window.innerWidth - box.width - margin);
        const maxTop = Math.max(margin, window.innerHeight - box.height - margin);
        const nextLeft = Math.min(maxLeft, Math.max(margin, this.dragState.originLeft + dx));
        const nextTop = Math.min(maxTop, Math.max(margin, this.dragState.originTop + dy));

        anchor.style.left = `${nextLeft}px`;
        anchor.style.top = `${nextTop}px`;
        this.positionPanel();
      };

      const endDrag = (e) => {
        if (!this.dragState || e.pointerId !== this.dragState.pointerId) return;
        const wasMoved = this.dragState.moved;
        const sourceTarget = this.dragState.sourceTarget;
        this.dragState = null;
        this.pillEl.classList.remove('dragging');
        if (this.pillEl.hasPointerCapture(e.pointerId)) {
          this.pillEl.releasePointerCapture(e.pointerId);
        }

        if (wasMoved) {
          this.commitDraggedPosition();
        } else {
          // Treat short tap on expand button vs main pill cleanly
          if (expandBtn.contains(sourceTarget)) {
            this.toggleExpanded();
          } else if (this.tuckTabEl.contains(sourceTarget)) {
            this.setTucked(false);
          } else if (mainBtn.contains(sourceTarget) || this.pillEl.contains(sourceTarget)) {
            this.onCycleTheme();
          }
        }
      };

      this.pillEl.addEventListener('pointerdown', startDrag);
      this.pillEl.addEventListener('pointermove', onDragMove);
      this.pillEl.addEventListener('pointerup', endDrag);
      this.pillEl.addEventListener('pointercancel', endDrag);

      this.tuckTabEl.addEventListener('click', () => this.setTucked(false));

      grid.addEventListener('click', (e) => {
        const card = e.target.closest('[data-theme-id]');
        if (!card) return;
        const themeId = card.getAttribute('data-theme-id');
        this.onSelectTheme(themeId);
      });

      const emitAdjustments = () => {
        const nextAdj = {
          ...this.state.adjustments,
          warmthBoost: Number(rangeWarmth.value),
          contrastBoost: Number(rangeContrast.value),
          imageBrightness: Number(rangeBrightness.value)
        };
        this.state.adjustments = nextAdj;
        this.shadow.getElementById('val-warmth').textContent = `${nextAdj.warmthBoost}%`;
        this.shadow.getElementById('val-contrast').textContent = `${nextAdj.contrastBoost}%`;
        this.shadow.getElementById('val-brightness').textContent = `${nextAdj.imageBrightness}%`;
        this.onAdjustmentsChange(nextAdj);
      };

      if (btnPdfDark) {
        const PDF_CYCLE = ['ink-scan', 'clean-dark', 'warm-night', 'dimmed', 'original'];
        const PDF_LABELS = {
          'ink-scan': 'PDF: Ink',
          'clean-dark': 'PDF: Clean',
          'warm-night': 'PDF: Warm',
          dimmed: 'PDF: Dim',
          original: 'PDF: Orig'
        };
        btnPdfDark.addEventListener('click', () => {
          const currentMode = this.state.adjustments.pdfDarkMode === false
            ? 'original'
            : (this.state.adjustments.pdfMode || 'ink-scan');
          const nextIdx = (PDF_CYCLE.indexOf(currentMode) + 1) % PDF_CYCLE.length;
          const nextMode = PDF_CYCLE[nextIdx];
          const nextAdj = {
            ...this.state.adjustments,
            pdfMode: nextMode,
            pdfDarkMode: nextMode !== 'original'
          };
          this.state.adjustments = nextAdj;
          btnPdfDark.textContent = PDF_LABELS[nextMode] || 'PDF: Ink';
          btnPdfDark.classList.toggle('active', nextMode !== 'original');
          this.onAdjustmentsChange(nextAdj);
        });
      }

      rangeWarmth.addEventListener('input', emitAdjustments);
      rangeContrast.addEventListener('input', emitAdjustments);
      rangeBrightness.addEventListener('input', emitAdjustments);

      btnRemember.addEventListener('click', () => {
        this.onToggleSiteRule('rememberPerSite');
      });

      btnExclude.addEventListener('click', () => {
        this.onToggleSiteRule('excludeSite');
      });

      btnTuck.addEventListener('click', () => {
        this.setTucked(true);
      });

      // Text Styles controls (updates typography ONLY — never triggers color recompute!)
      const fontSelect = this.shadow.getElementById('select-font-family');
      const weightSelect = this.shadow.getElementById('select-font-weight');
      const lineRange = this.shadow.getElementById('range-line-height');
      const btnResetText = this.shadow.getElementById('btn-reset-text');
      const catalog = root.AuraFontCatalog;
      if (catalog && fontSelect) {
        catalog.populateSelect(fontSelect);
        const countBadge = this.shadow.getElementById('aura-font-count');
        if (countBadge) countBadge.textContent = `${catalog.TOTAL_COUNT} styles`;
      }

      const emitTextStyle = (partial, immediate = true) => {
        this.state.textStyles = { ...this.state.textStyles, ...partial };
        this.syncTextStyleControls();
        if (this.onTextStylesChange) {
          this.onTextStylesChange(partial, immediate);
        }
      };

      if (fontSelect) {
        fontSelect.addEventListener('change', () => {
          emitTextStyle({ fontFamily: fontSelect.value }, true);
        });
      }
      if (weightSelect) {
        weightSelect.addEventListener('change', () => {
          emitTextStyle({ fontWeight: weightSelect.value }, true);
        });
      }
      this.shadow.querySelectorAll('.aura-seg-btn[data-font-style]').forEach((btn) => {
        btn.addEventListener('click', () => {
          emitTextStyle({ fontStyle: btn.getAttribute('data-font-style') }, true);
        });
      });
      if (lineRange) {
        lineRange.addEventListener('input', () => {
          const val = Number(lineRange.value);
          this.shadow.getElementById('val-line-height').textContent = `${val.toFixed(2)}×`;
          this.state.textStyles = { ...this.state.textStyles, lineHeightScale: val };
          if (this.onTextStylesChange) {
            this.onTextStylesChange({ lineHeightScale: val }, false);
          }
        });
      }
      if (btnResetText) {
        btnResetText.addEventListener('click', () => {
          emitTextStyle({
            enabled: false,
            fontFamily: 'system',
            fontStyle: 'auto',
            fontWeight: 'default',
            lineHeightScale: 1.0
          }, true);
        });
      }
    }

    syncTextStyleControls() {
      if (!this.shadow) return;
      const ts = this.state.textStyles || {};
      const fontFamily = ts.fontFamily === 'default' || !ts.fontFamily ? 'system' : ts.fontFamily;
      const fontStyle = ts.fontStyle || 'auto';
      const fontWeight = String(ts.fontWeight || 'default');
      const lineScale = Number(ts.lineHeightScale || 1.0);

      const fontSelect = this.shadow.getElementById('select-font-family');
      if (fontSelect && fontSelect.value !== fontFamily) fontSelect.value = fontFamily;
      const weightSelect = this.shadow.getElementById('select-font-weight');
      if (weightSelect && weightSelect.value !== fontWeight) weightSelect.value = fontWeight;
      const lineRange = this.shadow.getElementById('range-line-height');
      if (lineRange) lineRange.value = lineScale;
      const lineVal = this.shadow.getElementById('val-line-height');
      if (lineVal) lineVal.textContent = `${lineScale.toFixed(2)}×`;
      this.shadow.querySelectorAll('.aura-seg-btn[data-font-style]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-font-style') === fontStyle);
      });
    }

    toggleExpanded(force) {
      this.state.expanded = typeof force === 'boolean' ? force : !this.state.expanded;
      this.render();
      this.positionPanel();
    }

    setTucked(tucked) {
      this.state.tucked = tucked;
      if (tucked) this.state.expanded = false;
      this.render();
      this.applyPosition();
      this.onWidgetStateChange({ tucked });
    }

    handleOutsideClick(e) {
      if (!this.state.expanded || !this.host) return;
      if (e.target === this.host || this.host.contains(e.target)) return;
      this.toggleExpanded(false);
    }

    handleFullscreen() {
      if (!this.host) return;
      const inFs = Boolean(document.fullscreenElement);
      this.host.style.display = inFs ? 'none' : '';
    }

    getActiveBoxRect() {
      const target = this.state.tucked ? this.tuckTabEl : this.pillEl;
      const rect = target.getBoundingClientRect();
      return {
        width: rect.width || (this.state.tucked ? 28 : 132),
        height: rect.height || 40
      };
    }

    applyPosition() {
      if (!this.shadow) return;
      const anchor = this.shadow.getElementById('aura-anchor');
      const box = this.getActiveBoxRect();
      const margin = this.state.tucked ? 0 : 12;
      const maxLeft = Math.max(margin, window.innerWidth - box.width - margin);
      const maxTop = Math.max(margin, window.innerHeight - box.height - margin);

      let left;
      if (this.state.tucked) {
        left = this.state.snapEdge === 'left' ? 0 : Math.max(0, window.innerWidth - box.width);
      } else {
        left = Math.round(this.state.xRatio * maxLeft);
        left = Math.min(maxLeft, Math.max(margin, left));
      }

      let top = Math.round(this.state.yRatio * maxTop);
      top = Math.min(maxTop, Math.max(margin, top));

      anchor.style.left = `${left}px`;
      anchor.style.top = `${top}px`;
      this.positionPanel();
    }

    commitDraggedPosition() {
      const anchor = this.shadow.getElementById('aura-anchor');
      const rect = anchor.getBoundingClientRect();
      const box = this.getActiveBoxRect();
      const margin = 12;
      const maxLeft = Math.max(1, window.innerWidth - box.width - margin);
      const maxTop = Math.max(1, window.innerHeight - box.height - margin);

      let left = rect.left;
      let snapEdge = left + box.width / 2 < window.innerWidth / 2 ? 'left' : 'right';

      // Soft magnetic edge snap when dropped within 24px of left or right edge (Wispr Flow feel)
      if (left <= 24) {
        left = margin;
        snapEdge = 'left';
      } else if (left >= maxLeft - 24) {
        left = maxLeft;
        snapEdge = 'right';
      }

      anchor.style.left = `${left}px`;
      const xRatio = Math.min(1, Math.max(0, left / maxLeft));
      const yRatio = Math.min(1, Math.max(0, rect.top / maxTop));

      this.state.xRatio = xRatio;
      this.state.yRatio = yRatio;
      this.state.snapEdge = snapEdge;

      this.positionPanel();
      this.onWidgetStateChange({ xRatio, yRatio, snapEdge });
    }

    positionPanel() {
      if (!this.panelEl || !this.state.expanded) return;
      const anchor = this.shadow.getElementById('aura-anchor');
      const rect = anchor.getBoundingClientRect();
      const openAbove = rect.top > window.innerHeight * 0.52;
      const alignRight = rect.left > window.innerWidth * 0.5;

      this.panelEl.style.top = openAbove ? 'auto' : '48px';
      this.panelEl.style.bottom = openAbove ? '48px' : 'auto';
      this.panelEl.style.right = alignRight ? '0px' : 'auto';
      this.panelEl.style.left = alignRight ? 'auto' : '0px';
    }

    render() {
      if (!this.shadow) return;
      const anchor = this.shadow.getElementById('aura-anchor');
      if (!this.state.visible) {
        anchor.classList.add('hidden');
        return;
      }
      anchor.classList.remove('hidden');

      const theme =
        this.themesConfig.themes[this.state.themeId] || this.themesConfig.themes.original;
      const activeColor = this.state.isExcluded ? '#ef4444' : theme.badgeColor || '#6366f1';

      this.shadow.getElementById('aura-orb').style.background = activeColor;
      this.shadow.getElementById('aura-tuck-orb').style.background = activeColor;
      this.shadow.getElementById('aura-label').textContent = this.state.isExcluded
        ? 'Paused'
        : theme.shortName || theme.name;

      this.pillEl.style.display = this.state.tucked ? 'none' : 'flex';
      this.tuckTabEl.style.display = this.state.tucked ? 'flex' : 'none';

      const expandBtn = this.shadow.getElementById('aura-expand-btn');
      expandBtn.classList.toggle('open', Boolean(this.state.expanded));
      this.panelEl.classList.toggle('open', Boolean(this.state.expanded));

      this.shadow.getElementById('aura-site-tag').textContent = this.hostname || 'Global';

      // Render theme cards
      const grid = this.shadow.getElementById('aura-theme-grid');
      grid.innerHTML = '';
      for (const id of this.themesConfig.cycleOrder) {
        const t = this.themesConfig.themes[id];
        if (!t) continue;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'aura-theme-card' + (this.state.themeId === id && !this.state.isExcluded ? ' active' : '');
        btn.setAttribute('data-theme-id', id);
        btn.title = t.description || t.name;

        const swatch = document.createElement('span');
        swatch.className = 'aura-swatch';
        swatch.style.background = t.preview ? t.preview.bg : '#121417';

        const dot = document.createElement('span');
        dot.className = 'aura-swatch-dot';
        dot.style.background = t.preview ? t.preview.accent : t.badgeColor;
        swatch.appendChild(dot);

        const nameEl = document.createElement('span');
        nameEl.className = 'aura-theme-name';
        nameEl.textContent = t.name;

        btn.appendChild(swatch);
        btn.appendChild(nameEl);
        grid.appendChild(btn);
      }

      // Sync sliders & controls
      const adj = this.state.adjustments || {};
      this.shadow.getElementById('range-warmth').value = adj.warmthBoost ?? 0;
      this.shadow.getElementById('val-warmth').textContent = `${adj.warmthBoost ?? 0}%`;
      this.shadow.getElementById('range-contrast').value = adj.contrastBoost ?? 100;
      this.shadow.getElementById('val-contrast').textContent = `${adj.contrastBoost ?? 100}%`;
      this.shadow.getElementById('range-brightness').value = adj.imageBrightness ?? 92;
      this.shadow.getElementById('val-brightness').textContent = `${adj.imageBrightness ?? 92}%`;

      const btnPdfDark = this.shadow.getElementById('btn-pdf-dark');
      if (btnPdfDark) {
        const PDF_LABELS = {
          'ink-scan': 'PDF: Ink',
          'clean-dark': 'PDF: Clean',
          'warm-night': 'PDF: Warm',
          dimmed: 'PDF: Dim',
          original: 'PDF: Orig'
        };
        const currentMode = adj.pdfDarkMode === false ? 'original' : (adj.pdfMode || 'ink-scan');
        btnPdfDark.textContent = PDF_LABELS[currentMode] || 'PDF: Ink';
        btnPdfDark.classList.toggle('active', currentMode !== 'original');
      }

      const btnRemember = this.shadow.getElementById('btn-remember');
      btnRemember.textContent = `Site: ${this.state.rememberPerSite ? 'On' : 'Off'}`;
      btnRemember.classList.toggle('active', Boolean(this.state.rememberPerSite));

      const btnExclude = this.shadow.getElementById('btn-exclude');
      btnExclude.textContent = this.state.isExcluded ? 'Resume' : 'Exclude';
      btnExclude.classList.toggle('active', Boolean(this.state.isExcluded));

      this.syncTextStyleControls();
    }
  }

  root.AuraFloatingWidget = AuraFloatingWidget;
})(typeof globalThis !== 'undefined' ? globalThis : this);

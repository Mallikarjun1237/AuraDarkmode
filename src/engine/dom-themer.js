(function (root) {
  'use strict';

  const SKIP_TAGS = new Set([
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'TEMPLATE',
    'LINK',
    'META',
    'TITLE',
    'BASE',
    'HEAD',
    'IMG',
    'VIDEO',
    'AUDIO',
    'PICTURE',
    'CANVAS',
    'IFRAME',
    'OBJECT',
    'EMBED'
  ]);

  const INTERACTIVE_TAGS = new Set(['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY']);
  const WIDGET_HOST_ID = 'aura-floating-widget-host';
  const BASE_STYLE_ID = 'aura-base-theme-style';
  const PSEUDO_STYLE_ID = 'aura-pseudo-theme-style';
  const TEXT_STYLE_ID = 'aura-text-style-override';
  const PDF_STYLE_ID = 'aura-pdf-dark-style';
  const GOOGLE_FONT_LINK_ID = 'aura-google-font-link';
  const EXCLUDED_IFRAME_RE = /youtube\.com|youtu\.be|vimeo\.com|google\.com\/maps|recaptcha|hcaptcha|turnstile|stripe\.com|paypal\.com|accounts\.google/i;
  const FONT_ICON_EXCLUSIONS =
    `:not(#${WIDGET_HOST_ID}):not(#${WIDGET_HOST_ID} *):not(svg):not(svg *):not([class*="icon" i]):not([class*="Icon"]):not([class*="fa-" i]):not([class*="material-symbol" i]):not([class*="material-icon" i]):not([class*="codicon" i]):not([class*="octicon" i]):not(.katex):not(.katex *):not(.mjx-container):not(.mjx-container *)`;
  const CODE_EXCLUSIONS = ':not(code):not(code *):not(pre):not(pre *):not(kbd):not(samp)';
  const VALID_FONT_WEIGHTS = new Set(['300', '400', '500', '600', '700']);

  const MANAGED_PROPS = [
    'background-color',
    'background-image',
    'color',
    'border-top-color',
    'border-right-color',
    'border-bottom-color',
    'border-left-color',
    'outline-color',
    'box-shadow',
    'fill',
    'stroke'
  ];

  const BORDER_SIDES = [
    ['borderTopWidth', 'borderTopStyle', 'border-top-color', 'borderTopColor'],
    ['borderRightWidth', 'borderRightStyle', 'border-right-color', 'borderRightColor'],
    ['borderBottomWidth', 'borderBottomStyle', 'border-bottom-color', 'borderBottomColor'],
    ['borderLeftWidth', 'borderLeftStyle', 'border-left-color', 'borderLeftColor']
  ];

  class AuraDomThemer {
    constructor(colorTheory) {
      this.ct = colorTheory;
      this.currentTheme = null;
      this.adjustments = { warmthBoost: 0, contrastBoost: 100, imageBrightness: 92, pdfDarkMode: true };
      this.textStyles = {
        enabled: false,
        fontFamily: 'system',
        fontStyle: 'auto',
        fontWeight: 'default',
        lineHeightScale: 1.0
      };

      this.originalStyles = new WeakMap();
      this.originCache = new WeakMap();
      this.managedElements = new Set();
      this.effectiveBgMap = new WeakMap();
      this.layerDepthMap = new WeakMap();
      this.svgClassMap = new WeakMap();

      this.pseudoElements = new Map(); // id -> { el, before?, after? }
      this.pseudoCounter = 0;

      // Tracks temporary :hover / :focus inline overrides so they restore cleanly on leave
      this.hoverOverrides = new Map(); // el -> { bg?, prio?, hadPseudo? }
      this.hoverCheckTimer = null;
      this.pdfElements = new Set();
      this.pdfScanQueued = false;

      this.onPointerOver = (e) => this.handleInteractiveState(e.target);
      this.onPointerOut = (e) => this.handleInteractiveLeave(e.target);
      this.onFocusIn = (e) => this.handleInteractiveState(e.target);
      this.onFocusOut = (e) => this.handleInteractiveLeave(e.target);
      this.onTransitionStart = (e) => {
        if (e.propertyName === 'background-color' || e.propertyName === 'background') {
          this.handleInteractiveState(e.target);
        }
      };
      this.interactiveListenersActive = false;

      this.pendingQueue = new Set();
      this.rafId = null;
      this.observer = null;
      this.isApplying = false;

      this.colorStringCache = new Map();
      this._canvasCtx = null;
    }

    isWidgetElement(el) {
      if (!el || el.nodeType !== 1) return false;
      if (el.id === WIDGET_HOST_ID) return true;
      return Boolean(el.closest && el.closest('#' + WIDGET_HOST_ID));
    }

    /**
     * Resolves any CSS Color 3/4 expression (including color-mix, light-dark, oklab, color(srgb ...))
     * into { r, g, b, a } with caching.
     */
    resolveColor(raw) {
      if (!raw || typeof raw !== 'string') return null;
      const trimmed = raw.trim();
      if (!trimmed || trimmed === 'none' || trimmed === 'transparent') {
        return trimmed === 'transparent' ? { r: 0, g: 0, b: 0, a: 0 } : null;
      }

      if (this.colorStringCache.has(trimmed)) {
        const cached = this.colorStringCache.get(trimmed);
        return cached ? { ...cached } : null;
      }

      let parsed = this.ct.parseColor(trimmed);
      if (!parsed && typeof document !== 'undefined') {
        parsed = this.resolveViaCanvas(trimmed);
      }

      if (this.colorStringCache.size > 1500) {
        this.colorStringCache.clear();
      }
      this.colorStringCache.set(trimmed, parsed ? { ...parsed } : null);
      return parsed;
    }

    resolveViaCanvas(cssColor) {
      try {
        if (!this._canvasCtx) {
          const canvas = document.createElement('canvas');
          canvas.width = 1;
          canvas.height = 1;
          this._canvasCtx = canvas.getContext('2d');
        }
        const ctx = this._canvasCtx;
        if (!ctx) return null;
        // Sentinel check to detect invalid strings cleanly
        ctx.fillStyle = '#010203';
        ctx.fillStyle = cssColor;
        const normalized = ctx.fillStyle;
        if (normalized === '#010203' && cssColor.toLowerCase() !== '#010203') {
          return null;
        }
        return this.ct.parseColor(normalized);
      } catch {
        return null;
      }
    }

    ensureBaseStyle(theme) {
      let styleEl = document.getElementById(BASE_STYLE_ID);
      if (!theme || theme.mode === 'original') {
        if (styleEl) styleEl.remove();
        document.documentElement.removeAttribute('data-aura-theme');
        document.documentElement.style.removeProperty('color-scheme');
        return;
      }

      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = BASE_STYLE_ID;
        (document.head || document.documentElement).appendChild(styleEl);
      }

      const imgBrightness = Math.min(
        1,
        Math.max(0.65, (this.adjustments.imageBrightness || 92) / 100)
      );
      const imgRule =
        theme.mode === 'dark' && imgBrightness < 0.99
          ? `img:not(#${WIDGET_HOST_ID} *), video:not(#${WIDGET_HOST_ID} *), picture:not(#${WIDGET_HOST_ID} *) { filter: brightness(${imgBrightness.toFixed(2)}) !important; }`
          : '';

      const baseBgRgb = this.ct.applyWarmthAndContrast(
        this.ct.parseColor(theme.baseBg),
        theme,
        this.adjustments
      );
      const baseTextRgb = this.ct.applyWarmthAndContrast(
        this.ct.parseColor(theme.baseText),
        theme,
        this.adjustments
      );
      const borderRgb = this.ct.applyWarmthAndContrast(
        this.ct.parseColor(theme.borderColor),
        theme,
        this.adjustments
      );
      const mutedRgb = this.ct.applyWarmthAndContrast(
        this.ct.parseColor(theme.mutedText || theme.baseText),
        theme,
        this.adjustments
      );
      const linkRgb = this.ct.applyWarmthAndContrast(
        this.ct.parseColor(theme.linkColor),
        theme,
        this.adjustments
      );

      const bgStr = this.ct.formatColor(baseBgRgb);
      const textStr = this.ct.formatColor(baseTextRgb);
      const borderStr = this.ct.formatColor(borderRgb);
      const mutedStr = this.ct.formatColor(mutedRgb);
      const linkStr = this.ct.formatColor(linkRgb);
      const scheme = theme.mode === 'dark' ? 'dark' : 'light';

      document.documentElement.setAttribute('data-aura-theme', theme.id);
      document.documentElement.style.setProperty('color-scheme', scheme);

      styleEl.textContent = `
        html {
          background-color: ${bgStr} !important;
          color: ${textStr} !important;
          min-height: 100% !important;
          color-scheme: ${scheme} !important;
        }
        body {
          background-color: ${bgStr} !important;
          color: ${textStr} !important;
          min-height: 100vh !important;
        }
        ::selection {
          background-color: ${theme.selectionBg || '#364fc7'} !important;
          color: ${theme.selectionText || '#ffffff'} !important;
        }
        a:not(#${WIDGET_HOST_ID} *) {
          color: ${linkStr};
        }
        input:not(#${WIDGET_HOST_ID} *)::placeholder,
        textarea:not(#${WIDGET_HOST_ID} *)::placeholder {
          color: ${mutedStr} !important;
          opacity: 0.85;
        }
        ::-webkit-scrollbar {
          background-color: ${bgStr};
          width: 10px;
          height: 10px;
        }
        ::-webkit-scrollbar-thumb {
          background-color: ${borderStr};
          border-radius: 6px;
        }
        ${imgRule}
      `;
    }

    syncGoogleFontLink(fontId, enabled) {
      const catalog = root.AuraFontCatalog;
      const url = enabled && catalog ? catalog.getGoogleFontUrl(fontId) : null;
      let link = document.getElementById(GOOGLE_FONT_LINK_ID);
      if (!url) {
        if (link && link.parentNode) link.parentNode.removeChild(link);
        return;
      }
      const target = document.head || document.documentElement;
      if (!target) return;
      if (!link) {
        link = document.createElement('link');
        link.id = GOOGLE_FONT_LINK_ID;
        link.rel = 'stylesheet';
        link.crossOrigin = 'anonymous';
        target.appendChild(link);
      }
      if (link.getAttribute('href') !== url) {
        link.setAttribute('href', url);
      }
    }

    /**
     * Modular Typography & Text Styles engine (ZERO color changes).
     * Supports 50 curated styles, Italic/Normal overrides, Weight, and Line Height
     * while protecting icons, SVGs, math, code blocks, and the floating widget.
     */
    applyTextStyles(textStylesConfig) {
      this.textStyles = { ...this.textStyles, ...(textStylesConfig || {}) };
      const catalog = root.AuraFontCatalog;
      const rawFont = this.textStyles.fontFamily || 'system';
      const normalizedFont = catalog ? catalog.normalizeId(rawFont) : (rawFont === 'default' ? 'system' : rawFont);
      const entry = catalog ? catalog.get(normalizedFont) : null;

      const rawStyle = this.textStyles.fontStyle || 'auto';
      const resolvedStyle =
        rawStyle === 'normal'
          ? 'normal'
          : rawStyle === 'italic'
            ? 'italic'
            : entry && entry.fontStyle
              ? entry.fontStyle
              : '';
      const rawWeight = String(this.textStyles.fontWeight || 'default');
      const resolvedWeight = VALID_FONT_WEIGHTS.has(rawWeight) ? rawWeight : '';
      const letterSpacing = entry && entry.letterSpacing ? entry.letterSpacing : '';
      const lineScaleNum = Number(this.textStyles.lineHeightScale || 1.0);
      const hasLineScale = Number.isFinite(lineScaleNum) && Math.abs(lineScaleNum - 1.0) >= 0.02;

      const stack =
        entry && entry.id !== 'system' && entry.stack
          ? entry.stack
          : !entry && normalizedFont && normalizedFont !== 'system'
            ? normalizedFont
            : '';

      const isActive =
        this.textStyles.enabled !== false &&
        Boolean(stack || resolvedStyle || resolvedWeight || letterSpacing || hasLineScale);

      let styleEl = document.getElementById(TEXT_STYLE_ID);
      if (!isActive) {
        if (styleEl) styleEl.remove();
        this.syncGoogleFontLink('system', false);
        return;
      }

      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = TEXT_STYLE_ID;
        (document.head || document.documentElement).appendChild(styleEl);
      }

      this.syncGoogleFontLink(normalizedFont, true);

      const rules = [];
      const baseSel = `body, body *${FONT_ICON_EXCLUSIONS}`;
      const proseSel = `body *${FONT_ICON_EXCLUSIONS}${CODE_EXCLUSIONS}`;
      const isMonoPreset = Boolean(entry && entry.group === 'monospace');

      const famDecls = [];
      if (stack) famDecls.push(`font-family: ${stack} !important;`);
      if (letterSpacing) famDecls.push(`letter-spacing: ${letterSpacing} !important;`);
      if (famDecls.length) {
        rules.push(`${isMonoPreset ? baseSel : proseSel} { ${famDecls.join(' ')} }`);
        rules.push(`body { ${famDecls.join(' ')} }`);
      }

      if (resolvedStyle) {
        rules.push(`${proseSel} { font-style: ${resolvedStyle} !important; }`);
        rules.push(`body { font-style: ${resolvedStyle} !important; }`);
        rules.push(`:is(code, code *, pre, pre *, kbd, samp) { font-style: normal !important; }`);
      }

      if (resolvedWeight) {
        rules.push(`${proseSel} { font-weight: ${resolvedWeight} !important; }`);
        rules.push(`body { font-weight: ${resolvedWeight} !important; }`);
      }

      if (hasLineScale) {
        const clamped = Math.min(2.0, Math.max(0.85, lineScaleNum)).toFixed(2);
        rules.push(`body p, body li, body dd, body blockquote, body td, body th, body article, body [role="article"] { line-height: ${clamped}em !important; }`);
      }

      styleEl.textContent = rules.join('\n');
    }

    snapshotOriginalInline(el) {
      if (this.originalStyles.has(el)) return;
      const saved = {};
      for (const prop of MANAGED_PROPS) {
        const val = el.style.getPropertyValue(prop);
        const prio = el.style.getPropertyPriority(prop);
        if (val) {
          saved[prop] = { val, prio };
        }
      }
      this.originalStyles.set(el, saved);
    }

    restoreElementInline(el) {
      const saved = this.originalStyles.get(el);
      if (!saved) return;
      for (const prop of MANAGED_PROPS) {
        if (saved[prop]) {
          el.style.setProperty(prop, saved[prop].val, saved[prop].prio);
        } else {
          el.style.removeProperty(prop);
        }
      }
      if (el.hasAttribute && el.hasAttribute('data-aura-p')) {
        el.removeAttribute('data-aura-p');
      }
    }

    revertAll() {
      this.stopObserver();
      this.stopInteractiveListeners();
      this.clearAllHoverOverrides();
      this.clearPdfDarkMode();
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.pendingQueue.clear();

      for (const el of this.managedElements) {
        if (el && el.isConnected) {
          this.restoreElementInline(el);
        }
      }
      this.managedElements.clear();
      this.originCache = new WeakMap();
      this.effectiveBgMap = new WeakMap();
      this.layerDepthMap = new WeakMap();
      this.svgClassMap = new WeakMap();
      this.pseudoElements.clear();

      const styleEl = document.getElementById(BASE_STYLE_ID);
      if (styleEl) styleEl.remove();
      const pseudoEl = document.getElementById(PSEUDO_STYLE_ID);
      if (pseudoEl) pseudoEl.remove();
      document.documentElement.removeAttribute('data-aura-theme');
      document.documentElement.style.removeProperty('color-scheme');
    }

    /**
     * Switches theme or adjustments in-place WITHOUT calling revertAll(),
     * preventing un-themed flashes and re-reading getComputedStyle unnecessarily.
     */
    setTheme(theme, adjustments) {
      const prevTheme = this.currentTheme;
      const prevAdj = { ...this.adjustments };
      this.adjustments = { ...this.adjustments, ...(adjustments || {}) };

      if (!theme || theme.mode === 'original') {
        this.currentTheme = theme || { id: 'original', mode: 'original' };
        this.revertAll();
        return;
      }

      const onlyImageBrightnessChanged =
        prevTheme &&
        prevTheme.id === theme.id &&
        prevAdj.warmthBoost === this.adjustments.warmthBoost &&
        prevAdj.contrastBoost === this.adjustments.contrastBoost;

      const onlyPdfToggleChanged =
        onlyImageBrightnessChanged &&
        prevAdj.imageBrightness === this.adjustments.imageBrightness &&
        prevAdj.pdfDarkMode !== this.adjustments.pdfDarkMode;

      this.currentTheme = theme;
      this.ensureBaseStyle(theme);
      this.updatePdfDarkMode();

      if (onlyPdfToggleChanged) {
        return;
      }

      if (onlyImageBrightnessChanged) {
        return;
      }

      this.clearAllHoverOverrides();
      const rootEl = document.documentElement;
      if (rootEl) {
        const baseBg = this.ct.applyWarmthAndContrast(
          this.ct.parseColor(theme.baseBg),
          theme,
          this.adjustments
        );
        this.effectiveBgMap.set(rootEl, baseBg);
        this.layerDepthMap.set(rootEl, 0);

        if (this.managedElements.size > 0) {
          // Atomic, zero-flash re-theme directly from originCache!
          this.reapplyCachedElements();
          if (document.body && !this.originCache.has(document.body)) {
            this.enqueueSubtree(document.body);
          }
        } else {
          this.enqueueSubtree(document.body || rootEl);
          this.flushSyncBudget(14);
        }
      }

      this.startObserver();
      this.startInteractiveListeners();
      this.schedulePdfScan();
    }

    reapplyCachedElements() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.pendingQueue.clear();
      this.isApplying = true;

      const start = performance.now();
      const offscreen = [];
      const vh = window.innerHeight || 900;

      for (const el of this.managedElements) {
        if (!el || !el.isConnected) {
          this.managedElements.delete(el);
          continue;
        }
        // Apply cached visible / early elements immediately in this single frame for zero flash
        const origin = this.originCache.get(el);
        if (!origin) {
          this.pendingQueue.add(el);
          continue;
        }
        if (performance.now() - start < 12) {
          this.applyFromOrigin(el, origin);
        } else {
          const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
          if (rect && rect.bottom >= -120 && rect.top <= vh + 120) {
            this.applyFromOrigin(el, origin);
          } else {
            offscreen.push(el);
          }
        }
      }

      this.renderPseudoStyles();
      this.isApplying = false;

      for (const el of offscreen) {
        this.pendingQueue.add(el);
      }
      if (this.pendingQueue.size > 0) {
        this.scheduleFlush();
      }
    }

    getParentContext(el) {
      let cur = el.parentElement;
      while (cur) {
        if (this.effectiveBgMap.has(cur)) {
          return {
            bg: this.effectiveBgMap.get(cur),
            depth: this.layerDepthMap.get(cur) || 0
          };
        }
        cur = cur.parentElement;
      }
      const fallbackBg = this.ct.applyWarmthAndContrast(
        this.ct.parseColor(this.currentTheme.baseBg),
        this.currentTheme,
        this.adjustments
      );
      return { bg: fallbackBg, depth: 0 };
    }

    /**
     * Classifies an SVG element:
     * - 'protected': multi-color avatars, gradients, illustrations, or chromatic brand badges -> leave colors intact
     * - 'monochrome': single neutral color (including large monochrome wordmarks like Google's logo) -> adapt cleanly
     */
    classifySvg(el) {
      if (!(el instanceof SVGElement)) return 'none';
      const svgRoot = el.tagName && el.tagName.toUpperCase() === 'SVG' ? el : el.closest('svg');
      if (!svgRoot) return 'none';
      if (this.svgClassMap.has(svgRoot)) {
        return this.svgClassMap.get(svgRoot);
      }

      let mode = 'monochrome';
      if (svgRoot.querySelector('image, linearGradient, radialGradient, pattern')) {
        mode = 'protected';
      } else {
        const distinctColors = new Set();
        const shapes = svgRoot.querySelectorAll('path, circle, rect, polygon, ellipse, polyline, line');
        for (const shape of shapes) {
          const cs = window.getComputedStyle(shape);
          for (const rawProp of [cs.fill, cs.stroke]) {
            if (!rawProp || rawProp === 'none' || rawProp.startsWith('url(')) continue;
            const parsed = this.resolveColor(rawProp);
            if (!parsed || parsed.a <= 0.01) continue;
            if (this.ct.getChroma(parsed) >= 0.12) {
              mode = 'protected';
              break;
            }
            distinctColors.add(`${parsed.r},${parsed.g},${parsed.b}`);
            if (distinctColors.size >= 2) {
              mode = 'protected';
              break;
            }
          }
          if (mode === 'protected') break;
        }
      }

      this.svgClassMap.set(svgRoot, mode);
      return mode;
    }

    captureOrigin(el) {
      const computed = window.getComputedStyle(el);
      if (!computed) return null;

      const isRootOrBody = el === document.documentElement || el === document.body;
      const isInteractive =
        INTERACTIVE_TAGS.has(el.tagName) ||
        el.getAttribute('role') === 'button' ||
        el.getAttribute('role') === 'tab';
      const isLink = el.tagName === 'A' || Boolean(el.closest && el.closest('a'));

      const parsedBg = this.resolveColor(computed.backgroundColor);
      const rawBgImg = computed.backgroundImage;
      const hasGradient = Boolean(
        rawBgImg && rawBgImg !== 'none' && !rawBgImg.includes('url(') && rawBgImg.includes('gradient(')
      );
      const parsedColor = this.resolveColor(computed.color);

      const borders = [];
      for (const [wProp, sProp, cssProp, cProp] of BORDER_SIDES) {
        const w = parseFloat(computed[wProp]);
        if (w > 0 && computed[sProp] !== 'none') {
          const parsedBorder = this.resolveColor(computed[cProp]);
          if (parsedBorder && parsedBorder.a > 0.01) {
            borders.push({ cssProp, color: parsedBorder });
          }
        }
      }

      const rawShadow = computed.boxShadow;
      const hasShadow = Boolean(rawShadow && rawShadow !== 'none');

      let svgFill = null;
      let svgStroke = null;
      const svgMode = this.classifySvg(el);
      if (svgMode === 'monochrome') {
        const rawFill = computed.fill;
        if (rawFill && rawFill !== 'none' && !rawFill.startsWith('url(')) {
          const pf = this.resolveColor(rawFill);
          if (pf && pf.a > 0.01 && this.ct.getChroma(pf) < 0.12) {
            svgFill = pf;
          }
        }
        const rawStroke = computed.stroke;
        if (rawStroke && rawStroke !== 'none' && !rawStroke.startsWith('url(')) {
          const ps = this.resolveColor(rawStroke);
          if (ps && ps.a > 0.01 && this.ct.getChroma(ps) < 0.12) {
            svgStroke = ps;
          }
        }
      }

      // Capture pseudo-element gradient fades or backgrounds (::before / ::after)
      this.capturePseudoOrigin(el);

      const origin = {
        isRootOrBody,
        isInteractive,
        isLink,
        origBg: parsedBg && parsedBg.a > 0.01 ? parsedBg : null,
        origBgImg: hasGradient ? rawBgImg : null,
        origColor: parsedColor,
        borders,
        origShadow: hasShadow ? rawShadow : null,
        svgMode,
        svgFill,
        svgStroke
      };

      this.originCache.set(el, origin);
      return origin;
    }

    capturePseudoOrigin(el) {
      if (el instanceof SVGElement) return;
      const pseudos = {};
      for (const pseudoName of ['::before', '::after']) {
        const pcs = window.getComputedStyle(el, pseudoName);
        if (!pcs || pcs.content === 'none') continue;
        const pBg = this.resolveColor(pcs.backgroundColor);
        const pBgImg = pcs.backgroundImage;
        const hasGrad = Boolean(
          pBgImg && pBgImg !== 'none' && !pBgImg.includes('url(') && pBgImg.includes('gradient(')
        );
        const hasBg = Boolean(pBg && pBg.a > 0.01);
        if (hasGrad || hasBg) {
          pseudos[pseudoName] = {
            origBg: hasBg ? pBg : null,
            origBgImg: hasGrad ? pBgImg : null
          };
        }
      }
      if (pseudos['::before'] || pseudos['::after']) {
        let pid = el.getAttribute('data-aura-p');
        if (!pid) {
          this.pseudoCounter += 1;
          pid = String(this.pseudoCounter);
          el.setAttribute('data-aura-p', pid);
        }
        this.pseudoElements.set(pid, { el, pseudos });
      }
    }

    renderPseudoStyles() {
      let styleEl = document.getElementById(PSEUDO_STYLE_ID);
      if (!this.currentTheme || this.currentTheme.mode === 'original' || this.pseudoElements.size === 0) {
        if (styleEl) styleEl.remove();
        return;
      }

      const rules = [];
      const fallbackParse = (tok) => this.resolveColor(tok);

      for (const [pid, entry] of this.pseudoElements.entries()) {
        if (!entry.el || !entry.el.isConnected) {
          this.pseudoElements.delete(pid);
          continue;
        }
        const depth = this.layerDepthMap.get(entry.el) || 0;
        for (const [pseudoName, data] of Object.entries(entry.pseudos)) {
          const decls = [];
          if (data.origBg) {
            const nextBg = this.ct.modifyBackgroundColor(data.origBg, this.currentTheme, {
              layerDepth: depth,
              adjustments: this.adjustments
            });
            if (nextBg) {
              decls.push(`background-color: ${this.ct.formatColor(nextBg)} !important;`);
            }
          }
          if (data.origBgImg) {
            const nextGrad = this.ct.modifyCssColorTokens(data.origBgImg, this.currentTheme, {
              role: 'background',
              layerDepth: depth,
              adjustments: this.adjustments,
              fallbackParseColor: fallbackParse
            });
            if (nextGrad && nextGrad !== data.origBgImg) {
              decls.push(`background-image: ${nextGrad} !important;`);
            }
          }
          if (decls.length > 0) {
            rules.push(`[data-aura-p="${pid}"]${pseudoName} { ${decls.join(' ')} }`);
          }
        }
      }

      if (rules.length === 0) {
        if (styleEl) styleEl.remove();
        return;
      }
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = PSEUDO_STYLE_ID;
        (document.head || document.documentElement).appendChild(styleEl);
      }
      styleEl.textContent = rules.join('\n');
    }

    applyFromOrigin(el, origin) {
      const theme = this.currentTheme;
      if (!theme || theme.mode === 'original') return;

      const parentCtx = this.getParentContext(el);
      let effectiveBg = parentCtx.bg;
      let layerDepth = parentCtx.depth;
      const fallbackParse = (tok) => this.resolveColor(tok);

      // 1. Background Color
      if (origin.origBg) {
        const nextDepth = origin.isRootOrBody ? 0 : Math.min(3, parentCtx.depth + 1);
        const transformedBg = this.ct.modifyBackgroundColor(origin.origBg, theme, {
          layerDepth: nextDepth,
          adjustments: this.adjustments,
          isInteractive: origin.isInteractive
        });
        if (transformedBg) {
          el.style.setProperty('background-color', this.ct.formatColor(transformedBg), 'important');
          effectiveBg = this.ct.blendOver(transformedBg, parentCtx.bg);
          layerDepth = nextDepth;
        }
      }

      // 2. Background Gradient (now handles oklab, color-mix, color(srgb), etc.)
      if (origin.origBgImg) {
        const transformedGradient = this.ct.modifyCssColorTokens(origin.origBgImg, theme, {
          role: 'background',
          layerDepth,
          adjustments: this.adjustments,
          fallbackParseColor: fallbackParse
        });
        if (transformedGradient && transformedGradient !== origin.origBgImg) {
          el.style.setProperty('background-image', transformedGradient, 'important');
        }
      }

      this.effectiveBgMap.set(el, effectiveBg);
      this.layerDepthMap.set(el, layerDepth);

      // 3. Foreground Text Color (guaranteed WCAG >= 4.5:1 against effectiveBg)
      if (origin.origColor) {
        const transformedText = this.ct.modifyTextColor(origin.origColor, effectiveBg, theme, {
          adjustments: this.adjustments,
          isLink: origin.isLink,
          minContrast: 4.5
        });
        if (transformedText) {
          el.style.setProperty('color', this.ct.formatColor(transformedText), 'important');
        }
      }

      // 4. Borders
      for (const b of origin.borders) {
        const nextBorder = this.ct.modifyBorderColor(b.color, effectiveBg, theme, {
          adjustments: this.adjustments
        });
        if (nextBorder) {
          el.style.setProperty(b.cssProp, this.ct.formatColor(nextBorder), 'important');
        }
      }

      // 5. Box Shadows
      if (origin.origShadow) {
        const nextShadow = this.ct.modifyCssColorTokens(origin.origShadow, theme, {
          role: 'border',
          effectiveBgRgb: effectiveBg,
          adjustments: this.adjustments,
          fallbackParseColor: fallbackParse
        });
        if (nextShadow && nextShadow !== origin.origShadow) {
          el.style.setProperty('box-shadow', nextShadow, 'important');
        }
      }

      // 6. Monochrome SVG fill / stroke (including monochrome wordmarks like Google's logo)
      if (origin.svgMode === 'monochrome') {
        if (origin.svgFill) {
          const nextFill = this.ct.modifyTextColor(origin.svgFill, effectiveBg, theme, {
            adjustments: this.adjustments,
            minContrast: 3.0
          });
          if (nextFill) {
            el.style.setProperty('fill', this.ct.formatColor(nextFill), 'important');
          }
        }
        if (origin.svgStroke) {
          const nextStroke = this.ct.modifyTextColor(origin.svgStroke, effectiveBg, theme, {
            adjustments: this.adjustments,
            minContrast: 3.0
          });
          if (nextStroke) {
            el.style.setProperty('stroke', this.ct.formatColor(nextStroke), 'important');
          }
        }
      }
    }

    transformElement(el) {
      if (!el || el.nodeType !== 1 || !this.currentTheme || this.currentTheme.mode === 'original') return;
      if (SKIP_TAGS.has(el.tagName) || this.isWidgetElement(el)) return;

      let origin = this.originCache.get(el);
      if (!origin) {
        if (this.managedElements.has(el)) {
          // Element's class/theme mutated natively; restore inline overrides briefly so we read true native CSS
          this.restoreElementInline(el);
        } else {
          this.snapshotOriginalInline(el);
          this.managedElements.add(el);
        }
        origin = this.captureOrigin(el);
        if (!origin) return;
      }

      this.applyFromOrigin(el, origin);
    }

    enqueueSubtree(rootEl) {
      if (!rootEl || rootEl.nodeType !== 1 || SKIP_TAGS.has(rootEl.tagName) || this.isWidgetElement(rootEl)) {
        return;
      }
      this.pendingQueue.add(rootEl);
      const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_ELEMENT, {
        acceptNode: (node) => {
          if (SKIP_TAGS.has(node.tagName) || this.isWidgetElement(node)) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      let node;
      while ((node = walker.nextNode())) {
        this.pendingQueue.add(node);
      }
      this.scheduleFlush();
    }

    scheduleFlush() {
      if (this.rafId !== null) return;
      this.rafId = requestAnimationFrame(() => this.flushQueue());
    }

    flushSyncBudget(budgetMs = 14) {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (!this.currentTheme || this.currentTheme.mode === 'original') {
        this.pendingQueue.clear();
        return;
      }
      this.isApplying = true;
      const startTime = performance.now();
      const iterator = this.pendingQueue.values();
      let processed = 0;

      while (true) {
        const next = iterator.next();
        if (next.done) break;
        const el = next.value;
        this.pendingQueue.delete(el);
        if (el.isConnected) {
          this.transformElement(el);
        }
        processed++;
        if (processed >= 250 && performance.now() - startTime > budgetMs) {
          break;
        }
      }

      this.renderPseudoStyles();
      this.isApplying = false;
      if (this.pendingQueue.size > 0) {
        this.scheduleFlush();
      }
    }

    flushQueue() {
      this.rafId = null;
      this.flushSyncBudget(14);
    }

    // ---------- Hover & Focus Dynamic Re-Theming (fixes white-on-white hover rows) ----------
    startInteractiveListeners() {
      if (this.interactiveListenersActive || typeof document === 'undefined') return;
      this.interactiveListenersActive = true;
      document.addEventListener('pointerover', this.onPointerOver, { passive: true, capture: true });
      document.addEventListener('pointerout', this.onPointerOut, { passive: true, capture: true });
      document.addEventListener('focusin', this.onFocusIn, { passive: true, capture: true });
      document.addEventListener('focusout', this.onFocusOut, { passive: true, capture: true });
      document.addEventListener('transitionstart', this.onTransitionStart, { passive: true, capture: true });
    }

    stopInteractiveListeners() {
      if (!this.interactiveListenersActive || typeof document === 'undefined') return;
      this.interactiveListenersActive = false;
      document.removeEventListener('pointerover', this.onPointerOver, true);
      document.removeEventListener('pointerout', this.onPointerOut, true);
      document.removeEventListener('focusin', this.onFocusIn, true);
      document.removeEventListener('focusout', this.onFocusOut, true);
      document.removeEventListener('transitionstart', this.onTransitionStart, true);
      if (this.hoverCheckTimer) {
        clearTimeout(this.hoverCheckTimer);
        this.hoverCheckTimer = null;
      }
    }

    clearHoverOverride(el) {
      const saved = this.hoverOverrides.get(el);
      if (!saved) return;
      this.hoverOverrides.delete(el);
      if (!el || !el.isConnected) return;
      if (saved.hadInlineBg) {
        el.style.setProperty('background-color', saved.prevBg, saved.prevPrio);
      } else {
        el.style.removeProperty('background-color');
      }
      if (saved.hadPseudo) {
        this.capturePseudoOrigin(el);
        this.renderPseudoStyles();
      }
    }

    clearAllHoverOverrides() {
      for (const el of Array.from(this.hoverOverrides.keys())) {
        this.clearHoverOverride(el);
      }
    }

    inspectNodeForHoverFix(node) {
      if (!node || node.nodeType !== 1 || !this.currentTheme || this.currentTheme.mode === 'original') return;
      if (SKIP_TAGS.has(node.tagName) || this.isWidgetElement(node) || node === document.body || node === document.documentElement) {
        return;
      }
      const cs = window.getComputedStyle(node);
      if (!cs) return;
      const bg = this.resolveColor(cs.backgroundColor);
      const isDark = this.currentTheme.mode === 'dark';

      // Check if an un-managed (previously transparent) element suddenly painted a
      // conflicting background color on :hover / :focus (e.g. WhatsApp Group Info rows!)
      if (bg && bg.a >= 0.12) {
        const lum = this.ct.getLuminance
          ? this.ct.getLuminance(bg)
          : (0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b) / 255;
        const conflicts = (isDark && lum >= 0.42) || (!isDark && lum <= 0.28);
        if (conflicts) {
          const curInlineBg = node.style.getPropertyValue('background-color');
          const curInlinePrio = node.style.getPropertyPriority('background-color');
          const alreadyOverridden = this.hoverOverrides.has(node);
          const parentCtx = this.getParentContext(node);
          const hoverDepth = Math.min(3, parentCtx.depth + 2);
          const nextBg = this.ct.modifyBackgroundColor(bg, this.currentTheme, {
            layerDepth: hoverDepth,
            adjustments: this.adjustments,
            isInteractive: true
          });
          if (nextBg) {
            if (!alreadyOverridden) {
              this.hoverOverrides.set(node, {
                hadInlineBg: Boolean(curInlineBg),
                prevBg: curInlineBg,
                prevPrio: curInlinePrio,
                hadPseudo: false
              });
            }
            this.isApplying = true;
            node.style.setProperty('background-color', this.ct.formatColor(nextBg), 'important');
            this.effectiveBgMap.set(node, this.ct.blendOver(nextBg, parentCtx.bg));
            this.isApplying = false;
          }
        }
      }

      // Also catch :hover ::before / ::after background overlays
      for (const pseudoName of ['::before', '::after']) {
        const pcs = window.getComputedStyle(node, pseudoName);
        if (!pcs || pcs.content === 'none') continue;
        const pBg = this.resolveColor(pcs.backgroundColor);
        if (!pBg || pBg.a < 0.12) continue;
        const pLum = (0.2126 * pBg.r + 0.7152 * pBg.g + 0.0722 * pBg.b) / 255;
        if ((isDark && pLum >= 0.42) || (!isDark && pLum <= 0.28)) {
          this.capturePseudoOrigin(node);
          this.renderPseudoStyles();
          if (!this.hoverOverrides.has(node)) {
            this.hoverOverrides.set(node, { hadInlineBg: false, prevBg: '', prevPrio: '', hadPseudo: true });
          } else {
            this.hoverOverrides.get(node).hadPseudo = true;
          }
        }
      }
    }

    handleInteractiveState(target) {
      if (!target || target.nodeType !== 1 || !this.currentTheme || this.currentTheme.mode === 'original') return;
      if (this.isWidgetElement(target)) return;

      const chain = [];
      let cur = target;
      let steps = 0;
      while (cur && cur.nodeType === 1 && cur !== document.body && steps < 6) {
        if (this.isWidgetElement(cur)) return;
        chain.push(cur);
        cur = cur.parentElement;
        steps++;
      }

      const run = () => {
        if (!this.currentTheme || this.currentTheme.mode === 'original') return;
        for (const node of chain) {
          if (node.isConnected) this.inspectNodeForHoverFix(node);
        }
      };

      requestAnimationFrame(run);
      // Re-check once more in case CSS background transition finishes slightly later
      if (this.hoverCheckTimer) clearTimeout(this.hoverCheckTimer);
      this.hoverCheckTimer = setTimeout(run, 80);
    }

    handleInteractiveLeave(target) {
      if (!target || target.nodeType !== 1 || this.hoverOverrides.size === 0) return;
      requestAnimationFrame(() => {
        for (const el of Array.from(this.hoverOverrides.keys())) {
          if (!el || !el.isConnected) {
            this.hoverOverrides.delete(el);
            continue;
          }
          let stillActive = false;
          try {
            stillActive = el.matches(':hover') || el.matches(':focus-within');
          } catch (_) {}
          if (!stillActive) {
            this.clearHoverOverride(el);
          }
        }
      });
    }

    // ---------- PDF & Embedded Document Viewer Dark Mode (e.g. WhatsApp Adobe Acrobat PDFs) ----------
    isPdfDarkActive() {
      return Boolean(
        this.currentTheme &&
        this.currentTheme.mode === 'dark' &&
        this.adjustments.pdfDarkMode !== false
      );
    }

    buildPdfFilterString() {
      const theme = this.currentTheme;
      const brightnessBase = Math.min(
        1.05,
        Math.max(0.7, ((this.adjustments.imageBrightness ?? 92) / 100) * 1.02)
      );
      const contrastVal = Math.min(
        1.25,
        Math.max(0.85, ((this.adjustments.contrastBoost ?? 100) / 100) * 1.06)
      );
      const isWarm = theme && (theme.id === 'eye-comfort' || (this.adjustments.warmthBoost || 0) > 10);
      const sepiaAmt = isWarm
        ? Math.min(0.45, Math.max(0.18, (this.adjustments.warmthBoost || 0) / 100 * 0.45 + 0.14))
        : 0;
      const parts = [
        'invert(0.92)',
        'hue-rotate(180deg)',
        `brightness(${brightnessBase.toFixed(2)})`,
        `contrast(${contrastVal.toFixed(2)})`
      ];
      if (sepiaAmt > 0.01) parts.push(`sepia(${sepiaAmt.toFixed(2)})`);
      return parts.join(' ');
    }

    isPdfIframe(iframe) {
      if (!iframe || iframe.tagName !== 'IFRAME') return false;
      const src = (iframe.getAttribute('src') || '').toLowerCase();
      const title = (iframe.getAttribute('title') || '').toLowerCase();
      const name = (iframe.getAttribute('name') || '').toLowerCase();
      const id = (iframe.getAttribute('id') || '').toLowerCase();
      const cls = (typeof iframe.className === 'string' ? iframe.className : '').toLowerCase();

      if (EXCLUDED_IFRAME_RE.test(src)) return false;

      const meta = `${src} ${title} ${name} ${id} ${cls}`;
      if (/\.pdf\b|adobe|acrobat|dc-view|pdfjs|pdf-viewer|document-viewer|docview|documentcloud/.test(meta)) {
        return true;
      }

      // Smart WhatsApp / SPA modal detection: large iframe inside a PDF viewer modal
      // (whose header displays ".pdf", "Edit PDF", or "Adobe Acrobat")
      const rect = iframe.getBoundingClientRect ? iframe.getBoundingClientRect() : null;
      if (!rect || rect.width < 180 || rect.height < 180) return false;

      const modal = iframe.closest(
        '[data-animate-media-viewer="true"], [data-animate-modal-popup="true"], [role="dialog"], [class*="media-viewer" i], [class*="document" i], [id*="adobe" i]'
      );
      if (modal && !modal.closest('#' + WIDGET_HOST_ID)) {
        const headerHint = (modal.getAttribute('aria-label') || '') + ' ' +
          Array.from(modal.querySelectorAll('header, [class*="header" i], button, span, div'))
            .slice(0, 60)
            .map((el) => (el.childNodes.length <= 3 ? (el.textContent || '').trim() : ''))
            .join(' ');
        if (/\.pdf\b|edit pdf|adobe acrobat|document preview/i.test(headerHint)) {
          return true;
        }
      }
      return false;
    }

    scanAndTagPdfElements() {
      if (!this.isPdfDarkActive()) {
        this.clearPdfDarkMode();
        return;
      }

      const found = new Set();

      // 1. Direct PDF embeds & objects (browser built-in PDF viewer)
      document.querySelectorAll('embed[type="application/pdf"], object[type="application/pdf"]').forEach((el) => {
        if (!this.isWidgetElement(el)) found.add(el);
      });

      // 2. PDF / Adobe Acrobat iframes (including WhatsApp Web's embedded Adobe Acrobat viewer!)
      document.querySelectorAll('iframe').forEach((iframe) => {
        if (!this.isWidgetElement(iframe) && this.isPdfIframe(iframe)) {
          found.add(iframe);
        }
      });

      // 3. PDF.js / Google Drive / Adobe DOM canvases
      document.querySelectorAll('canvas').forEach((canvas) => {
        if (this.isWidgetElement(canvas)) return;
        const inViewer = Boolean(canvas.closest(
          '.pdfViewer, .canvasWrapper, [data-page-number], .react-pdf__Page__canvas, ' +
          '.kix-canvas-tile-content, #adobe-dc-view, [id*="adobe" i], [class*="pdf-viewer" i], [class*="document-viewer" i]'
        ));
        if (inViewer) found.add(canvas);
      });

      // Remove stale tags
      for (const el of Array.from(this.pdfElements)) {
        if (!el || !el.isConnected || !found.has(el)) {
          if (el && el.removeAttribute) el.removeAttribute('data-aura-pdf-dark');
          this.pdfElements.delete(el);
        }
      }

      for (const el of found) {
        if (el.getAttribute('data-aura-pdf-dark') !== 'true') {
          el.setAttribute('data-aura-pdf-dark', 'true');
        }
        this.pdfElements.add(el);
      }

      this.renderPdfStyle();
    }

    renderPdfStyle() {
      let styleEl = document.getElementById(PDF_STYLE_ID);
      if (!this.isPdfDarkActive()) {
        if (styleEl) styleEl.remove();
        return;
      }
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = PDF_STYLE_ID;
        (document.head || document.documentElement).appendChild(styleEl);
      }
      const filterStr = this.buildPdfFilterString();
      const stageBg = this.currentTheme.baseBg || '#121417';
      styleEl.textContent = `
        [data-aura-pdf-dark="true"] {
          filter: ${filterStr} !important;
          background-color: ${stageBg} !important;
          color-scheme: dark !important;
        }
      `;
    }

    updatePdfDarkMode() {
      if (!this.isPdfDarkActive()) {
        this.clearPdfDarkMode();
        return;
      }
      this.scanAndTagPdfElements();
    }

    schedulePdfScan() {
      if (this.pdfScanQueued || !this.isPdfDarkActive()) return;
      this.pdfScanQueued = true;
      requestAnimationFrame(() => {
        this.pdfScanQueued = false;
        if (this.isPdfDarkActive()) this.scanAndTagPdfElements();
      });
    }

    clearPdfDarkMode() {
      for (const el of this.pdfElements) {
        if (el && el.removeAttribute) el.removeAttribute('data-aura-pdf-dark');
      }
      this.pdfElements.clear();
      const styleEl = document.getElementById(PDF_STYLE_ID);
      if (styleEl) styleEl.remove();
    }

    startObserver() {
      if (this.observer) return;
      const target = document.documentElement;
      if (!target) return;

      this.observer = new MutationObserver((mutations) => {
        if (this.isApplying || !this.currentTheme || this.currentTheme.mode === 'original') return;
        let sawPdfCandidate = false;
        for (const m of mutations) {
          if (m.type === 'childList') {
            for (const added of m.addedNodes) {
              if (added.nodeType === 1 && !this.isWidgetElement(added)) {
                this.enqueueSubtree(added);
                if (
                  added.tagName === 'IFRAME' ||
                  added.tagName === 'EMBED' ||
                  added.tagName === 'OBJECT' ||
                  added.tagName === 'CANVAS' ||
                  (added.querySelector && added.querySelector('iframe, embed[type="application/pdf"], object[type="application/pdf"], canvas'))
                ) {
                  sawPdfCandidate = true;
                }
              }
            }
          } else if (m.type === 'attributes' && m.target && m.target.nodeType === 1) {
            if (!this.isWidgetElement(m.target) && m.target !== document.documentElement) {
              // Class/theme changed natively on this node -> invalidate cached native colors
              this.originCache.delete(m.target);
              this.svgClassMap.delete(m.target);
              this.pendingQueue.add(m.target);
              this.scheduleFlush();
            }
          }
        }
        if (sawPdfCandidate) {
          this.schedulePdfScan();
        }
      });

      this.observer.observe(target, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'data-theme', 'theme', 'src']
      });
    }

    stopObserver() {
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
    }
  }

  root.AuraDomThemer = AuraDomThemer;
})(typeof globalThis !== 'undefined' ? globalThis : this);

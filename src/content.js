(function (root) {
  'use strict';

  // Only mount the interactive UI in the top-level window; iframes still receive theming
  const isTopFrame = window.top === window.self;
  const hostname = (window.location && window.location.hostname) || 'local';

  const config = root.AuraConfig.THEMES_CONFIG;
  const legacyMap = root.AuraConfig.LEGACY_THEME_MAP || {};
  const defaultSettings = root.AuraConfig.DEFAULT_SETTINGS;
  const colorTheory = root.AuraColorTheory;
  const themer = new root.AuraDomThemer(colorTheory);

  let settings = structuredClone(defaultSettings);
  let widget = null;
  let saveTimer = null;
  let adjustApplyTimer = null;

  function normalizeThemeId(id) {
    if (!id) return 'original';
    const mapped = legacyMap[id] || id;
    return config.themes[mapped] ? mapped : 'original';
  }

  function isExtensionValid() {
    try {
      return Boolean(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
    } catch (_) {
      return false;
    }
  }

  function normalizeTextStyles(raw) {
    const base = defaultSettings.textStyles || {};
    const src = raw || {};
    const rawFont = src.fontFamily || base.fontFamily || 'system';
    const fontFamily = rawFont === 'default' ? 'system' : rawFont;
    const fontStyle = ['auto', 'normal', 'italic'].includes(src.fontStyle) ? src.fontStyle : 'auto';
    const rawWeight = String(src.fontWeight || base.fontWeight || 'default');
    const fontWeight = ['default', '300', '400', '500', '600', '700'].includes(rawWeight) ? rawWeight : 'default';
    const rawLine = Number(src.lineHeightScale ?? base.lineHeightScale ?? 1.0);
    const lineHeightScale = Number.isFinite(rawLine) ? Math.min(2.0, Math.max(0.85, rawLine)) : 1.0;
    const hasCustom = fontFamily !== 'system' || fontStyle !== 'auto' || fontWeight !== 'default' || Math.abs(lineHeightScale - 1.0) >= 0.02;
    return {
      enabled: src.enabled !== undefined ? Boolean(src.enabled) : hasCustom,
      fontFamily,
      fontStyle,
      fontWeight,
      lineHeightScale
    };
  }

  function mergeSettings(raw) {
    const src = raw || {};
    const rawSiteThemes = src.siteThemes || {};
    const siteThemes = {};
    for (const [host, tid] of Object.entries(rawSiteThemes)) {
      siteThemes[host] = normalizeThemeId(tid);
    }
    return {
      ...defaultSettings,
      ...src,
      globalThemeId: normalizeThemeId(src.globalThemeId || defaultSettings.globalThemeId),
      adjustments: {
        ...defaultSettings.adjustments,
        ...(src.adjustments || {})
      },
      widget: {
        ...defaultSettings.widget,
        ...(src.widget || {})
      },
      textStyles: normalizeTextStyles(src.textStyles),
      siteThemes,
      excludedSites: Array.isArray(src.excludedSites) ? [...src.excludedSites] : []
    };
  }

  function isSiteExcluded() {
    return settings.excludedSites.includes(hostname);
  }

  function getActiveThemeId() {
    if (isSiteExcluded()) return 'original';
    if (settings.rememberPerSite && settings.siteThemes[hostname]) {
      return normalizeThemeId(settings.siteThemes[hostname]);
    }
    return normalizeThemeId(settings.globalThemeId);
  }

  function persistSettings(immediate = false) {
    if (saveTimer) clearTimeout(saveTimer);
    const write = () => {
      try {
        if (isExtensionValid() && chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({ auraSettings: settings }, () => {
            try { void (chrome.runtime && chrome.runtime.lastError); } catch (_) {}
          });
        }
      } catch (_) {}
    };
    if (immediate) {
      write();
    } else {
      saveTimer = setTimeout(write, 80);
    }
  }

  function applyCurrentTheme() {
    const themeId = getActiveThemeId();
    const theme = config.themes[themeId] || config.themes.original;
    themer.setTheme(theme, settings.adjustments);
    themer.applyTextStyles(settings.textStyles);

    if (widget) {
      widget.updateState({
        themeId,
        visible: settings.widget.visible,
        tucked: settings.widget.tucked,
        xRatio: settings.widget.xRatio,
        yRatio: settings.widget.yRatio,
        snapEdge: settings.widget.snapEdge,
        rememberPerSite: settings.rememberPerSite,
        isExcluded: isSiteExcluded(),
        adjustments: settings.adjustments,
        textStyles: settings.textStyles
      });
    }
  }

  function applyTextStylesOnly(partial, immediate = true) {
    const merged = normalizeTextStyles({ ...settings.textStyles, ...(partial || {}) });
    const hasCustom =
      merged.fontFamily !== 'system' ||
      merged.fontStyle !== 'auto' ||
      merged.fontWeight !== 'default' ||
      Math.abs(merged.lineHeightScale - 1.0) >= 0.02;
    merged.enabled = partial && partial.enabled !== undefined ? Boolean(partial.enabled) : hasCustom;
    settings.textStyles = merged;
    persistSettings(immediate);
    themer.applyTextStyles(settings.textStyles);
  }

  function selectTheme(themeId) {
    if (!config.themes[themeId]) return;
    if (isSiteExcluded() && themeId !== 'original') {
      settings.excludedSites = settings.excludedSites.filter((h) => h !== hostname);
    }
    if (settings.rememberPerSite) {
      settings.siteThemes[hostname] = themeId;
    } else {
      settings.globalThemeId = themeId;
    }
    persistSettings(true);
    applyCurrentTheme();
  }

  function cycleTheme() {
    const currentId = getActiveThemeId();
    const order = config.cycleOrder;
    const idx = order.indexOf(currentId);
    const nextId = order[(idx + 1) % order.length];
    selectTheme(nextId);
  }

  function initWidget() {
    if (!isTopFrame || widget) return;
    widget = new root.AuraFloatingWidget({
      themesConfig: config,
      hostname,
      onCycleTheme: () => cycleTheme(),
      onSelectTheme: (id) => selectTheme(id),
      onAdjustmentsChange: (nextAdj) => {
        settings.adjustments = { ...settings.adjustments, ...nextAdj };
        persistSettings(false);
        if (adjustApplyTimer) cancelAnimationFrame(adjustApplyTimer);
        adjustApplyTimer = requestAnimationFrame(() => {
          adjustApplyTimer = null;
          const themeId = getActiveThemeId();
          const theme = config.themes[themeId] || config.themes.original;
          themer.setTheme(theme, settings.adjustments);
        });
      },
      onToggleSiteRule: (rule) => {
        if (rule === 'rememberPerSite') {
          settings.rememberPerSite = !settings.rememberPerSite;
        } else if (rule === 'excludeSite') {
          if (isSiteExcluded()) {
            settings.excludedSites = settings.excludedSites.filter((h) => h !== hostname);
          } else {
            settings.excludedSites.push(hostname);
          }
        }
        persistSettings(true);
        applyCurrentTheme();
      },
      onTextStylesChange: (partial, immediate = true) => {
        applyTextStylesOnly(partial, immediate);
      },
      onWidgetStateChange: (partialWidget) => {
        settings.widget = { ...settings.widget, ...partialWidget };
        persistSettings(true);
      }
    });

    widget.mount({
      themeId: getActiveThemeId(),
      visible: settings.widget.visible,
      tucked: settings.widget.tucked,
      xRatio: settings.widget.xRatio,
      yRatio: settings.widget.yRatio,
      snapEdge: settings.widget.snapEdge,
      rememberPerSite: settings.rememberPerSite,
      isExcluded: isSiteExcluded(),
      adjustments: settings.adjustments,
      textStyles: settings.textStyles
    });
  }

  function bootstrap() {
    if (isExtensionValid() && chrome.storage && chrome.storage.local) {
      try {
        chrome.storage.local.get(['auraSettings'], (res) => {
          try {
            if (!isExtensionValid() || chrome.runtime.lastError) return;
            if (res && res.auraSettings) {
              settings = mergeSettings(res.auraSettings);
            }
            applyCurrentTheme();
            if (document.readyState === 'loading') {
              document.addEventListener('DOMContentLoaded', () => {
                initWidget();
                applyCurrentTheme();
              });
            } else {
              initWidget();
            }
          } catch (_) {}
        });
      } catch (_) {}

      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (!isExtensionValid() || areaName !== 'local' || !changes.auraSettings) return;
        const incoming = mergeSettings(changes.auraSettings.newValue);
        if (JSON.stringify(incoming) === JSON.stringify(settings)) return;
        const onlyTextChanged =
          JSON.stringify({ ...incoming, textStyles: null }) ===
          JSON.stringify({ ...settings, textStyles: null });
        settings = incoming;
        if (onlyTextChanged) {
          themer.applyTextStyles(settings.textStyles);
          if (widget) widget.updateState({ textStyles: settings.textStyles });
        } else {
          applyCurrentTheme();
        }
      });

      chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
        if (!isExtensionValid() || !msg || !msg.type) return;
        if (msg.type === 'AURA_CYCLE_THEME') {
          cycleTheme();
          sendResponse({ ok: true, themeId: getActiveThemeId() });
        } else if (msg.type === 'AURA_SET_THEME' && msg.themeId) {
          selectTheme(msg.themeId);
          sendResponse({ ok: true, themeId: getActiveThemeId() });
        } else if (msg.type === 'AURA_SET_TEXT_STYLES' && msg.textStyles) {
          applyTextStylesOnly(msg.textStyles, true);
          if (widget) widget.updateState({ textStyles: settings.textStyles });
          sendResponse({ ok: true, textStyles: settings.textStyles });
        } else if (msg.type === 'AURA_SHOW_WIDGET') {
          settings.widget.visible = true;
          settings.widget.tucked = false;
          persistSettings(true);
          initWidget();
          applyCurrentTheme();
          sendResponse({ ok: true });
        } else if (msg.type === 'AURA_RESET_WIDGET_POS') {
          settings.widget = {
            ...settings.widget,
            visible: true,
            tucked: false,
            xRatio: 0.96,
            yRatio: 0.86,
            snapEdge: 'right'
          };
          persistSettings(true);
          applyCurrentTheme();
          sendResponse({ ok: true });
        } else if (msg.type === 'AURA_GET_STATE') {
          sendResponse({
            hostname,
            themeId: getActiveThemeId(),
            isExcluded: isSiteExcluded(),
            settings
          });
        }
      });
    } else {
      // Fallback for standalone local HTML testing without chrome.* APIs
      applyCurrentTheme();
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
          initWidget();
          applyCurrentTheme();
        });
      } else {
        initWidget();
      }
    }
  }

  bootstrap();
})(typeof globalThis !== 'undefined' ? globalThis : this);

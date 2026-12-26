(function () {
  'use strict';

  const config = window.AuraConfig.THEMES_CONFIG;
  const catalog = window.AuraFontCatalog;
  const listEl = document.getElementById('themes-list');
  const siteEl = document.getElementById('site-label');
  const btnShow = document.getElementById('btn-show-widget');
  const btnReset = document.getElementById('btn-reset-pos');

  const fontSelect = document.getElementById('popup-font-family');
  const weightSelect = document.getElementById('popup-font-weight');
  const lineRange = document.getElementById('popup-line-height');
  const lineValEl = document.getElementById('popup-val-line');
  const fontCountEl = document.getElementById('popup-font-count');
  const previewEl = document.getElementById('popup-font-preview');
  const btnResetText = document.getElementById('btn-popup-reset-text');
  const styleButtons = Array.from(document.querySelectorAll('.seg-btn[data-font-style]'));

  let activeTabId = null;
  let activeThemeId = 'original';
  let textStyles = {
    enabled: false,
    fontFamily: 'system',
    fontStyle: 'auto',
    fontWeight: 'default',
    lineHeightScale: 1.0
  };

  if (catalog && fontSelect) {
    catalog.populateSelect(fontSelect);
    if (fontCountEl) fontCountEl.textContent = `${catalog.TOTAL_COUNT} styles`;
  }

  function syncPreviewAndControls() {
    const fontId = textStyles.fontFamily === 'default' || !textStyles.fontFamily ? 'system' : textStyles.fontFamily;
    const styleVal = textStyles.fontStyle || 'auto';
    const weightVal = String(textStyles.fontWeight || 'default');
    const lineScale = Number(textStyles.lineHeightScale || 1.0);

    if (fontSelect) fontSelect.value = fontId;
    if (weightSelect) weightSelect.value = weightVal;
    if (lineRange) lineRange.value = lineScale;
    if (lineValEl) lineValEl.textContent = `${lineScale.toFixed(2)}×`;
    styleButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-font-style') === styleVal);
    });

    if (previewEl) {
      const entry = catalog ? catalog.get(fontId) : null;
      const url = catalog ? catalog.getGoogleFontUrl(fontId) : null;
      let link = document.getElementById('aura-popup-google-font');
      if (url) {
        if (!link) {
          link = document.createElement('link');
          link.id = 'aura-popup-google-font';
          link.rel = 'stylesheet';
          document.head.appendChild(link);
        }
        if (link.getAttribute('href') !== url) link.setAttribute('href', url);
      } else if (link) {
        link.remove();
      }
      previewEl.style.fontFamily = entry && entry.id !== 'system' && entry.stack ? entry.stack : 'inherit';
      previewEl.style.fontStyle = styleVal === 'auto'
        ? (entry && entry.fontStyle ? entry.fontStyle : 'normal')
        : styleVal;
      previewEl.style.fontWeight = weightVal !== 'default' ? weightVal : '400';
      previewEl.style.letterSpacing = entry && entry.letterSpacing ? entry.letterSpacing : 'normal';
    }
  }

  function emitTextStyles(partial) {
    textStyles = { ...textStyles, ...partial };
    const hasCustom =
      textStyles.fontFamily !== 'system' ||
      textStyles.fontStyle !== 'auto' ||
      textStyles.fontWeight !== 'default' ||
      Math.abs(Number(textStyles.lineHeightScale || 1.0) - 1.0) >= 0.02;
    textStyles.enabled = partial.enabled !== undefined ? Boolean(partial.enabled) : hasCustom;
    syncPreviewAndControls();

    if (activeTabId) {
      chrome.tabs.sendMessage(activeTabId, { type: 'AURA_SET_TEXT_STYLES', textStyles }, () => {
        void chrome.runtime.lastError;
      });
    } else {
      chrome.storage.local.get(['auraSettings'], (res) => {
        const current = (res && res.auraSettings) || {};
        chrome.storage.local.set({ auraSettings: { ...current, textStyles } });
      });
    }
  }

  function renderThemes() {
    listEl.innerHTML = '';
    for (const id of config.cycleOrder) {
      const t = config.themes[id];
      if (!t) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-btn' + (id === activeThemeId ? ' active' : '');
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = t.badgeColor || '#6366f1';
      const label = document.createElement('span');
      label.textContent = t.name;
      btn.appendChild(dot);
      btn.appendChild(label);
      btn.addEventListener('click', () => {
        if (!activeTabId) return;
        chrome.tabs.sendMessage(activeTabId, { type: 'AURA_SET_THEME', themeId: id }, (res) => {
          void chrome.runtime.lastError;
          if (res && res.ok) {
            activeThemeId = res.themeId;
            renderThemes();
          }
        });
      });
      listEl.appendChild(btn);
    }
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (!tab || !tab.id) {
      renderThemes();
      syncPreviewAndControls();
      return;
    }
    activeTabId = tab.id;
    try {
      siteEl.textContent = new URL(tab.url).hostname || 'Current tab';
    } catch {
      siteEl.textContent = 'Current tab';
    }

    chrome.tabs.sendMessage(activeTabId, { type: 'AURA_GET_STATE' }, (res) => {
      void chrome.runtime.lastError;
      if (res && res.themeId) {
        activeThemeId = res.themeId;
      }
      if (res && res.settings && res.settings.textStyles) {
        textStyles = { ...textStyles, ...res.settings.textStyles };
      }
      renderThemes();
      syncPreviewAndControls();
    });
  });

  if (fontSelect) {
    fontSelect.addEventListener('change', () => emitTextStyles({ fontFamily: fontSelect.value }));
  }
  if (weightSelect) {
    weightSelect.addEventListener('change', () => emitTextStyles({ fontWeight: weightSelect.value }));
  }
  styleButtons.forEach((btn) => {
    btn.addEventListener('click', () => emitTextStyles({ fontStyle: btn.getAttribute('data-font-style') }));
  });
  if (lineRange) {
    lineRange.addEventListener('input', () => {
      const val = Number(lineRange.value);
      if (lineValEl) lineValEl.textContent = `${val.toFixed(2)}×`;
      emitTextStyles({ lineHeightScale: val });
    });
  }
  if (btnResetText) {
    btnResetText.addEventListener('click', () => {
      emitTextStyles({
        enabled: false,
        fontFamily: 'system',
        fontStyle: 'auto',
        fontWeight: 'default',
        lineHeightScale: 1.0
      });
    });
  }

  btnShow.addEventListener('click', () => {
    if (!activeTabId) return;
    chrome.tabs.sendMessage(activeTabId, { type: 'AURA_SHOW_WIDGET' }, () => {
      void chrome.runtime.lastError;
    });
  });

  btnReset.addEventListener('click', () => {
    if (!activeTabId) return;
    chrome.tabs.sendMessage(activeTabId, { type: 'AURA_RESET_WIDGET_POS' }, () => {
      void chrome.runtime.lastError;
    });
  });
})();

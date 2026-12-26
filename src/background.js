(function () {
  'use strict';

  chrome.runtime.onInstalled.addListener(() => {
    chrome.storage.local.get(['auraSettings'], (res) => {
      if (!res || !res.auraSettings) {
        chrome.storage.local.set({
          auraSettings: {
            globalThemeId: 'original',
            rememberPerSite: true,
            siteThemes: {},
            excludedSites: [],
            adjustments: {
              warmthBoost: 0,
              contrastBoost: 100,
              imageBrightness: 92,
              pdfDarkMode: true,
              pdfMode: 'ink-scan'
            },
            widget: {
              visible: true,
              tucked: false,
              xRatio: 0.96,
              yRatio: 0.86,
              snapEdge: 'right'
            },
            textStyles: {
              enabled: false,
              fontFamily: 'system',
              fontStyle: 'auto',
              fontWeight: 'default',
              lineHeightScale: 1.0
            }
          }
        });
      }
    });
  });

  chrome.commands.onCommand.addListener((command) => {
    if (command !== 'cycle-theme') return;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs && tabs[0];
      if (!activeTab || !activeTab.id) return;
      chrome.tabs.sendMessage(activeTab.id, { type: 'AURA_CYCLE_THEME' }, () => {
        // Ignore restricted chrome:// or extension pages where content scripts don't run
        void chrome.runtime.lastError;
      });
    });
  });
})();

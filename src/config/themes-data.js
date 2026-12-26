(function (root) {
  'use strict';

  const THEMES_CONFIG = {
    version: '1.1.0',
    defaultThemeId: 'oled-midnight',
    cycleOrder: [
      'original',
      'oled-midnight',
      'nordic-slate',
      'eye-comfort',
      'warm-sepia',
      'crisp-light'
    ],
    themes: {
      original: {
        id: 'original',
        name: 'Original',
        shortName: 'Off',
        description: 'Original website appearance with no theme modifications.',
        mode: 'original',
        badgeColor: '#64748b',
        preview: {
          bg: '#ffffff',
          surface: '#f1f5f9',
          text: '#0f172a',
          accent: '#64748b'
        }
      },
      'oled-midnight': {
        id: 'oled-midnight',
        name: 'OLED Midnight',
        shortName: 'OLED',
        description: 'Pitch-black #000000 canvas with crisp white text and boosted default contrast.',
        mode: 'dark',
        strictSurface: true,
        badgeColor: '#0ea5e9',
        baseBg: '#000000',
        surfaces: ['#000000', '#060709', '#0c0e12', '#14171f'],
        baseText: '#f8fafc',
        mutedText: '#a1aab8',
        borderColor: '#232834',
        linkColor: '#60a5fa',
        selectionBg: '#1d4ed8',
        selectionText: '#ffffff',
        minBgL: 0.0,
        maxBgL: 0.08,
        minTextL: 0.84,
        maxTextL: 0.98,
        warmth: 0.0,
        contrast: 1.15,
        saturationScale: 0.92,
        imageBrightness: 0.88,
        preview: {
          bg: '#000000',
          surface: '#0c0e12',
          text: '#f8fafc',
          accent: '#60a5fa'
        }
      },
      'nordic-slate': {
        id: 'nordic-slate',
        name: 'Nordic Slate',
        shortName: 'Slate',
        description: 'Cool deep navy-slate dark theme with layered blue-grey cards and balanced contrast.',
        mode: 'dark',
        strictSurface: true,
        badgeColor: '#6366f1',
        baseBg: '#141e33',
        surfaces: ['#141e33', '#1b2842', '#243454', '#2f4268'],
        baseText: '#f1f5f9',
        mutedText: '#9fb1cb',
        borderColor: '#36496e',
        linkColor: '#38bdf8',
        selectionBg: '#2563eb',
        selectionText: '#f8fafc',
        minBgL: 0.13,
        maxBgL: 0.27,
        minTextL: 0.76,
        maxTextL: 0.94,
        warmth: 0.0,
        contrast: 1.0,
        saturationScale: 0.90,
        imageBrightness: 0.92,
        preview: {
          bg: '#0f172a',
          surface: '#1e293b',
          text: '#f1f5f9',
          accent: '#38bdf8'
        }
      },
      'eye-comfort': {
        id: 'eye-comfort',
        name: 'Eye Comfort',
        shortName: 'Comfort',
        description: 'Low blue-light warm night mode with soft amber-toned cream text for late-night reading.',
        mode: 'dark',
        strictSurface: true,
        badgeColor: '#f59e0b',
        baseBg: '#1c1712',
        surfaces: ['#1c1712', '#241e17', '#2d261d', '#372e23'],
        baseText: '#efe4d2',
        mutedText: '#bfb09a',
        borderColor: '#43382b',
        linkColor: '#f0b45a',
        selectionBg: '#92400e',
        selectionText: '#fef3c7',
        minBgL: 0.09,
        maxBgL: 0.21,
        minTextL: 0.74,
        maxTextL: 0.89,
        warmth: 0.34,
        contrast: 0.92,
        saturationScale: 0.74,
        imageBrightness: 0.85,
        preview: {
          bg: '#1c1712',
          surface: '#2d261d',
          text: '#efe4d2',
          accent: '#f0b45a'
        }
      },
      'warm-sepia': {
        id: 'warm-sepia',
        name: 'Warm Sepia',
        shortName: 'Sepia',
        description: 'Classic warm parchment reading mode with sharp neutral charcoal ink (never brown text).',
        mode: 'light',
        strictSurface: true,
        badgeColor: '#d97706',
        baseBg: '#f1e7d0',
        surfaces: ['#f1e7d0', '#e9dec3', '#dfd2b4', '#d4c5a3'],
        baseText: '#18181b',
        mutedText: '#4b4b52',
        borderColor: '#c7b898',
        linkColor: '#9a3412',
        selectionBg: '#fde68a',
        selectionText: '#18181b',
        minBgL: 0.80,
        maxBgL: 0.92,
        minTextL: 0.08,
        maxTextL: 0.28,
        warmth: 0.0,
        contrast: 1.0,
        saturationScale: 0.86,
        imageBrightness: 0.96,
        preview: {
          bg: '#f1e7d0',
          surface: '#dfd2b4',
          text: '#18181b',
          accent: '#9a3412'
        }
      },
      'crisp-light': {
        id: 'crisp-light',
        name: 'Crisp Light',
        shortName: 'Crisp',
        description: 'Cool ice-blue daylight theme with crisp navy-ink typography and clean surface layering.',
        mode: 'light',
        strictSurface: true,
        badgeColor: '#3b82f6',
        baseBg: '#ebf3ff',
        surfaces: ['#ebf3ff', '#e0ecff', '#d2e3fc', '#c2d8fa'],
        baseText: '#0b1324',
        mutedText: '#3c4b66',
        borderColor: '#b4cbf0',
        linkColor: '#1d4ed8',
        selectionBg: '#bfdbfe',
        selectionText: '#0b1324',
        minBgL: 0.84,
        maxBgL: 0.96,
        minTextL: 0.06,
        maxTextL: 0.28,
        warmth: 0.0,
        contrast: 1.04,
        saturationScale: 1.0,
        imageBrightness: 1.0,
        preview: {
          bg: '#ebf3ff',
          surface: '#d2e3fc',
          text: '#0b1324',
          accent: '#1d4ed8'
        }
      }
    },
    futureFeatures: {
      textStyles: {
        enabled: false,
        fontFamily: 'system',
        fontSizeScale: 1.0,
        lineHeightScale: 1.0
      }
    }
  };

  const LEGACY_THEME_MAP = {
    'dynamic-dark': 'nordic-slate',
    'eye-comfort-dark': 'eye-comfort',
    'eye-comfort-light': 'warm-sepia'
  };

  const DEFAULT_SETTINGS = {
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
    // Reserved hook for the Text Styles module (50 font families, style, weight, spacing)
    textStyles: {
      enabled: false,
      fontFamily: 'system',
      fontStyle: 'auto',
      fontWeight: 'default',
      lineHeightScale: 1.0
    }
  };

  const api = {
    THEMES_CONFIG,
    LEGACY_THEME_MAP,
    DEFAULT_SETTINGS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.AuraConfig = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

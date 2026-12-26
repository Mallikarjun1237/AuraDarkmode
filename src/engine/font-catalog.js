/**
 * AuraDarkMode Shared Font & Text Style Catalog (Single Source of Truth)
 * Total: 50 distinct styles (30 classic/existing + 20 new curated styles: 15 popular/docs/roman/italic + 5 rare/fancy gems)
 * plus "system" (Website default).
 *
 * Every Google Font includes a carefully chosen local system fallback stack so
 * strict CSP websites (e.g., GitHub, ChatGPT, Gemini) still render cleanly and distinctly.
 */

(function (root) {
  'use strict';

  const SYSTEM_DEFAULT = {
    id: 'system',
    label: 'Website default',
    stack: '',
    googleFont: null,
    fontStyle: null,
    letterSpacing: null,
    tier: 'system',
    group: 'system'
  };

  const GROUPS = [
    { id: 'popular-sans', label: 'Popular & Documentation (Sans)' },
    { id: 'roman-serif', label: 'Roman, Book & Editorial (Serif)' },
    { id: 'italic-styles', label: 'Italic Reading Styles' },
    { id: 'monospace', label: 'Code & Technical Docs (Mono)' },
    { id: 'rare-gems', label: 'Rare & Fancy Gems (Curated)' },
    { id: 'classic-system', label: 'Classic System Fonts (Offline)' }
  ];

  const STYLES = [
    // --- NEW (Popular & Documentation Sans) ---
    {
      id: 'IBM Plex Sans',
      label: 'IBM Plex Sans',
      stack: '"IBM Plex Sans", "Segoe UI", Helvetica, Arial, sans-serif',
      googleFont: 'IBM+Plex+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'popular-sans'
    },
    {
      id: 'DM Sans',
      label: 'DM Sans',
      stack: '"DM Sans", Inter, "Segoe UI", Arial, sans-serif',
      googleFont: 'DM+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'popular-sans'
    },
    {
      id: 'Plus Jakarta Sans',
      label: 'Plus Jakarta Sans',
      stack: '"Plus Jakarta Sans", "Segoe UI", Roboto, Arial, sans-serif',
      googleFont: 'Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'popular-sans'
    },
    {
      id: 'Nunito',
      label: 'Nunito',
      stack: 'Nunito, "Trebuchet MS", "Segoe UI", sans-serif',
      googleFont: 'Nunito:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'popular-sans'
    },
    {
      id: 'Inter',
      label: 'Inter',
      stack: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      googleFont: 'Inter:wght@300;400;500;600;700',
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'popular-sans'
    },
    {
      id: 'Roboto',
      label: 'Roboto',
      stack: 'Roboto, -apple-system, BlinkMacSystemFont, sans-serif',
      googleFont: 'Roboto:ital,wght@0,300;0,400;0,500;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'popular-sans'
    },
    {
      id: 'Open Sans',
      label: 'Open Sans',
      stack: '"Open Sans", "Segoe UI", sans-serif',
      googleFont: 'Open+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'popular-sans'
    },
    {
      id: 'Source Sans Pro',
      label: 'Source Sans Pro',
      stack: '"Source Sans Pro", "Source Sans 3", "Segoe UI", sans-serif',
      googleFont: 'Source+Sans+3:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'popular-sans'
    },
    {
      id: 'Lato',
      label: 'Lato',
      stack: 'Lato, "Segoe UI", sans-serif',
      googleFont: 'Lato:ital,wght@0,300;0,400;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'popular-sans'
    },
    {
      id: 'Montserrat',
      label: 'Montserrat',
      stack: 'Montserrat, "Segoe UI", sans-serif',
      googleFont: 'Montserrat:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'popular-sans'
    },
    {
      id: 'Ubuntu',
      label: 'Ubuntu',
      stack: 'Ubuntu, "Segoe UI", sans-serif',
      googleFont: 'Ubuntu:ital,wght@0,300;0,400;0,500;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'popular-sans'
    },

    // --- NEW + EXISTING (Roman, Book & Editorial Serif) ---
    {
      id: 'Lora',
      label: 'Lora',
      stack: 'Lora, Georgia, "Times New Roman", serif',
      googleFont: 'Lora:ital,wght@0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'roman-serif'
    },
    {
      id: 'Libre Baskerville',
      label: 'Libre Baskerville (Roman)',
      stack: '"Libre Baskerville", "Book Antiqua", Palatino, Georgia, serif',
      googleFont: 'Libre+Baskerville:ital,wght@0,400;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'roman-serif'
    },
    {
      id: 'Source Serif 4',
      label: 'Source Serif 4 (Docs)',
      stack: '"Source Serif 4", Cambria, Georgia, serif',
      googleFont: 'Source+Serif+4:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'roman-serif'
    },
    {
      id: 'Crimson Pro',
      label: 'Crimson Pro',
      stack: '"Crimson Pro", "Book Antiqua", Georgia, serif',
      googleFont: 'Crimson+Pro:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'roman-serif'
    },
    {
      id: 'Book Antiqua',
      label: 'Book Antiqua (Roman · Offline)',
      stack: '"Book Antiqua", Palatino, "Palatino Linotype", Georgia, serif',
      googleFont: null,
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'roman-serif'
    },
    {
      id: 'Constantia',
      label: 'Constantia (Roman · Offline)',
      stack: 'Constantia, Georgia, "Times New Roman", serif',
      googleFont: null,
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'roman-serif'
    },
    {
      id: 'Spectral',
      label: 'Spectral (Screen Roman)',
      stack: 'Spectral, Constantia, Georgia, serif',
      googleFont: 'Spectral:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'roman-serif'
    },
    {
      id: 'Merriweather',
      label: 'Merriweather',
      stack: 'Merriweather, Georgia, serif',
      googleFont: 'Merriweather:ital,wght@0,300;0,400;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'roman-serif'
    },
    {
      id: 'PT Serif',
      label: 'PT Serif',
      stack: '"PT Serif", Georgia, serif',
      googleFont: 'PT+Serif:ital,wght@0,400;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'roman-serif'
    },
    {
      id: 'Garamond',
      label: 'Garamond',
      stack: 'Garamond, "EB Garamond", Georgia, serif',
      googleFont: null,
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'roman-serif'
    },
    {
      id: 'Palatino',
      label: 'Palatino',
      stack: '"Palatino Linotype", "Book Antiqua", Palatino, serif',
      googleFont: null,
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'roman-serif'
    },
    {
      id: 'Cambria',
      label: 'Cambria',
      stack: 'Cambria, Georgia, serif',
      googleFont: null,
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'roman-serif'
    },
    {
      id: 'Georgia',
      label: 'Georgia',
      stack: 'Georgia, serif',
      googleFont: null,
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'roman-serif'
    },
    {
      id: 'Times New Roman',
      label: 'Times New Roman',
      stack: '"Times New Roman", Times, serif',
      googleFont: null,
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'roman-serif'
    },

    // --- NEW (Italic Reading Styles) ---
    {
      id: 'Georgia Italic',
      label: 'Georgia Italic (Offline)',
      stack: 'Georgia, "Times New Roman", serif',
      googleFont: null,
      fontStyle: 'italic',
      letterSpacing: '0.006em',
      tier: 'new-popular',
      group: 'italic-styles'
    },
    {
      id: 'Lora Italic',
      label: 'Lora Italic (Editorial)',
      stack: 'Lora, Georgia, "Times New Roman", serif',
      googleFont: 'Lora:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700',
      fontStyle: 'italic',
      letterSpacing: '0.005em',
      tier: 'new-popular',
      group: 'italic-styles'
    },

    // --- NEW + EXISTING (Monospace & Technical Docs) ---
    {
      id: 'IBM Plex Mono',
      label: 'IBM Plex Mono (Docs)',
      stack: '"IBM Plex Mono", Consolas, "Courier New", monospace',
      googleFont: 'IBM+Plex+Mono:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'monospace'
    },
    {
      id: 'Cascadia Code',
      label: 'Cascadia Code (Offline)',
      stack: '"Cascadia Code", "Cascadia Mono", Consolas, monospace',
      googleFont: null,
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-popular',
      group: 'monospace'
    },
    {
      id: 'JetBrains Mono',
      label: 'JetBrains Mono',
      stack: '"JetBrains Mono", Consolas, monospace',
      googleFont: 'JetBrains+Mono:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'monospace'
    },
    {
      id: 'Fira Code',
      label: 'Fira Code',
      stack: '"Fira Code", Consolas, monospace',
      googleFont: 'Fira+Code:wght@300;400;500;600;700',
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'monospace'
    },
    {
      id: 'Consolas',
      label: 'Consolas',
      stack: 'Consolas, monospace',
      googleFont: null,
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'monospace'
    },
    {
      id: 'Courier New',
      label: 'Courier New',
      stack: '"Courier New", Courier, monospace',
      googleFont: null,
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'monospace'
    },
    {
      id: 'Lucida Console',
      label: 'Lucida Console',
      stack: '"Lucida Console", Monaco, monospace',
      googleFont: null,
      fontStyle: null,
      letterSpacing: null,
      tier: 'existing',
      group: 'monospace'
    },

    // --- 5 NEW RARE & FANCY GEMS ---
    {
      id: 'Atkinson Hyperlegible',
      label: 'Atkinson Hyperlegible ★',
      stack: '"Atkinson Hyperlegible", Verdana, "Segoe UI", sans-serif',
      googleFont: 'Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400',
      fontStyle: null,
      letterSpacing: '0.008em',
      tier: 'new-rare',
      group: 'rare-gems'
    },
    {
      id: 'Literata',
      label: 'Literata (E-Book Gem) ★',
      stack: 'Literata, Constantia, Georgia, serif',
      googleFont: 'Literata:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: null,
      tier: 'new-rare',
      group: 'rare-gems'
    },
    {
      id: 'Cormorant Garamond',
      label: 'Cormorant Garamond (Fancy) ★',
      stack: '"Cormorant Garamond", "Palatino Linotype", "Book Antiqua", serif',
      googleFont: 'Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: '0.012em',
      tier: 'new-rare',
      group: 'rare-gems'
    },
    {
      id: 'Cinzel',
      label: 'Cinzel (Carved Roman) ★',
      stack: 'Cinzel, "Palatino Linotype", Georgia, serif',
      googleFont: 'Cinzel:wght@400;500;600;700',
      fontStyle: null,
      letterSpacing: '0.03em',
      tier: 'new-rare',
      group: 'rare-gems'
    },
    {
      id: 'Fraunces',
      label: 'Fraunces (Soft Fancy Serif) ★',
      stack: 'Fraunces, Georgia, "Book Antiqua", serif',
      googleFont: 'Fraunces:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400',
      fontStyle: null,
      letterSpacing: '0.004em',
      tier: 'new-rare',
      group: 'rare-gems'
    },

    // --- EXISTING CLASSIC SYSTEM FONTS ---
    { id: 'Arial', label: 'Arial', stack: 'Arial, sans-serif', googleFont: null, fontStyle: null, letterSpacing: null, tier: 'existing', group: 'classic-system' },
    { id: 'Arial Black', label: 'Arial Black', stack: '"Arial Black", Arial, sans-serif', googleFont: null, fontStyle: null, letterSpacing: null, tier: 'existing', group: 'classic-system' },
    { id: 'Calibri', label: 'Calibri', stack: 'Calibri, sans-serif', googleFont: null, fontStyle: null, letterSpacing: null, tier: 'existing', group: 'classic-system' },
    { id: 'Candara', label: 'Candara', stack: 'Candara, sans-serif', googleFont: null, fontStyle: null, letterSpacing: null, tier: 'existing', group: 'classic-system' },
    { id: 'Comic Sans MS', label: 'Comic Sans MS', stack: '"Comic Sans MS", cursive', googleFont: null, fontStyle: null, letterSpacing: null, tier: 'existing', group: 'classic-system' },
    { id: 'Helvetica', label: 'Helvetica', stack: 'Helvetica, Arial, sans-serif', googleFont: null, fontStyle: null, letterSpacing: null, tier: 'existing', group: 'classic-system' },
    { id: 'Impact', label: 'Impact', stack: 'Impact, sans-serif', googleFont: null, fontStyle: null, letterSpacing: null, tier: 'existing', group: 'classic-system' },
    { id: 'Segoe UI', label: 'Segoe UI', stack: '"Segoe UI", sans-serif', googleFont: null, fontStyle: null, letterSpacing: null, tier: 'existing', group: 'classic-system' },
    { id: 'Tahoma', label: 'Tahoma', stack: 'Tahoma, sans-serif', googleFont: null, fontStyle: null, letterSpacing: null, tier: 'existing', group: 'classic-system' },
    { id: 'Trebuchet MS', label: 'Trebuchet MS', stack: '"Trebuchet MS", sans-serif', googleFont: null, fontStyle: null, letterSpacing: null, tier: 'existing', group: 'classic-system' },
    { id: 'Verdana', label: 'Verdana', stack: 'Verdana, sans-serif', googleFont: null, fontStyle: null, letterSpacing: null, tier: 'existing', group: 'classic-system' }
  ];

  const BY_ID = new Map();
  BY_ID.set(SYSTEM_DEFAULT.id, SYSTEM_DEFAULT);
  for (const item of STYLES) {
    BY_ID.set(item.id, item);
  }

  function normalizeId(id) {
    if (!id || id === 'default' || id === 'system') return 'system';
    return BY_ID.has(id) ? id : id;
  }

  function get(id) {
    return BY_ID.get(normalizeId(id)) || SYSTEM_DEFAULT;
  }

  function getGoogleFontUrl(id) {
    const entry = get(id);
    if (!entry || !entry.googleFont) return null;
    return `https://fonts.googleapis.com/css2?family=${entry.googleFont}&display=swap`;
  }

  function buildSelectHTML() {
    const parts = [`<option value="${SYSTEM_DEFAULT.id}">${SYSTEM_DEFAULT.label}</option>`];
    for (const grp of GROUPS) {
      const items = STYLES.filter((s) => s.group === grp.id);
      if (!items.length) continue;
      parts.push(`<optgroup label="${grp.label}">`);
      for (const item of items) {
        parts.push(`<option value="${item.id}">${item.label}</option>`);
      }
      parts.push('</optgroup>');
    }
    return parts.join('');
  }

  function populateSelect(selectEl) {
    if (!selectEl) return;
    const prevValue = selectEl.value;
    selectEl.innerHTML = buildSelectHTML();
    if (prevValue && BY_ID.has(prevValue)) {
      selectEl.value = prevValue;
    }
  }

  const api = {
    SYSTEM_DEFAULT,
    GROUPS,
    STYLES,
    TOTAL_COUNT: STYLES.length,
    normalizeId,
    get,
    getGoogleFontUrl,
    buildSelectHTML,
    populateSelect
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.AuraFontCatalog = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

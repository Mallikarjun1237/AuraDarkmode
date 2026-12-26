# AuraDarkMode

AuraDarkMode is a Chrome Manifest V3 extension that applies color-theory-based light and dark themes to websites. It combines an in-page floating control, an extension popup, per-site theme memory, typography controls, and adaptive handling for dynamic pages, embedded PDFs, gradients, SVGs, and interactive states.

## Features

- Six selectable modes:
  - **Original** — leave the website unchanged
  - **OLED Midnight** — pitch-black surfaces with high-contrast text
  - **Nordic Slate** — cool navy-slate dark theme
  - **Eye Comfort** — warm, low-blue-light night reading theme
  - **Warm Sepia** — parchment-style light reading theme
  - **Crisp Light** — cool ice-blue daylight theme
- Color-aware transformations that preserve brand hues while enforcing readable text contrast.
- Per-site theme memory, global theme fallback, and domain exclusion.
- A draggable floating pill with a theme panel, adjustments, and tuck-to-edge behavior.
- Extension popup with theme selection, widget controls, and text-style settings.
- Text styles from a catalog of 50 fonts and presets, including Google Fonts with local fallback stacks.
- Warmth, contrast, and media-brightness adjustments.
- Optional dark-mode filtering for embedded PDF viewers and document canvases.
- Dynamic mutation handling for single-page applications and newly inserted content.
- Hover/focus corrections, pseudo-element gradient handling, and monochrome SVG adaptation.
- Standalone test page for manually checking nested surfaces, gradients, buttons, inputs, and dark navigation bars.

## How It Works

The extension loads its scripts into every URL at `document_start`:

1. `themes-data.js` provides theme definitions and default settings.
2. `font-catalog.js` provides the shared text-style catalog.
3. `color-theory.js` parses and transforms CSS colors.
4. `dom-themer.js` captures native website styles and applies the active theme.
5. `floating-widget.js` creates the in-page control inside a Shadow DOM.
6. `content.js` connects storage, the DOM themer, the widget, and extension messages.

The background service worker initializes storage and forwards `Alt+Shift+T` to the active tab. The content script stores settings in `chrome.storage.local`, listens for storage changes, and applies changes without a full page reload.

The DOM themer:

- Captures original computed styles before modifying them.
- Processes backgrounds, gradients, text, borders, shadows, and monochrome SVG colors.
- Tracks effective background colors and nested surface depth.
- Uses a requestAnimationFrame queue to avoid blocking large pages.
- Watches DOM mutations and re-themes newly inserted elements.
- Uses cached native origins when switching themes to reduce flashes.
- Excludes the floating widget, scripts, media, canvas, iframe, and other protected elements from normal theming.

The widget is mounted only in the top-level frame. Iframes still receive theme transformations, but they do not receive a second widget.

## Installation

No dependency installation is required.

1. Open `chrome://extensions` in Chromium/Chrome.
2. Enable **Developer mode**.
3. Choose **Load unpacked**.
4. Select this project folder (`AuraDarkMode`).
5. Pin AuraDarkMode from the extensions menu if desired.

The extension requires `storage` and `activeTab` permissions.

## Usage

### Floating widget

- Click the pill to cycle through themes.
- Drag the pill to move it; dropping near an edge applies magnetic snapping.
- Click the expand arrow to open theme cards and adjustment controls.
- Use **Tuck** to minimize the widget to an edge tab.
- Use **Site: On/Off** to toggle per-site memory.
- Use **Exclude/Resume** to pause or resume theming for the current hostname.
- Adjust warmth, contrast, media brightness, and PDF dark mode from the panel.
- Change font family, style, weight, and line spacing from the Text Styles section.

### Extension popup

Click the AuraDarkMode toolbar icon to:

- Select a theme for the active tab.
- Show or reset the floating widget.
- Change text styles and preview the selected font.

### Keyboard shortcut

`Alt+Shift+T` cycles to the next theme in the active tab.

## Settings

Settings are stored under the `auraSettings` key in `chrome.storage.local`.

The default structure includes:

- `globalThemeId`
- `rememberPerSite`
- `siteThemes`
- `excludedSites`
- `adjustments`
- `widget`
- `textStyles`

The content script normalizes older theme IDs and merges stored settings with current defaults, so settings created by earlier versions remain usable.

## Theme Configuration

Theme definitions live in two matching locations:

- `config/themes.json` — JSON mirror and web-accessible resource
- `src/config/themes-data.js` — runtime-loaded JavaScript configuration

The theme JSON includes cycle order, defaults, surface ramps, text and border colors, contrast bounds, warmth, saturation, image brightness, and preview colors.

When editing themes, keep both files synchronized. The test suite verifies that their theme keys and cycle order match.

## Project Structure

```text
AuraDarkMode/
├── manifest.json
├── package.json
├── config/
│   └── themes.json
├── src/
│   ├── background.js
│   ├── content.js
│   ├── config/
│   │   └── themes-data.js
│   ├── engine/
│   │   ├── color-theory.js
│   │   ├── dom-themer.js
│   │   └── font-catalog.js
│   ├── popup/
│   │   ├── popup.html
│   │   └── popup.js
│   └── widget/
│       └── floating-widget.js
├── scripts/
│   └── generate-icons.js
├── assets/icons/
├── test/
│   ├── color-theory.test.js
│   └── demo.html
└── .gitignore
```

## Development and Testing

The project has no runtime or test dependencies. It uses Node.js built-in test support.

Run the test suite:

```bash
npm test
```

The tests cover:

- Manifest and referenced-file consistency
- `themes.json`/`themes-data.js` consistency
- Hex, RGB(A), HSL(A), OKLab, OKLCH, `color()`, and named-color parsing
- WCAG contrast and text/background separation
- Brand-hue preservation
- Dark surface layering and OLED darkness
- Gradient token transformation
- Light/dark theme distinctions
- Widget slider step values

Regenerate the extension icons:

```bash
npm run icons
```

This creates 16px, 48px, and 128px PNG icons under `assets/icons`.

## Standalone Test Page

Open `test/demo.html` in a browser to exercise the theming engine without loading the extension. The page uses the shared scripts and falls back to local behavior when Chrome extension APIs are unavailable.

It includes:

- Nested cards and surfaces
- Already-dark navigation
- Brand-colored buttons
- Links and form inputs
- White-fade gradient overlays
- The draggable floating widget

## Notes

- The extension is designed for Chromium/Chrome Manifest V3.
- Restricted browser pages such as `chrome://` and extension pages cannot run content scripts.
- Google Fonts are requested by URL when a font is selected; local fallback stacks remain available on strict CSP pages.
- The floating widget uses a closed-to-the-page Shadow DOM host and is excluded from DOM theming.

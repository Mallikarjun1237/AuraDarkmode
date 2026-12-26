'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const rootDir = path.resolve(__dirname, '..');
const themesJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'config', 'themes.json'), 'utf8'));
const { THEMES_CONFIG } = require('../src/config/themes-data.js');
const ct = require('../src/engine/color-theory.js');

test('manifest.json and themes.json match and all referenced files exist', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, 'AuraDarkMode');

  for (const iconPath of Object.values(manifest.icons)) {
    assert.ok(fs.existsSync(path.join(rootDir, iconPath)), `Missing icon: ${iconPath}`);
  }
  for (const scriptPath of manifest.content_scripts[0].js) {
    assert.ok(fs.existsSync(path.join(rootDir, scriptPath)), `Missing content script: ${scriptPath}`);
  }
  assert.ok(fs.existsSync(path.join(rootDir, manifest.background.service_worker)));
  assert.ok(fs.existsSync(path.join(rootDir, manifest.action.default_popup)));

  assert.deepEqual(THEMES_CONFIG.cycleOrder, themesJson.cycleOrder);
  assert.deepEqual(Object.keys(THEMES_CONFIG.themes), Object.keys(themesJson.themes));
});

test('color parser handles hex, rgb, rgba, hsl, oklch, and named colors', () => {
  assert.deepEqual(ct.parseColor('#fff'), { r: 255, g: 255, b: 255, a: 1 });
  assert.deepEqual(ct.parseColor('#121417'), { r: 18, g: 20, b: 23, a: 1 });
  assert.deepEqual(ct.parseColor('rgba(255, 255, 255, 0.5)'), { r: 255, g: 255, b: 255, a: 0.5 });
  assert.deepEqual(ct.parseColor('rgb(10 20 30 / 80%)'), { r: 10, g: 20, b: 30, a: 0.8 });
  const hslBlue = ct.parseColor('hsl(220, 90%, 56%)');
  assert.ok(hslBlue && hslBlue.b > hslBlue.r);
  const oklchBlue = ct.parseColor('oklch(0.6 0.2 250)');
  assert.ok(oklchBlue && oklchBlue.b > oklchBlue.r);
  assert.deepEqual(ct.parseColor('transparent'), { r: 0, g: 0, b: 0, a: 0 });
});

test('text and background never collapse to the same color and always meet WCAG 4.5:1', () => {
  const bgInputs = ['#ffffff', '#f8fafc', '#e2e8f0', '#94a3b8', '#1e293b', '#000000', '#1a73e8', '#facc15'];
  const fgInputs = ['#000000', '#111827', '#475569', '#94a3b8', '#ffffff', '#2563eb', '#dc2626'];

  for (const themeId of ['oled-midnight', 'nordic-slate', 'eye-comfort', 'warm-sepia', 'crisp-light']) {
    const theme = THEMES_CONFIG.themes[themeId];
    for (const bgHex of bgInputs) {
      const bgParsed = ct.parseColor(bgHex);
      const nextBg = ct.modifyBackgroundColor(bgParsed, theme, { layerDepth: 1 });
      for (const fgHex of fgInputs) {
        const fgParsed = ct.parseColor(fgHex);
        const nextFg = ct.modifyTextColor(fgParsed, nextBg, theme, { minContrast: 4.5 });
        const ratio = ct.getContrastRatio(nextFg, nextBg);
        assert.ok(
          ratio >= 4.5,
          `Contrast too low (${ratio.toFixed(2)}) for theme=${themeId}, bg=${bgHex}, fg=${fgHex}`
        );
        assert.equal(
          ct.isSameColor(nextFg, nextBg, 18),
          false,
          `Text and bg collapsed to similar color in ${themeId}: ${ct.formatColor(nextFg)} vs ${ct.formatColor(nextBg)}`
        );
      }
    }
  }
});

test('brand/chromatic buttons preserve hue instead of naive color inversion', () => {
  const darkTheme = THEMES_CONFIG.themes['nordic-slate'];
  const brandColors = [
    { name: 'Google Blue', hex: '#1a73e8' },
    { name: 'Success Green', hex: '#16a34a' },
    { name: 'Danger Red', hex: '#dc2626' }
  ];

  for (const item of brandColors) {
    const orig = ct.parseColor(item.hex);
    const origHsl = ct.rgbToHsl(orig.r, orig.g, orig.b);
    const transformed = ct.modifyBackgroundColor(orig, darkTheme, { isInteractive: true });
    const nextHsl = ct.rgbToHsl(transformed.r, transformed.g, transformed.b);

    let hueDiff = Math.abs(origHsl.h - nextHsl.h);
    if (hueDiff > 180) hueDiff = 360 - hueDiff;
    assert.ok(hueDiff < 12, `${item.name} hue drifted too far (${hueDiff.toFixed(1)} deg)`);
    assert.ok(nextHsl.s > 0.35, `${item.name} lost chromatic identity`);
  }
});

test('already-dark surfaces stay dark in dark mode and nested layers remain distinct', () => {
  const darkTheme = THEMES_CONFIG.themes['nordic-slate'];
  const alreadyDarkNav = ct.modifyBackgroundColor(ct.parseColor('#0f172a'), darkTheme, { layerDepth: 1 });
  assert.ok(
    ct.getRelativeLuminance(alreadyDarkNav) < 0.08,
    'Already-dark navbar must remain dark in dark mode (not inverted to white)'
  );

  const l0 = ct.modifyBackgroundColor(ct.parseColor('#ffffff'), darkTheme, { layerDepth: 0 });
  const l1 = ct.modifyBackgroundColor(ct.parseColor('#f8fafc'), darkTheme, { layerDepth: 1 });
  const l2 = ct.modifyBackgroundColor(ct.parseColor('#e2e8f0'), darkTheme, { layerDepth: 2 });
  assert.equal(ct.isSameColor(l0, l2, 6), false, 'Nested layers must stay visually distinct');
  assert.ok(ct.getRelativeLuminance(l2) > ct.getRelativeLuminance(l0));
  assert.ok(ct.getRelativeLuminance(l1) >= ct.getRelativeLuminance(l0));
});

test('gradient bottom white-fade patches are transformed cleanly in all modes', () => {
  const whiteFade = 'linear-gradient(to bottom, rgba(255, 255, 255, 0), #ffffff)';

  for (const themeId of ['oled-midnight', 'nordic-slate', 'eye-comfort', 'warm-sepia', 'crisp-light']) {
    const theme = THEMES_CONFIG.themes[themeId];
    const out = ct.modifyCssColorTokens(whiteFade, theme, { role: 'background', layerDepth: 0 });
    assert.ok(out.startsWith('linear-gradient(to bottom, '), 'Gradient structure preserved');
    assert.equal(out.includes('#ffffff'), false, `Leftover #ffffff white fade in ${themeId}`);
    assert.equal(out.includes('rgba(255, 255, 255, 0)'), false, `Leftover white transparent stop in ${themeId}`);
    assert.ok(out.includes(', 0)'), 'Zero-alpha stop preserved');
  }
});

test('warm off-whites (#efeae2) map to clean neutral surfaces instead of muddy brown', () => {
  const darkTheme = THEMES_CONFIG.themes['nordic-slate'];
  const eyeComfort = THEMES_CONFIG.themes['eye-comfort'];

  const waWallpaper = ct.parseColor('#efeae2');
  const waHeader = ct.parseColor('#eae6df');
  assert.equal(ct.isNeutralColor(waWallpaper, ct.rgbToHsl(waWallpaper.r, waWallpaper.g, waWallpaper.b)), true);
  assert.equal(ct.isNeutralColor(waHeader, ct.rgbToHsl(waHeader.r, waHeader.g, waHeader.b)), true);

  const darkWall = ct.modifyBackgroundColor(waWallpaper, darkTheme, { layerDepth: 0 });
  assert.ok(darkWall.b >= darkWall.r, `Nordic Slate wallpaper should be cool slate, not brown (${ct.formatColor(darkWall)})`);

  const comfortWall = ct.modifyBackgroundColor(waWallpaper, eyeComfort, { layerDepth: 0 });
  assert.ok(ct.getChroma(comfortWall) < 0.08, `Eye Comfort wallpaper became too muddy/chromatic (${ct.formatColor(comfortWall)})`);
});

test('light pastel bubbles (#d9fdd3) convert to refined dark tones without neon saturation', () => {
  const bubbleOrig = ct.parseColor('#d9fdd3');
  const darkText = ct.parseColor('#111b21');

  for (const themeId of ['nordic-slate', 'oled-midnight', 'eye-comfort']) {
    const theme = THEMES_CONFIG.themes[themeId];
    const nextBubble = ct.modifyBackgroundColor(bubbleOrig, theme, { layerDepth: 1 });
    const nextHsl = ct.rgbToHsl(nextBubble.r, nextBubble.g, nextBubble.b);
    assert.ok(nextHsl.s <= 0.72, `Pastel bubble too neon/saturated in ${themeId}: s=${nextHsl.s.toFixed(2)}`);
    assert.ok(nextHsl.l >= 0.10 && nextHsl.l <= 0.30, `Pastel bubble lightness out of dark range in ${themeId}: l=${nextHsl.l.toFixed(2)}`);

    const nextText = ct.modifyTextColor(darkText, nextBubble, theme, { minContrast: 4.5 });
    assert.ok(ct.getContrastRatio(nextText, nextBubble) >= 4.5);
  }
});

test('widget range sliders increment linearly by 1% (step="1")', () => {
  const widgetSrc = fs.readFileSync(path.join(rootDir, 'src', 'widget', 'floating-widget.js'), 'utf8');
  assert.match(widgetSrc, /id="range-warmth"[^>]*step="1"/);
  assert.match(widgetSrc, /id="range-contrast"[^>]*step="1"/);
  assert.match(widgetSrc, /id="range-brightness"[^>]*step="1"/);
});

test('CSS Color 4 (oklab, color(srgb), display-p3) and gradient tokens parse & transform cleanly', () => {
  const oklabWhite = ct.parseColor('oklab(0.95 0 0)');
  assert.ok(oklabWhite && oklabWhite.r > 220 && oklabWhite.g > 220 && oklabWhite.b > 220);

  const oklabDark = ct.parseColor('oklab(0.2 0 0 / 0.9)');
  assert.ok(oklabDark && oklabDark.r < 40 && Math.abs(oklabDark.a - 0.9) < 0.01);

  const srgb = ct.parseColor('color(srgb 0.1 0.45 0.9 / 0.8)');
  assert.ok(srgb && srgb.b > srgb.r && Math.abs(srgb.a - 0.8) < 0.01);

  const p3 = ct.parseColor('color(display-p3 0.2 0.8 0.4)');
  assert.ok(p3 && p3.g > p3.r);

  const lightTheme = THEMES_CONFIG.themes['crisp-light'];
  const darkFade = 'linear-gradient(to bottom, oklab(0.15 0 0 / 0.95), rgba(0, 0, 0, 0))';
  const transformedFade = ct.modifyCssColorTokens(darkFade, lightTheme, { role: 'background', layerDepth: 0 });
  assert.equal(transformedFade.includes('oklab('), false, 'oklab stop should be converted to light theme');
  assert.equal(transformedFade.includes('rgba(0, 0, 0, 0)'), false, 'dark fade stop should convert to light surface');
});

test('WhatsApp pastel green (#d9fdd3) shifts to calm emerald-teal and dark highlights soften in Light mode', () => {
  const darkTheme = THEMES_CONFIG.themes['nordic-slate'];
  const waBubble = ct.modifyBackgroundColor(ct.parseColor('#d9fdd3'), darkTheme, { layerDepth: 1 });
  const bubbleHsl = ct.rgbToHsl(waBubble.r, waBubble.g, waBubble.b);
  assert.ok(bubbleHsl.h >= 140 && bubbleHsl.h <= 172, `Expected emerald-teal hue (140..172), got ${bubbleHsl.h.toFixed(1)}`);

  const lightTheme = THEMES_CONFIG.themes['crisp-light'];
  const darkHighlight = ct.parseColor('#1a4789');
  const lightHighlight = ct.modifyBackgroundColor(darkHighlight, lightTheme, { isInteractive: false });
  const hlHsl = ct.rgbToHsl(lightHighlight.r, lightHighlight.g, lightHighlight.b);
  assert.ok(hlHsl.l >= 0.70, `Dark-mode highlight must soften in Light mode (got l=${hlHsl.l.toFixed(2)})`);
  const textOnHl = ct.modifyTextColor(ct.parseColor('#ffffff'), lightHighlight, lightTheme, { minContrast: 4.5 });
  assert.ok(ct.getContrastRatio(textOnHl, lightHighlight) >= 4.5);
});

test('Warm Sepia and Crisp Light keep text sharp neutral charcoal (never brown) and themes stay distinct', () => {
  const sepia = THEMES_CONFIG.themes['warm-sepia'];
  const crisp = THEMES_CONFIG.themes['crisp-light'];
  const oled = THEMES_CONFIG.themes['oled-midnight'];
  const slate = THEMES_CONFIG.themes['nordic-slate'];
  const comfort = THEMES_CONFIG.themes['eye-comfort'];

  // Text on Sepia & Crisp Light must remain crisp neutral ink even with warmthBoost
  const sepiaBg = ct.modifyBackgroundColor(ct.parseColor('#ffffff'), sepia, { layerDepth: 0 });
  for (const srcText of ['#000000', '#1f1f1f', '#3c4043', '#ffffff']) {
    const sepiaText = ct.modifyTextColor(ct.parseColor(srcText), sepiaBg, sepia, {
      adjustments: { warmthBoost: 50, contrastBoost: 100 }
    });
    assert.ok(
      ct.getChroma(sepiaText) < 0.04,
      `Sepia text turned tinted/brown for ${srcText}: ${ct.formatColor(sepiaText)}`
    );
  }

  // Crisp Light must have a cool bluish tint (b > r)
  const crispBg = ct.modifyBackgroundColor(ct.parseColor('#ffffff'), crisp, { layerDepth: 0 });
  assert.ok(crispBg.b > crispBg.r + 8, `Crisp Light should have a cool bluish touch (${ct.formatColor(crispBg)})`);

  // OLED Midnight must be pitch dark and significantly darker than Nordic Slate
  const oledBg0 = ct.modifyBackgroundColor(ct.parseColor('#ffffff'), oled, { layerDepth: 0 });
  const oledBg1 = ct.modifyBackgroundColor(ct.parseColor('#f1f5f9'), oled, { layerDepth: 1 });
  const slateBg0 = ct.modifyBackgroundColor(ct.parseColor('#ffffff'), slate, { layerDepth: 0 });
  assert.ok(ct.getRelativeLuminance(oledBg0) < 0.005, `OLED base must be pitch black (${ct.formatColor(oledBg0)})`);
  assert.ok(ct.getRelativeLuminance(oledBg1) < 0.015, `OLED card must be ultra-dark (${ct.formatColor(oledBg1)})`);
  assert.ok(ct.getRelativeLuminance(slateBg0) > ct.getRelativeLuminance(oledBg0) + 0.01);

  // All 5 active themes must have measurably distinct base backgrounds
  const activeBases = [oled, slate, comfort, sepia, crisp].map((t) => ct.parseColor(t.baseBg));
  for (let i = 0; i < activeBases.length; i++) {
    for (let j = i + 1; j < activeBases.length; j++) {
      assert.equal(ct.isSameColor(activeBases[i], activeBases[j], 10), false);
    }
  }
});

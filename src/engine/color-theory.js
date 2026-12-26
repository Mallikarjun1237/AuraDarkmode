(function (root) {
  'use strict';

  const NAMED_COLORS = {
    transparent: [0, 0, 0, 0],
    black: [0, 0, 0, 1],
    white: [255, 255, 255, 1],
    red: [255, 0, 0, 1],
    green: [0, 128, 0, 1],
    blue: [0, 0, 255, 1],
    yellow: [255, 255, 0, 1],
    cyan: [0, 255, 255, 1],
    magenta: [255, 0, 255, 1],
    gray: [128, 128, 128, 1],
    grey: [128, 128, 128, 1],
    silver: [192, 192, 192, 1],
    maroon: [128, 0, 0, 1],
    olive: [128, 128, 0, 1],
    lime: [0, 255, 0, 1],
    aqua: [0, 255, 255, 1],
    teal: [0, 128, 128, 1],
    navy: [0, 0, 128, 1],
    fuchsia: [255, 0, 255, 1],
    purple: [128, 0, 128, 1],
    orange: [255, 165, 0, 1],
    pink: [255, 192, 203, 1],
    brown: [165, 42, 42, 1],
    gold: [255, 215, 0, 1],
    indigo: [75, 0, 130, 1],
    violet: [238, 130, 238, 1],
    coral: [255, 127, 80, 1],
    crimson: [220, 20, 60, 1],
    ivory: [255, 255, 240, 1],
    beige: [245, 245, 220, 1],
    linen: [250, 240, 230, 1],
    whitesmoke: [245, 245, 245, 1],
    snow: [255, 250, 250, 1],
    ghostwhite: [248, 248, 255, 1],
    aliceblue: [240, 248, 255, 1],
    slategray: [112, 128, 144, 1],
    slategrey: [112, 128, 144, 1],
    darkslategray: [47, 79, 79, 1],
    darkslategrey: [47, 79, 79, 1],
    lightgray: [211, 211, 211, 1],
    lightgrey: [211, 211, 211, 1],
    darkgray: [169, 169, 169, 1],
    darkgrey: [169, 169, 169, 1],
    dimgray: [105, 105, 105, 1],
    dimgrey: [105, 105, 105, 1],
    rebeccapurple: [102, 51, 153, 1]
  };

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function clampByte(val) {
    return Math.round(clamp(val, 0, 255));
  }

  function parseColor(input) {
    if (!input || typeof input !== 'string') return null;
    const raw = input.trim().toLowerCase();
    if (!raw || raw === 'none' || raw === 'inherit' || raw === 'initial' || raw === 'unset' || raw === 'currentcolor') {
      return null;
    }

    if (NAMED_COLORS[raw]) {
      const [r, g, b, a] = NAMED_COLORS[raw];
      return { r, g, b, a };
    }

    if (raw.startsWith('#')) {
      const hex = raw.slice(1);
      if (hex.length === 3 || hex.length === 4) {
        const r = parseInt(hex[0] + hex[0], 16);
        const g = parseInt(hex[1] + hex[1], 16);
        const b = parseInt(hex[2] + hex[2], 16);
        const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
        if ([r, g, b, a].some(Number.isNaN)) return null;
        return { r, g, b, a };
      }
      if (hex.length === 6 || hex.length === 8) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
        if ([r, g, b, a].some(Number.isNaN)) return null;
        return { r, g, b, a };
      }
      return null;
    }

    const rgbMatch = raw.match(/^rgba?\(\s*([^)]+)\s*\)$/);
    if (rgbMatch) {
      const parts = rgbMatch[1].replace(/\s*\/\s*/g, ',').split(/[\s,]+/).filter(Boolean);
      if (parts.length < 3) return null;
      const parseChannel = (token) => {
        if (token.endsWith('%')) {
          return clampByte((parseFloat(token) / 100) * 255);
        }
        return clampByte(parseFloat(token));
      };
      const r = parseChannel(parts[0]);
      const g = parseChannel(parts[1]);
      const b = parseChannel(parts[2]);
      let a = 1;
      if (parts[3] !== undefined) {
        a = parts[3].endsWith('%') ? clamp(parseFloat(parts[3]) / 100, 0, 1) : clamp(parseFloat(parts[3]), 0, 1);
      }
      if ([r, g, b, a].some(Number.isNaN)) return null;
      return { r, g, b, a };
    }

    const hslMatch = raw.match(/^hsla?\(\s*([^)]+)\s*\)$/);
    if (hslMatch) {
      const parts = hslMatch[1].replace(/\s*\/\s*/g, ',').split(/[\s,]+/).filter(Boolean);
      if (parts.length < 3) return null;
      let h = parseFloat(parts[0]);
      if (parts[0].endsWith('turn')) h *= 360;
      else if (parts[0].endsWith('rad')) h = (h * 180) / Math.PI;
      const s = clamp(parseFloat(parts[1]) / 100, 0, 1);
      const l = clamp(parseFloat(parts[2]) / 100, 0, 1);
      let a = 1;
      if (parts[3] !== undefined) {
        a = parts[3].endsWith('%') ? clamp(parseFloat(parts[3]) / 100, 0, 1) : clamp(parseFloat(parts[3]), 0, 1);
      }
      if ([h, s, l, a].some(Number.isNaN)) return null;
      const rgb = hslToRgb(h, s, l);
      return { ...rgb, a };
    }

    const oklabMatch = raw.match(/^oklab\(\s*([^)]+)\s*\)$/);
    if (oklabMatch) {
      const parts = oklabMatch[1].replace(/\s*\/\s*/g, ' ').split(/\s+/).filter(Boolean);
      if (parts.length < 3) return null;
      const L = parts[0].endsWith('%') ? parseFloat(parts[0]) / 100 : parseFloat(parts[0]);
      const aLab = parts[1].endsWith('%') ? (parseFloat(parts[1]) / 100) * 0.4 : parseFloat(parts[1]);
      const bLab = parts[2].endsWith('%') ? (parseFloat(parts[2]) / 100) * 0.4 : parseFloat(parts[2]);
      let alpha = 1;
      if (parts[3] !== undefined) {
        alpha = parts[3].endsWith('%') ? clamp(parseFloat(parts[3]) / 100, 0, 1) : clamp(parseFloat(parts[3]), 0, 1);
      }
      if ([L, aLab, bLab, alpha].some(Number.isNaN)) return null;
      const rgb = oklabToRgb(L, aLab, bLab);
      return { ...rgb, a: alpha };
    }

    const oklchMatch = raw.match(/^oklch\(\s*([^)]+)\s*\)$/);
    if (oklchMatch) {
      const parts = oklchMatch[1].replace(/\s*\/\s*/g, ' ').split(/\s+/).filter(Boolean);
      if (parts.length < 3) return null;
      const L = parts[0].endsWith('%') ? parseFloat(parts[0]) / 100 : parseFloat(parts[0]);
      const C = parts[1].endsWith('%') ? (parseFloat(parts[1]) / 100) * 0.4 : parseFloat(parts[1]);
      let H = parseFloat(parts[2]);
      if (parts[2].endsWith('turn')) H *= 360;
      else if (parts[2].endsWith('rad')) H = (H * 180) / Math.PI;
      let a = 1;
      if (parts[3] !== undefined) {
        a = parts[3].endsWith('%') ? clamp(parseFloat(parts[3]) / 100, 0, 1) : clamp(parseFloat(parts[3]), 0, 1);
      }
      if ([L, C, H, a].some(Number.isNaN)) return null;
      const rgb = oklchToRgb(L, C, H);
      return { ...rgb, a };
    }

    const colorFnMatch = raw.match(/^color\(\s*([a-z0-9-]+)\s+([^)]+)\s*\)$/);
    if (colorFnMatch) {
      const space = colorFnMatch[1];
      const parts = colorFnMatch[2].replace(/\s*\/\s*/g, ' ').split(/\s+/).filter(Boolean);
      if (parts.length < 3) return null;
      const parseComp = (tok) => (tok.endsWith('%') ? parseFloat(tok) / 100 : parseFloat(tok));
      const c1 = parseComp(parts[0]);
      const c2 = parseComp(parts[1]);
      const c3 = parseComp(parts[2]);
      let a = 1;
      if (parts[3] !== undefined) {
        a = parts[3].endsWith('%') ? clamp(parseFloat(parts[3]) / 100, 0, 1) : clamp(parseFloat(parts[3]), 0, 1);
      }
      if ([c1, c2, c3, a].some(Number.isNaN)) return null;
      if (space === 'srgb') {
        return { r: clampByte(c1 * 255), g: clampByte(c2 * 255), b: clampByte(c3 * 255), a };
      }
      if (space === 'srgb-linear') {
        const enc = (v) => {
          const cl = clamp(v, 0, 1);
          return cl <= 0.0031308 ? 12.92 * cl : 1.055 * Math.pow(cl, 1 / 2.4) - 0.055;
        };
        return { r: clampByte(enc(c1) * 255), g: clampByte(enc(c2) * 255), b: clampByte(enc(c3) * 255), a };
      }
      if (space === 'display-p3') {
        const dec = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
        const lr = dec(c1);
        const lg = dec(c2);
        const lb = dec(c3);
        const sr = 1.2249401 * lr - 0.2246988 * lg - 0.0002413 * lb;
        const sg = -0.0420569 * lr + 1.0420569 * lg;
        const sb = -0.0196376 * lr - 0.0786361 * lg + 1.0982737 * lb;
        const enc = (v) => {
          const cl = clamp(v, 0, 1);
          return cl <= 0.0031308 ? 12.92 * cl : 1.055 * Math.pow(cl, 1 / 2.4) - 0.055;
        };
        return { r: clampByte(enc(sr) * 255), g: clampByte(enc(sg) * 255), b: clampByte(enc(sb) * 255), a };
      }
    }

    return null;
  }

  function oklabToRgb(L, a, b) {
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.291485548 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const lr = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const lb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

    const encode = (c) => {
      const clamped = clamp(c, 0, 1);
      return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    };

    return {
      r: clampByte(encode(lr) * 255),
      g: clampByte(encode(lg) * 255),
      b: clampByte(encode(lb) * 255)
    };
  }

  function oklchToRgb(L, C, Hdeg) {
    const hRad = (Hdeg * Math.PI) / 180;
    return oklabToRgb(L, C * Math.cos(hRad), C * Math.sin(hRad));
  }

  function formatColor(rgb) {
    if (!rgb) return '';
    const r = clampByte(rgb.r);
    const g = clampByte(rgb.g);
    const b = clampByte(rgb.b);
    const a = rgb.a === undefined ? 1 : clamp(rgb.a, 0, 1);
    if (a >= 0.999) {
      return `rgb(${r}, ${g}, ${b})`;
    }
    const alphaStr = Number(a.toFixed(3));
    return `rgba(${r}, ${g}, ${b}, ${alphaStr})`;
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rn:
          h = (gn - bn) / d + (gn < bn ? 6 : 0);
          break;
        case gn:
          h = (bn - rn) / d + 2;
          break;
        default:
          h = (rn - gn) / d + 4;
          break;
      }
      h *= 60;
    }

    return { h, s, l };
  }

  function hslToRgb(h, s, l) {
    const hue = ((h % 360) + 360) % 360;
    const sat = clamp(s, 0, 1);
    const light = clamp(l, 0, 1);

    if (sat === 0) {
      const v = clampByte(light * 255);
      return { r: v, g: v, b: v };
    }

    const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat;
    const p = 2 * light - q;
    const hk = hue / 360;

    const hue2rgb = (t) => {
      let tn = t;
      if (tn < 0) tn += 1;
      if (tn > 1) tn -= 1;
      if (tn < 1 / 6) return p + (q - p) * 6 * tn;
      if (tn < 1 / 2) return q;
      if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
      return p;
    };

    return {
      r: clampByte(hue2rgb(hk + 1 / 3) * 255),
      g: clampByte(hue2rgb(hk) * 255),
      b: clampByte(hue2rgb(hk - 1 / 3) * 255)
    };
  }

  function getRelativeLuminance(rgb) {
    const linearize = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * linearize(rgb.r) + 0.7152 * linearize(rgb.g) + 0.0722 * linearize(rgb.b);
  }

  function getPerceivedBrightness(rgb) {
    return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  }

  function blendOver(fg, bg) {
    if (!fg) return bg;
    if (!bg) return fg;
    const a = fg.a === undefined ? 1 : clamp(fg.a, 0, 1);
    if (a >= 0.999) return { r: fg.r, g: fg.g, b: fg.b, a: 1 };
    return {
      r: clampByte(fg.r * a + bg.r * (1 - a)),
      g: clampByte(fg.g * a + bg.g * (1 - a)),
      b: clampByte(fg.b * a + bg.b * (1 - a)),
      a: 1
    };
  }

  function getContrastRatio(c1, c2) {
    const lum1 = getRelativeLuminance(c1);
    const lum2 = getRelativeLuminance(c2);
    const bright = Math.max(lum1, lum2);
    const dark = Math.min(lum1, lum2);
    return (bright + 0.05) / (dark + 0.05);
  }

  function mixColors(c1, c2, t) {
    const k = clamp(t, 0, 1);
    return {
      r: clampByte(c1.r + (c2.r - c1.r) * k),
      g: clampByte(c1.g + (c2.g - c1.g) * k),
      b: clampByte(c1.b + (c2.b - c1.b) * k),
      a: c1.a !== undefined ? c1.a : 1
    };
  }

  function getChroma(rgb) {
    return (Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b)) / 255;
  }

  function isNeutralColor(rgb, hsl) {
    const chroma = getChroma(rgb);
    return chroma < 0.095 || hsl.s < 0.14 || hsl.l > 0.94 || hsl.l < 0.06;
  }

  function applyWarmthAndContrast(rgb, theme, adjustments = {}) {
    if (!rgb || theme.mode === 'original') return rgb;
    const { skipWarmth = false } = adjustments;
    const warmthExtra = skipWarmth ? 0 : clamp((adjustments.warmthBoost || 0) / 100, 0, 0.75);
    const warmth = skipWarmth ? 0 : clamp((theme.warmth || 0) + warmthExtra * 0.65, 0, 0.85);
    const contrastFactor = clamp(
      (theme.contrast || 1.0) * ((adjustments.contrastBoost || 100) / 100),
      0.75,
      1.3
    );

    let r = rgb.r;
    let g = rgb.g;
    let b = rgb.b;

    if (contrastFactor !== 1.0) {
      r = clampByte((r - 128) * contrastFactor + 128);
      g = clampByte((g - 128) * contrastFactor + 128);
      b = clampByte((b - 128) * contrastFactor + 128);
    }

    if (warmth > 0) {
      // Optical color-temperature warmth: attenuates blue proportionally so dark surfaces
      // stay clean charcoal and saturated greens/blues retain natural hue harmony.
      const lum = getPerceivedBrightness({ r, g, b });
      const satSuppress = 1 - clamp(getChroma({ r, g, b }) * 0.55, 0, 0.45);
      const blueScale = 1 - warmth * 0.24 * satSuppress;
      const redBoost = 1 + warmth * 0.03 * (0.4 + lum * 0.6) * satSuppress;
      r = clampByte(r * redBoost);
      b = clampByte(b * blueScale);
    }

    return { r, g, b, a: rgb.a !== undefined ? rgb.a : 1 };
  }

  function getSurfacePalette(theme) {
    const rawSurfaces = Array.isArray(theme.surfaces) && theme.surfaces.length
      ? theme.surfaces
      : [theme.baseBg || '#121417'];
    return rawSurfaces.map((hex) => parseColor(hex) || { r: 18, g: 20, b: 23, a: 1 });
  }

  function isSameColor(c1, c2, tolerance = 8) {
    if (!c1 || !c2) return false;
    return (
      Math.abs(c1.r - c2.r) <= tolerance &&
      Math.abs(c1.g - c2.g) <= tolerance &&
      Math.abs(c1.b - c2.b) <= tolerance
    );
  }

  /**
   * Dark Reader-inspired background transformation:
   * - Uses perceptual chroma so warm off-whites (#efeae2) map to clean surfaces instead of brown
   * - Compresses pastel saturation in dark modes so soft mint/blue bubbles stay refined, not neon
   * - Preserves layer depth and brand hues
   */
  function modifyBackgroundColor(rgb, theme, options = {}) {
    if (!rgb) return null;
    if (theme.mode === 'original') return { ...rgb };
    const alpha = rgb.a === undefined ? 1 : clamp(rgb.a, 0, 1);
    const { layerDepth = 0, adjustments = {}, isInteractive = false } = options;
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const chroma = getChroma(rgb);
    const surfaces = getSurfacePalette(theme);
    const clampedDepth = clamp(layerDepth, 0, surfaces.length - 1);
    const targetSurface = surfaces[clampedDepth];

    if (alpha <= 0.005) {
      const zeroTint = applyWarmthAndContrast(targetSurface, theme, adjustments);
      return { r: zeroTint.r, g: zeroTint.g, b: zeroTint.b, a: 0 };
    }

    const isNeutral = isNeutralColor(rgb, hsl);

    let outRgb;

    if (theme.mode === 'dark') {
      if (isNeutral) {
        const surfaceWeight = theme.strictSurface ? 0.78 : 0.45;
        if (hsl.l <= 0.24) {
          // Already dark: keep dark polarity and anchor cleanly to theme's dark surface ramp
          const stepScale = theme.maxBgL <= 0.10 ? 0.014 : 0.025;
          const targetL = clamp(
            Math.max(theme.minBgL, hsl.l * (theme.maxBgL <= 0.10 ? 0.45 : 0.85) + clampedDepth * stepScale),
            theme.minBgL,
            theme.maxBgL
          );
          const baseHue = parseColor(theme.baseBg);
          const baseHsl = baseHue ? rgbToHsl(baseHue.r, baseHue.g, baseHue.b) : { h: 220, s: 0.1 };
          const shifted = hslToRgb(baseHsl.h, baseHsl.s * 0.9, targetL);
          outRgb = mixColors(shifted, targetSurface, surfaceWeight);
        } else {
          // Light neutral background -> map onto dark surface ramp inversely
          const lightPosition = clamp((1 - hsl.l) / 0.76, 0, 1);
          const depthOffset = clampedDepth * (theme.maxBgL <= 0.10 ? 0.015 : 0.030);
          const targetL = clamp(
            theme.minBgL + lightPosition * (theme.maxBgL - theme.minBgL) + depthOffset,
            theme.minBgL,
            theme.maxBgL + (theme.maxBgL <= 0.10 ? 0.02 : 0.05)
          );
          const baseHue = parseColor(theme.baseBg);
          const baseHsl = baseHue ? rgbToHsl(baseHue.r, baseHue.g, baseHue.b) : { h: 220, s: 0.1 };
          const keepSubtleTint = !theme.strictSurface && chroma >= 0.065;
          const blendedHue = keepSubtleTint ? hsl.h : baseHsl.h;
          const blendedSat = keepSubtleTint ? Math.min(0.14, hsl.s * 0.35) : baseHsl.s * 0.9;
          const mapped = hslToRgb(blendedHue, blendedSat, targetL);
          outRgb = mixColors(mapped, targetSurface, surfaceWeight);
        }
      } else {
        // Chromatic / brand color (buttons, badges, bubbles, colored cards): preserve hue without harsh neon
        let targetH = hsl.h;
        let targetL = hsl.l;
        let targetS = hsl.s * (theme.saturationScale || 0.90);

        // Shift harsh yellow-greens (85..148 deg, e.g. #d9fdd3 / lime buttons) toward calm dark emerald-teal (#005c4b / #008069)
        const isYellowGreen = targetH >= 85 && targetH <= 148;

        if (hsl.l > 0.70) {
          // Light pastel tint (e.g. #d9fdd3 WhatsApp bubble or #e0f2fe pill) -> calm deep dark tone
          if (isYellowGreen) {
            targetH = targetH + (165 - targetH) * 0.78;
          }
          targetL = isInteractive
            ? clamp(0.22 + (1 - hsl.l) * 0.22, 0.20, 0.30)
            : clamp(0.16 + (1 - hsl.l) * 0.18, 0.15, 0.22);
          const pastelSatScale = clamp(0.45 + chroma * 0.25, 0.38, 0.62);
          targetS = clamp(hsl.s * pastelSatScale * (theme.saturationScale || 0.90), 0.22, 0.64);
        } else if (hsl.l > 0.50) {
          if (isYellowGreen) {
            targetH = targetH + (162 - targetH) * 0.55;
            targetS = clamp(targetS * 0.80, 0.24, 0.68);
            targetL = isInteractive ? clamp(hsl.l * 0.56, 0.26, 0.38) : clamp(0.18 + (1 - hsl.l) * 0.20, 0.17, 0.28);
          } else {
            targetL = isInteractive ? clamp(hsl.l * 0.64, 0.32, 0.46) : clamp(0.22 + (1 - hsl.l) * 0.24, 0.20, 0.34);
            targetS = clamp(targetS, 0.16, 0.78);
          }
        } else if (hsl.l < 0.16) {
          targetL = clamp(hsl.l + 0.06, 0.12, 0.26);
          targetS = clamp(targetS, 0.16, 0.82);
        } else {
          if (isYellowGreen) {
            targetH = targetH + (162 - targetH) * 0.50;
            targetS = clamp(targetS * 0.82, 0.24, 0.72);
            targetL = clamp(targetL, 0.18, 0.36);
          } else {
            targetS = clamp(targetS, 0.16, 0.84);
          }
        }
        outRgb = hslToRgb(targetH, targetS, targetL);
      }
    } else {
      // Light modes: 'crisp-light' or 'warm-sepia'
      if (isNeutral) {
        const surfaceWeight = theme.strictSurface ? 0.80 : 0.55;
        if (hsl.l >= 0.78) {
          // Already light: anchor cleanly onto theme's light surface ramp (ice-blue for Crisp, parchment for Sepia)
          const darkShift = clamp((1 - hsl.l) / 0.22, 0, 1);
          const targetL = clamp(
            theme.maxBgL - darkShift * (theme.maxBgL - theme.minBgL) - clampedDepth * 0.02,
            theme.minBgL - 0.04,
            theme.maxBgL
          );
          const baseHue = parseColor(theme.baseBg);
          const baseHsl = baseHue ? rgbToHsl(baseHue.r, baseHue.g, baseHue.b) : { h: 210, s: 0.3 };
          const mapped = hslToRgb(baseHsl.h, baseHsl.s, targetL);
          outRgb = mixColors(mapped, targetSurface, surfaceWeight);
        } else {
          // Dark neutral surface being converted to light mode -> map cleanly into light surface ramp
          const lightOffset = clamp(hsl.l / 0.78, 0, 1);
          const targetL = clamp(
            theme.maxBgL - lightOffset * (theme.maxBgL - theme.minBgL) - clampedDepth * 0.025,
            theme.minBgL,
            theme.maxBgL
          );
          const baseHue = parseColor(theme.baseBg);
          const baseHsl = baseHue ? rgbToHsl(baseHue.r, baseHue.g, baseHue.b) : { h: 210, s: 0.3 };
          const mapped = hslToRgb(baseHsl.h, baseHsl.s * 0.9, targetL);
          outRgb = mixColors(mapped, targetSurface, surfaceWeight);
        }
      } else {
        // Chromatic / brand color in Light Mode: preserve hue, lighten dark highlights/panels cleanly
        let targetL = hsl.l;
        if (hsl.l < 0.52 && !isInteractive) {
          // Dark/medium colored panel or highlight (<mark>) -> lighten to soft pastel highlight while keeping hue
          targetL = clamp(0.89 - hsl.l * 0.24, 0.75, 0.91);
        } else if (hsl.l > 0.88) {
          targetL = clamp(hsl.l * 0.96, 0.78, 0.92);
        }
        const targetS = clamp(hsl.s * (theme.saturationScale || 0.90), 0.14, 0.88);
        outRgb = hslToRgb(hsl.h, targetS, targetL);
      }
    }

    outRgb = applyWarmthAndContrast(outRgb, theme, adjustments);
    outRgb.a = alpha;
    return outRgb;
  }

  /**
   * Ensures foreground text ALWAYS meets WCAG minimum contrast against effectiveBgRgb.
   * Guarantees text and background NEVER collapse to the same color.
   */
  function ensureContrast(fgRgb, bgRgb, theme, minContrast = 4.5) {
    const bgOpaque = { r: bgRgb.r, g: bgRgb.g, b: bgRgb.b, a: 1 };
    const fgAlpha = fgRgb.a === undefined ? 1 : clamp(fgRgb.a, 0, 1);
    const effectiveInitial = blendOver({ ...fgRgb, a: fgAlpha }, bgOpaque);
    if (getContrastRatio(effectiveInitial, bgOpaque) >= minContrast && !isSameColor(effectiveInitial, bgOpaque, 18)) {
      return fgRgb;
    }

    const white = { r: 255, g: 255, b: 255, a: 1 };
    const black = { r: 0, g: 0, b: 0, a: 1 };
    const needLighter = getContrastRatio(white, bgOpaque) >= getContrastRatio(black, bgOpaque);
    const hsl = rgbToHsl(fgRgb.r, fgRgb.g, fgRgb.b);

    // Step 1: Binary search along the same hue/saturation toward readable lightness
    let low = needLighter ? hsl.l : 0.0;
    let high = needLighter ? 1.0 : hsl.l;
    let best = null;

    for (let i = 0; i < 18; i++) {
      const mid = (low + high) / 2;
      const candidate = hslToRgb(hsl.h, hsl.s, mid);
      const effectiveCandidate = blendOver({ ...candidate, a: fgAlpha }, bgOpaque);
      const ratio = getContrastRatio(effectiveCandidate, bgOpaque);

      if (ratio >= minContrast) {
        best = candidate;
        if (needLighter) high = mid;
        else low = mid;
      } else {
        if (needLighter) low = mid;
        else high = mid;
      }
    }

    if (best) {
      return { ...best, a: fgAlpha };
    }

    // Step 2: Blend toward theme baseText if it meets contrast, otherwise toward pure white/black pole
    const themeAnchor = parseColor(theme.baseText);
    const poleAnchor = needLighter ? white : black;
    const anchorTarget =
      themeAnchor && getContrastRatio(blendOver({ ...themeAnchor, a: fgAlpha }, bgOpaque), bgOpaque) >= minContrast
        ? themeAnchor
        : poleAnchor;

    for (let step = 1; step <= 12; step++) {
      const mixed = mixColors(fgRgb, anchorTarget, step / 12);
      const eff = blendOver({ ...mixed, a: fgAlpha }, bgOpaque);
      if (getContrastRatio(eff, bgOpaque) >= minContrast) {
        return { ...mixed, a: fgAlpha };
      }
    }

    return { ...anchorTarget, a: fgAlpha };
  }

  /**
   * Dark Reader-inspired foreground text transformation.
   */
  function modifyTextColor(rgb, effectiveBgRgb, theme, options = {}) {
    if (!rgb) return null;
    if (theme.mode === 'original') return { ...rgb };

    const { adjustments = {}, isLink = false, minContrast = 4.5 } = options;
    const bg = effectiveBgRgb || parseColor(theme.baseBg) || { r: 18, g: 20, b: 23, a: 1 };
    const bgLum = getRelativeLuminance(bg);
    const bgIsDark = bgLum < 0.179;
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const chroma = getChroma(rgb);
    const alpha = rgb.a === undefined ? 1 : clamp(rgb.a, 0, 1);
    const isNeutral = isNeutralColor(rgb, hsl);

    let outRgb;

    if (bgIsDark) {
      if (isNeutral) {
        if (hsl.l >= 0.65) {
          // Already light text on dark background: normalize into comfortable dark-mode text range
          const targetL = clamp(hsl.l, theme.minTextL || 0.72, theme.maxTextL || 0.93);
          const baseTextParsed = parseColor(theme.baseText);
          const baseTextHsl = baseTextParsed ? rgbToHsl(baseTextParsed.r, baseTextParsed.g, baseTextParsed.b) : { h: 220, s: 0.1 };
          outRgb = hslToRgb(
            chroma >= 0.065 ? hsl.h : baseTextHsl.h,
            chroma >= 0.065 ? Math.min(0.14, hsl.s * 0.45) : baseTextHsl.s,
            targetL
          );
        } else {
          // Dark text -> perceptually map to readable light text
          const darkness = clamp(1 - hsl.l / 0.65, 0, 1);
          const minL = theme.minTextL || 0.72;
          const maxL = theme.maxTextL || 0.93;
          const targetL = clamp(minL + darkness * (maxL - minL), minL, maxL);
          const baseTextParsed = parseColor(theme.baseText);
          const baseTextHsl = baseTextParsed ? rgbToHsl(baseTextParsed.r, baseTextParsed.g, baseTextParsed.b) : { h: 220, s: 0.1 };
          const mapped = hslToRgb(
            chroma >= 0.065 ? hsl.h : baseTextHsl.h,
            chroma >= 0.065 ? Math.min(0.14, hsl.s * 0.45) : baseTextHsl.s,
            targetL
          );
          outRgb = mapped;
        }
      } else {
        // Chromatic text (links, badges, headings, code tokens): preserve Hue!
        const targetL = isLink
          ? clamp(Math.max(hsl.l, 0.68), 0.64, 0.80)
          : clamp(hsl.l < 0.58 ? 0.58 + (0.58 - hsl.l) * 0.45 : hsl.l, 0.60, 0.84);
        const targetS = clamp(hsl.s * (theme.saturationScale || 0.94), 0.20, 0.90);
        outRgb = hslToRgb(hsl.h, targetS, targetL);
      }
    } else {
      // Background is light (Crisp Light, Warm Sepia, or a bright button in Dark Mode)
      if (isNeutral) {
        // Keep dark ink crisp neutral charcoal/navy on light backgrounds — never muddy brown!
        const baseTextParsed = parseColor(theme.baseText);
        const baseTextHsl = baseTextParsed && theme.mode === 'light'
          ? rgbToHsl(baseTextParsed.r, baseTextParsed.g, baseTextParsed.b)
          : { h: 220, s: 0.04 };
        const neutralInkSat = Math.min(0.06, baseTextHsl.s * 0.35);
        if (hsl.l <= 0.38) {
          const targetL = clamp(hsl.l, theme.mode === 'light' ? (theme.minTextL || 0.06) : 0.08, 0.32);
          outRgb = hslToRgb(baseTextHsl.h, neutralInkSat, targetL);
        } else {
          const lightness = clamp((hsl.l - 0.38) / 0.62, 0, 1);
          const minL = theme.mode === 'light' ? (theme.minTextL || 0.06) : 0.08;
          const maxL = theme.mode === 'light' ? (theme.maxTextL || 0.28) : 0.26;
          const targetL = clamp(maxL - lightness * (maxL - minL), minL, maxL);
          outRgb = hslToRgb(baseTextHsl.h, neutralInkSat, targetL);
        }
      } else {
        // Chromatic text on light background: preserve Hue and ensure deep readable lightness
        const targetL = clamp(hsl.l > 0.52 ? 0.48 - (hsl.l - 0.52) * 0.35 : hsl.l, 0.26, 0.48);
        const targetS = clamp(hsl.s * (theme.saturationScale || 0.95), 0.20, 0.92);
        outRgb = hslToRgb(hsl.h, targetS, targetL);
      }
    }

    // Never apply warm/amber shift to neutral dark ink on light backgrounds (prevents brown text)
    const textAdj = !bgIsDark && isNeutral ? { ...adjustments, skipWarmth: true } : adjustments;
    outRgb = applyWarmthAndContrast({ ...outRgb, a: alpha }, theme, textAdj);
    return ensureContrast(outRgb, bg, theme, minContrast);
  }

  function modifyBorderColor(rgb, effectiveBgRgb, theme, options = {}) {
    if (!rgb) return null;
    if (theme.mode === 'original') return { ...rgb };
    const alpha = rgb.a === undefined ? 1 : clamp(rgb.a, 0, 1);
    if (alpha <= 0.005) return { r: 0, g: 0, b: 0, a: 0 };

    const bg = effectiveBgRgb || parseColor(theme.baseBg) || { r: 18, g: 20, b: 23, a: 1 };
    const bgLum = getRelativeLuminance(bg);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const isNeutral = isNeutralColor(rgb, hsl);

    let outRgb;
    if (isNeutral) {
      const borderAnchor = parseColor(theme.borderColor) || (bgLum < 0.179 ? { r: 52, g: 58, b: 70, a: 1 } : { r: 203, g: 213, b: 225, a: 1 });
      outRgb = { ...borderAnchor, a: alpha };
    } else {
      const targetL = bgLum < 0.179 ? clamp(hsl.l, 0.36, 0.58) : clamp(hsl.l, 0.34, 0.55);
      outRgb = { ...hslToRgb(hsl.h, hsl.s * (theme.saturationScale || 0.9), targetL), a: alpha };
    }

    outRgb = applyWarmthAndContrast(outRgb, theme, options.adjustments);
    // Guarantee subtle visibility on the background if original border was opaque enough
    if (alpha >= 0.4) {
      return ensureContrast(outRgb, bg, theme, 1.35);
    }
    return outRgb;
  }

  /**
   * Transforms CSS gradient / box-shadow / multi-color property strings by finding
   * every color token and transforming its stops without breaking layout keywords.
   */
  function modifyCssColorTokens(cssValue, theme, options = {}) {
    if (!cssValue || typeof cssValue !== 'string' || theme.mode === 'original') return cssValue;
    const {
      role = 'background',
      effectiveBgRgb = null,
      layerDepth = 0,
      adjustments = {},
      fallbackParseColor = null
    } = options;

    // Match CSS Color 3/4 functions (including nested color-mix/calc) and #hex tokens
    const tokenRegex = /(?:rgba?|hsla?|oklch|oklab|lch|lab|color-mix|color)\([^()]*(?:\([^()]*(?:\([^()]*\)[^()]*)*\)[^()]*)*\)|#[0-9a-fA-F]{3,8}\b/g;

    return cssValue.replace(tokenRegex, (match) => {
      const parsed = parseColor(match) || (fallbackParseColor ? fallbackParseColor(match) : null);
      if (!parsed) return match;
      let transformed;
      if (role === 'text') {
        transformed = modifyTextColor(parsed, effectiveBgRgb, theme, { adjustments });
      } else if (role === 'border') {
        transformed = modifyBorderColor(parsed, effectiveBgRgb, theme, { adjustments });
      } else {
        transformed = modifyBackgroundColor(parsed, theme, { layerDepth, adjustments });
      }
      return transformed ? formatColor(transformed) : match;
    });
  }

  const api = {
    parseColor,
    formatColor,
    rgbToHsl,
    hslToRgb,
    getRelativeLuminance,
    getPerceivedBrightness,
    getContrastRatio,
    getChroma,
    isNeutralColor,
    blendOver,
    applyWarmthAndContrast,
    modifyBackgroundColor,
    modifyTextColor,
    modifyBorderColor,
    ensureContrast,
    modifyCssColorTokens,
    isSameColor
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.AuraColorTheory = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

/**
 * ColorWander Color Science — Color Space Conversions
 *
 * Zero-dependency conversions across sRGB, HEX, HSL, HSB (HSV),
 * CIE XYZ (D65), CIE L*a*b*, OKLab, OKLCH (with exact chroma binary-search
 * gamut mapping into sRGB), and CMYK.
 *
 * @module spaces
 */

/**
 * Clamp a number to [min, max].
 * @param {number} v
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/**
 * Normalize a hex color string to uppercase `#RRGGBB`.
 * Accepts `#RGB`, `RGB`, `#RRGGBB`, `RRGGBB`, or `#RRGGBBAA` (alpha stripped).
 * @param {string} hex
 * @returns {string}
 */
export function normalizeHex(hex) {
  if (typeof hex !== 'string') {
    throw new TypeError(`Expected hex color string, received ${typeof hex}`);
  }
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const [r, g, b] = clean;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{8}$/.test(clean)) {
    return `#${clean.slice(0, 6).toUpperCase()}`;
  }
  throw new RangeError(`Invalid hex color: "${hex}"`);
}

/**
 * Convert HEX to sRGB { r, g, b } in 0..255.
 * @param {string} hex
 * @returns {{ r: number, g: number, b: number }}
 */
export function hexToRgb(hex) {
  const norm = normalizeHex(hex);
  const n = parseInt(norm.slice(1), 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

/**
 * Convert sRGB { r, g, b } (0..255) to uppercase `#RRGGBB`.
 * @param {{ r: number, g: number, b: number } | number} rOrObj
 * @param {number} [g]
 * @param {number} [b]
 * @returns {string}
 */
export function rgbToHex(rOrObj, g, b) {
  let r;
  if (typeof rOrObj === 'object' && rOrObj !== null) {
    ({ r, g, b } = rOrObj);
  } else {
    r = rOrObj;
  }
  const toByte = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

/**
 * sRGB channel (0..1) to linear light (0..1).
 * @param {number} u
 * @returns {number}
 */
export function srgbToLinear(u) {
  return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
}

/**
 * Linear light (0..1) to sRGB channel (0..1).
 * @param {number} u
 * @returns {number}
 */
export function linearToSrgb(u) {
  const c = u < 0 ? 0 : u;
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

/**
 * Convert sRGB (0..255) to HSL ({ h: 0..360, s: 0..100, l: 0..100 }).
 * @param {{ r: number, g: number, b: number }} rgb
 * @returns {{ h: number, s: number, l: number }}
 */
export function rgbToHsl({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) {
      h = (gn - bn) / d + (gn < bn ? 6 : 0);
    } else if (max === gn) {
      h = (bn - rn) / d + 2;
    } else {
      h = (rn - gn) / d + 4;
    }
    h *= 60;
  }
  return {
    h: +(h % 360).toFixed(2),
    s: +(s * 100).toFixed(2),
    l: +(l * 100).toFixed(2),
  };
}

/**
 * Convert HSL ({ h: 0..360, s: 0..100, l: 0..100 }) to sRGB (0..255).
 * @param {{ h: number, s: number, l: number }} hsl
 * @returns {{ r: number, g: number, b: number }}
 */
export function hslToRgb({ h, s, l }) {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const hue2rgb = (t) => {
    let u = t;
    if (u < 0) u += 1;
    if (u > 1) u -= 1;
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 0.5) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  return {
    r: Math.round(hue2rgb(hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(hn) * 255),
    b: Math.round(hue2rgb(hn - 1 / 3) * 255),
  };
}

/**
 * Convert sRGB (0..255) to HSB/HSV ({ h: 0..1, s: 0..1, b: 0..1 }).
 * Matches ColorWander's iOS HSB helper conventions.
 * @param {{ r: number, g: number, b: number }} rgb
 * @returns {{ h: number, s: number, b: number }}
 */
export function rgbToHsb({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const maxC = Math.max(rn, gn, bn);
  const minC = Math.min(rn, gn, bn);
  const delta = maxC - minC;
  let h = 0;
  if (delta !== 0) {
    if (maxC === rn) {
      h = ((gn - bn) / delta) % 6;
    } else if (maxC === gn) {
      h = (bn - rn) / delta + 2;
    } else {
      h = (rn - gn) / delta + 4;
    }
    h /= 6;
    if (h < 0) h += 1;
  }
  const s = maxC === 0 ? 0 : delta / maxC;
  return { h, s, b: maxC };
}

/**
 * Convert HSB/HSV ({ h: 0..1, s: 0..1, b: 0..1 }) to sRGB (0..255).
 * @param {{ h: number, s: number, b: number }} hsb
 * @returns {{ r: number, g: number, b: number }}
 */
export function hsbToRgb({ h, s, b }) {
  const hn = ((h % 1) + 1) % 1;
  const sn = clamp(s, 0, 1);
  const bn = clamp(b, 0, 1);
  const i = Math.floor(hn * 6);
  const f = hn * 6 - i;
  const p = bn * (1 - sn);
  const q = bn * (1 - f * sn);
  const t = bn * (1 - (1 - f) * sn);
  let rn;
  let gn;
  let bl;
  switch (i % 6) {
    case 0: rn = bn; gn = t; bl = p; break;
    case 1: rn = q; gn = bn; bl = p; break;
    case 2: rn = p; gn = bn; bl = t; break;
    case 3: rn = p; gn = q; bl = bn; break;
    case 4: rn = t; gn = p; bl = bn; break;
    default: rn = bn; gn = p; bl = q; break;
  }
  return {
    r: Math.round(rn * 255),
    g: Math.round(gn * 255),
    b: Math.round(bl * 255),
  };
}

/**
 * Convert sRGB (0..255) to CIE L*a*b* (D65 reference white).
 * Matches ColorWander's `LabColor` used by CIEDE2000.
 * @param {{ r: number, g: number, b: number }} rgb
 * @returns {{ L: number, a: number, b: number }}
 */
export function rgbToLab({ r, g, b }) {
  const rL = srgbToLinear(r / 255);
  const gL = srgbToLinear(g / 255);
  const bL = srgbToLinear(b / 255);

  const X = (0.4124564 * rL + 0.3575761 * gL + 0.1804375 * bL) * 100;
  const Y = (0.2126729 * rL + 0.7151522 * gL + 0.0721750 * bL) * 100;
  const Z = (0.0193339 * rL + 0.1191920 * gL + 0.9503041 * bL) * 100;

  const xn = 95.047;
  const yn = 100.0;
  const zn = 108.883;
  const delta = 6 / 29;
  const delta3 = delta * delta * delta;
  const f = (t) => (t > delta3 ? Math.cbrt(t) : t / (3 * delta * delta) + 4 / 29);

  const fx = f(X / xn);
  const fy = f(Y / yn);
  const fz = f(Z / zn);

  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

/**
 * Convert HEX directly to CIE L*a*b* (D65).
 * @param {string} hex
 * @returns {{ L: number, a: number, b: number }}
 */
export function hexToLab(hex) {
  return rgbToLab(hexToRgb(hex));
}

/**
 * Convert CIE L*a*b* (D65) to sRGB (0..255).
 * @param {{ L: number, a: number, b: number }} lab
 * @returns {{ r: number, g: number, b: number }}
 */
export function labToRgb({ L, a, b }) {
  const fy = (L + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - b / 200;
  const delta = 6 / 29;
  const inv = (t) => (t > delta ? t * t * t : 3 * delta * delta * (t - 4 / 29));

  const X = (95.047 * inv(fx)) / 100;
  const Y = (100.0 * inv(fy)) / 100;
  const Z = (108.883 * inv(fz)) / 100;

  const rL = 3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z;
  const gL = -0.9692660 * X + 1.8760108 * Y + 0.0415560 * Z;
  const bL = 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z;

  return {
    r: clamp(Math.round(linearToSrgb(rL) * 255), 0, 255),
    g: clamp(Math.round(linearToSrgb(gL) * 255), 0, 255),
    b: clamp(Math.round(linearToSrgb(bL) * 255), 0, 255),
  };
}

/**
 * Convert sRGB (0..255) to OKLab (Ottosson 2020, CSS Color 4).
 * @param {{ r: number, g: number, b: number }} rgb
 * @returns {{ L: number, a: number, b: number }}
 */
export function rgbToOklab({ r, g, b }) {
  const R = srgbToLinear(r / 255);
  const G = srgbToLinear(g / 255);
  const B = srgbToLinear(b / 255);

  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);

  return {
    L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  };
}

/**
 * Convert HEX directly to OKLab.
 * @param {string} hex
 * @returns {{ L: number, a: number, b: number }}
 */
export function hexToOklab(hex) {
  return rgbToOklab(hexToRgb(hex));
}

function oklabToLinearRgb(L, a, b) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ];
  return rgb.every(Number.isFinite) ? rgb : null;
}

/**
 * Convert OKLab to sRGB (0..255) with chroma binary-search gamut mapping.
 * Holds lightness L and hue fixed while scaling chroma inward to the sRGB
 * boundary — preventing the hue drift and lightness shift of naive clamping.
 * @param {{ L: number, a: number, b: number }} ok
 * @returns {{ r: number, g: number, b: number } | null}
 */
export function oklabToRgb({ L, a, b }) {
  const inGamut = (rgb) => rgb.every((u) => u >= -0.0005 && u <= 1.0005);
  let rgb = oklabToLinearRgb(L, a, b);
  if (!rgb) return null;
  if (!inGamut(rgb)) {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 16; i += 1) {
      const mid = (lo + hi) / 2;
      const probe = oklabToLinearRgb(L, a * mid, b * mid);
      if (probe && inGamut(probe)) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    rgb = oklabToLinearRgb(L, a * lo, b * lo) || rgb;
  }
  return {
    r: clamp(Math.round(linearToSrgb(rgb[0]) * 255), 0, 255),
    g: clamp(Math.round(linearToSrgb(rgb[1]) * 255), 0, 255),
    b: clamp(Math.round(linearToSrgb(rgb[2]) * 255), 0, 255),
  };
}

/**
 * Convert OKLab directly to uppercase `#RRGGBB` with gamut mapping.
 * @param {{ L: number, a: number, b: number }} ok
 * @returns {string | null}
 */
export function oklabToHex(ok) {
  const rgb = oklabToRgb(ok);
  return rgb ? rgbToHex(rgb) : null;
}

/**
 * Convert sRGB (0..255) to OKLCH ({ L: 0..1, C: 0..~0.4, h: 0..360 }).
 * @param {{ r: number, g: number, b: number }} rgb
 * @returns {{ L: number, C: number, h: number }}
 */
export function rgbToOklch(rgb) {
  const { L, a, b } = rgbToOklab(rgb);
  const C = Math.hypot(a, b);
  let h = C < 1e-6 ? 0 : (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { L, C, h };
}

/**
 * Convert OKLCH ({ L: 0..1, C, h: 0..360 }) to sRGB (0..255) with gamut mapping.
 * @param {{ L: number, C: number, h: number }} oklch
 * @returns {{ r: number, g: number, b: number } | null}
 */
export function oklchToRgb({ L, C, h }) {
  const rad = (h * Math.PI) / 180;
  return oklabToRgb({ L, a: C * Math.cos(rad), b: C * Math.sin(rad) });
}

/**
 * Convert OKLCH directly to HEX with gamut mapping.
 * @param {{ L: number, C: number, h: number }} oklch
 * @returns {string | null}
 */
export function oklchToHex(oklch) {
  const rgb = oklchToRgb(oklch);
  return rgb ? rgbToHex(rgb) : null;
}

/**
 * Convert sRGB (0..255) to CMYK ({ c, m, y, k } in 0..100).
 * @param {{ r: number, g: number, b: number }} rgb
 * @returns {{ c: number, m: number, y: number, k: number }}
 */
export function rgbToCmyk({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1 - 1e-9) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }
  const c = ((1 - rn - k) / (1 - k)) * 100;
  const m = ((1 - gn - k) / (1 - k)) * 100;
  const y = ((1 - bn - k) / (1 - k)) * 100;
  return {
    c: Math.round(c),
    m: Math.round(m),
    y: Math.round(y),
    k: Math.round(k * 100),
  };
}

/**
 * Convert a HEX color into all supported color spaces at once.
 * @param {string} hex
 */
export function convertColor(hex) {
  const norm = normalizeHex(hex);
  const rgb = hexToRgb(norm);
  const hsl = rgbToHsl(rgb);
  const hsb = rgbToHsb(rgb);
  const lab = rgbToLab(rgb);
  const oklab = rgbToOklab(rgb);
  const oklch = rgbToOklch(rgb);
  const cmyk = rgbToCmyk(rgb);
  return {
    hex: norm,
    rgb,
    hsl,
    hsb: {
      h: +(hsb.h * 360).toFixed(2),
      s: +(hsb.s * 100).toFixed(2),
      b: +(hsb.b * 100).toFixed(2),
    },
    lab: {
      L: +lab.L.toFixed(2),
      a: +lab.a.toFixed(2),
      b: +lab.b.toFixed(2),
    },
    oklab: {
      L: +oklab.L.toFixed(4),
      a: +oklab.a.toFixed(4),
      b: +oklab.b.toFixed(4),
    },
    oklch: {
      L: +oklch.L.toFixed(4),
      C: +oklch.C.toFixed(4),
      h: +oklch.h.toFixed(2),
    },
    cmyk,
    css: {
      hex: norm,
      rgb: `rgb(${rgb.r} ${rgb.g} ${rgb.b})`,
      hsl: `hsl(${hsl.h} ${hsl.s}% ${hsl.l}%)`,
      oklch: `oklch(${(oklch.L * 100).toFixed(2)}% ${oklch.C.toFixed(4)} ${oklch.h.toFixed(2)})`,
    },
  };
}

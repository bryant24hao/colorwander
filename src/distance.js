/**
 * ColorWander Color Science — Perceptual Distance & WCAG Contrast
 *
 * Implements Sharma et al. (2005) CIEDE2000, CIE76, OKLab ΔE,
 * WCAG 2.1 relative luminance & contrast ratio, and ColorWander's
 * white-first accessible swatch ink selector (handling the bright-yellow
 * anti-pattern and cool-tint threshold).
 *
 * @module distance
 */

import {
  hexToLab,
  hexToOklab,
  hexToRgb,
  hsbToRgb,
  rgbToHex,
  rgbToHsb,
  srgbToLinear,
} from './spaces.js';

function atan2Deg(y, x) {
  let deg = (Math.atan2(y, x) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return deg;
}

/**
 * CIEDE2000 perceptual color difference between two CIE L*a*b* colors.
 * Reference: Sharma, G., Wu, W., and Dalal, E. N. (2005).
 * "The CIEDE2000 color-difference formula: Implementation notes,
 * supplementary test data, and mathematical observations."
 * Color Research & Application, 30(1), 21-30.
 *
 * @param {{ L: number, a: number, b: number }} p1
 * @param {{ L: number, a: number, b: number }} p2
 * @returns {number}
 */
export function ciede2000(p1, p2) {
  const kL = 1.0;
  const kC = 1.0;
  const kH = 1.0;
  const { L: L1, a: a1, b: b1 } = p1;
  const { L: L2, a: a2, b: b2 } = p2;

  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cbar = (C1 + C2) / 2.0;
  const Cbar7 = Math.pow(Cbar, 7);
  const G = 0.5 * (1.0 - Math.sqrt(Cbar7 / (Cbar7 + Math.pow(25.0, 7))));

  const a1p = (1.0 + G) * a1;
  const a2p = (1.0 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);

  const h1p = b1 === 0 && a1p === 0 ? 0 : atan2Deg(b1, a1p);
  const h2p = b2 === 0 && a2p === 0 ? 0 : atan2Deg(b2, a2p);

  const dLp = L2 - L1;
  const dCp = C2p - C1p;

  let dhp;
  const dhpRaw = h2p - h1p;
  if (C1p * C2p === 0) {
    dhp = 0;
  } else if (Math.abs(dhpRaw) <= 180) {
    dhp = dhpRaw;
  } else if (dhpRaw > 180) {
    dhp = dhpRaw - 360;
  } else {
    dhp = dhpRaw + 360;
  }
  const dHp = 2.0 * Math.sqrt(C1p * C2p) * Math.sin((dhp * Math.PI) / 360.0);

  const Lpbar = (L1 + L2) / 2.0;
  const Cpbar = (C1p + C2p) / 2.0;
  let hpbar;
  if (C1p * C2p === 0) {
    hpbar = h1p + h2p;
  } else if (Math.abs(h1p - h2p) <= 180) {
    hpbar = (h1p + h2p) / 2.0;
  } else if (h1p + h2p < 360) {
    hpbar = (h1p + h2p + 360) / 2.0;
  } else {
    hpbar = (h1p + h2p - 360) / 2.0;
  }

  const rad = Math.PI / 180.0;
  const T =
    1.0 -
    0.17 * Math.cos((hpbar - 30) * rad) +
    0.24 * Math.cos(2 * hpbar * rad) +
    0.32 * Math.cos((3 * hpbar + 6) * rad) -
    0.20 * Math.cos((4 * hpbar - 63) * rad);

  const dTheta = 30.0 * Math.exp(-Math.pow((hpbar - 275) / 25.0, 2));
  const Cpbar7 = Math.pow(Cpbar, 7);
  const Rc = 2.0 * Math.sqrt(Cpbar7 / (Cpbar7 + Math.pow(25.0, 7)));
  const LpDiff2 = Math.pow(Lpbar - 50, 2);
  const Sl = 1.0 + (0.015 * LpDiff2) / Math.sqrt(20.0 + LpDiff2);
  const Sc = 1.0 + 0.045 * Cpbar;
  const Sh = 1.0 + 0.015 * Cpbar * T;
  const Rt = -Math.sin(2 * dTheta * rad) * Rc;

  const termL = dLp / (kL * Sl);
  const termC = dCp / (kC * Sc);
  const termH = dHp / (kH * Sh);
  return Math.sqrt(
    termL * termL + termC * termC + termH * termH + Rt * termC * termH
  );
}

/**
 * Convenience CIEDE2000 directly on two HEX strings.
 * @param {string} hex1
 * @param {string} hex2
 * @returns {number}
 */
export function deltaE2000(hex1, hex2) {
  return ciede2000(hexToLab(hex1), hexToLab(hex2));
}

/**
 * CIE76 Euclidean ΔE in CIELAB.
 * @param {{ L: number, a: number, b: number }} p1
 * @param {{ L: number, a: number, b: number }} p2
 * @returns {number}
 */
export function deltaE76(p1, p2) {
  return Math.hypot(p1.L - p2.L, p1.a - p2.a, p1.b - p2.b);
}

/**
 * Euclidean ΔE in OKLab. 1 JND ≈ 0.023.
 * @param {{ L: number, a: number, b: number } | string} a
 * @param {{ L: number, a: number, b: number } | string} b
 * @returns {number}
 */
export function deltaEOK(a, b) {
  const oa = typeof a === 'string' ? hexToOklab(a) : a;
  const ob = typeof b === 'string' ? hexToOklab(b) : b;
  return Math.hypot(oa.L - ob.L, oa.a - ob.a, oa.b - ob.b);
}

/**
 * Circular hue distance in OKLab, in [0, 0.5].
 * @param {{ a: number, b: number }} a
 * @param {{ a: number, b: number }} b
 * @returns {number}
 */
export function okHueDistance(a, b) {
  const hue = (o) => {
    let h = Math.atan2(o.b, o.a) / (2 * Math.PI);
    if (h < 0) h += 1;
    return h;
  };
  const d = Math.abs(hue(a) - hue(b));
  return Math.min(d, 1 - d);
}

/**
 * WCAG 2.x relative luminance in [0, 1].
 * @param {string | { r: number, g: number, b: number }} color
 * @returns {number}
 */
export function relativeLuminance(color) {
  const { r, g, b } = typeof color === 'string' ? hexToRgb(color) : color;
  return (
    0.2126 * srgbToLinear(r / 255) +
    0.7152 * srgbToLinear(g / 255) +
    0.0722 * srgbToLinear(b / 255)
  );
}

/**
 * WCAG 2.x contrast ratio in [1, 21].
 * @param {string | { r: number, g: number, b: number }} a
 * @param {string | { r: number, g: number, b: number }} b
 * @returns {number}
 */
export function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Evaluate WCAG 2.1 conformance for a foreground/background pair.
 * @param {string} fgHex
 * @param {string} bgHex
 */
export function wcagAudit(fgHex, bgHex) {
  const ratio = contrastRatio(fgHex, bgHex);
  const rounded = +ratio.toFixed(2);
  let level = 'Fail';
  if (ratio >= 7) level = 'AAA';
  else if (ratio >= 4.5) level = 'AA';
  else if (ratio >= 3) level = 'AA-Large';
  return {
    ratio: rounded,
    level,
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3.0,
    aaaNormal: ratio >= 7.0,
    aaaLarge: ratio >= 4.5,
  };
}

const DEFAULT_TEXT_PALETTE = ['#FFFFFF', '#FAF7F0', '#1A1A1A', '#0F1B2D'];

function primaryHue(hexList) {
  let sumX = 0;
  let sumY = 0;
  let count = 0;
  for (const hex of hexList) {
    const { h, s } = rgbToHsb(hexToRgb(hex));
    if (s <= 0.1) continue;
    const theta = h * 2 * Math.PI;
    sumX += Math.cos(theta);
    sumY += Math.sin(theta);
    count += 1;
  }
  if (count === 0) return 0;
  const h = Math.atan2(sumY, sumX) / (2 * Math.PI);
  return h < 0 ? h + 1 : h;
}

function shouldPreferLightText(bgHexList) {
  const avgLum =
    bgHexList.reduce((acc, h) => acc + relativeLuminance(h), 0) /
    bgHexList.length;
  let maxSat = 0;
  for (const h of bgHexList) {
    const { s } = rgbToHsb(hexToRgb(h));
    if (s > maxSat) maxSat = s;
  }
  const hue = primaryHue(bgHexList);

  // Saturated yellow / amber (40°-90°, lum > 0.4): always prefer dark text.
  if (maxSat > 0.3 && hue >= 0.111 && hue <= 0.25 && avgLum > 0.4) {
    return false;
  }

  const whiteWorst = Math.min(...bgHexList.map((bg) => contrastRatio('#FFFFFF', bg)));
  // Cool tinted backgrounds (teal/blue/purple 162°-306°) tolerate white slightly better.
  const isCoolTinted = maxSat > 0.1 && hue >= 0.45 && hue <= 0.85;
  const floor = isCoolTinted ? 1.25 : 1.5;
  return whiteWorst >= floor;
}

function bestInkInFamily(backgroundHex, light, target) {
  const extreme = light ? '#FFFFFF' : '#000000';
  const family = DEFAULT_TEXT_PALETTE.filter((c) =>
    light ? relativeLuminance(c) > 0.5 : relativeLuminance(c) < 0.5
  );
  const neutral = family.filter((c) => rgbToHsb(hexToRgb(c)).s <= 0.03);
  const pool = neutral.length ? neutral : family;
  let best = pool[0] || extreme;
  let bestContrast = contrastRatio(best, backgroundHex);
  for (const c of pool.slice(1)) {
    const cr = contrastRatio(c, backgroundHex);
    if (cr > bestContrast) {
      best = c;
      bestContrast = cr;
    }
  }
  if (bestContrast >= target) return best;

  const hsb = rgbToHsb(hexToRgb(best));
  let b = hsb.b;
  for (let i = 0; i < 26; i += 1) {
    b += light ? 0.04 : -0.04;
    if (b < 0 || b > 1) break;
    const cand = rgbToHex(hsbToRgb({ h: hsb.h, s: hsb.s, b }));
    const cr = contrastRatio(cand, backgroundHex);
    if (cr > bestContrast) {
      best = cand;
      bestContrast = cr;
    }
    if (cr >= target) return cand;
  }
  return contrastRatio(extreme, backgroundHex) > bestContrast ? extreme : best;
}

/**
 * Pick an accessible label/ink color over a swatch background guaranteeing
 * contrast >= target (defaults to WCAG AA 4.5:1), using ColorWander's
 * white-first preference + yellow anti-pattern guard.
 *
 * @param {string} backgroundHex
 * @param {number} [target=4.5]
 * @returns {string}
 */
export function swatchInk(backgroundHex, target = 4.5) {
  const preferLight = shouldPreferLightText([backgroundHex]);
  const preferred = bestInkInFamily(backgroundHex, preferLight, target);
  if (contrastRatio(preferred, backgroundHex) >= target) return preferred;
  const opposite = bestInkInFamily(backgroundHex, !preferLight, target);
  if (contrastRatio(opposite, backgroundHex) >= target) return opposite;
  return contrastRatio(opposite, backgroundHex) > contrastRatio(preferred, backgroundHex)
    ? opposite
    : preferred;
}

/**
 * Pick the most harmonious display caption color over one or more background
 * color samples (white-first aesthetic, dark on bright yellow/light fills).
 *
 * @param {string | string[]} background
 * @param {string[]} [palette]
 * @returns {string}
 */
export function recommendedTextColor(background, palette = DEFAULT_TEXT_PALETTE) {
  const bgs = Array.isArray(background) ? background : [background];
  if (!palette.length) return '#FAFAFA';
  if (!bgs.length) return palette[0];

  const scored = palette.map((hex) => ({
    hex,
    contrast: Math.min(...bgs.map((bg) => contrastRatio(hex, bg))),
    lum: relativeLuminance(hex),
  }));

  const preferLight = shouldPreferLightText(bgs);
  const family = scored.filter((c) => (preferLight ? c.lum > 0.5 : c.lum < 0.5));
  const candidates = family.length ? family : scored;
  const neutral = candidates.filter((c) => rgbToHsb(hexToRgb(c.hex)).s <= 0.03);
  const pool = neutral.length ? neutral : candidates;
  pool.sort((a, b) => b.contrast - a.contrast);
  return pool[0].hex;
}

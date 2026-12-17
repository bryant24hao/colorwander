/**
 * ColorWander Color Harmonies, OKLCH Tonal Scales & Exporters
 *
 * Generates classical color harmonies, Tailwind-style 50-950 perceptual OKLCH
 * tonal scales, and drop-in exports in JSON, CSS Variables, Tailwind, SCSS,
 * and SVG swatch cards.
 *
 * @module harmony
 */

import { swatchInk } from './distance.js';
import {
  hexToRgb,
  hslToRgb,
  normalizeHex,
  oklchToHex,
  rgbToHex,
  rgbToHsl,
  rgbToOklch,
} from './spaces.js';

function shiftHue(hex, deg) {
  const { h, s, l } = rgbToHsl(hexToRgb(hex));
  return rgbToHex(hslToRgb({ h: (h + deg + 360) % 360, s, l }));
}

function shiftLightness(hex, deltaL) {
  const { h, s, l } = rgbToHsl(hexToRgb(hex));
  const nextL = Math.min(96, Math.max(8, l + deltaL));
  return rgbToHex(hslToRgb({ h, s, l: nextL }));
}

/**
 * Generate 6 classical color harmony schemes from a base HEX color.
 * @param {string} hex
 */
export function getHarmonies(hex) {
  const base = normalizeHex(hex);
  return {
    base,
    complementary: [base, shiftHue(base, 180)],
    analogous: [shiftHue(base, -30), base, shiftHue(base, 30)],
    triadic: [base, shiftHue(base, 120), shiftHue(base, 240)],
    splitComplementary: [base, shiftHue(base, 150), shiftHue(base, 210)],
    tetradic: [base, shiftHue(base, 90), shiftHue(base, 180), shiftHue(base, 270)],
    monochrome: [
      shiftLightness(base, -30),
      shiftLightness(base, -15),
      base,
      shiftLightness(base, 15),
      shiftLightness(base, 28),
    ],
  };
}

const TONAL_STOPS = [
  ['50', 0.97, 0.16],
  ['100', 0.93, 0.30],
  ['200', 0.86, 0.50],
  ['300', 0.77, 0.72],
  ['400', 0.67, 0.90],
  ['500', 0.57, 1.00],
  ['600', 0.48, 0.96],
  ['700', 0.40, 0.86],
  ['800', 0.32, 0.72],
  ['900', 0.25, 0.58],
  ['950', 0.18, 0.44],
];

/**
 * Generate a perceptual Tailwind-style 50–950 tonal ramp in OKLCH space,
 * keeping hue invariant and gamut-mapping cleanly into sRGB.
 * @param {string} hex
 * @returns {Record<string, string>}
 */
export function generateTonalScale(hex) {
  const norm = normalizeHex(hex);
  const { C, h } = rgbToOklch(hexToRgb(norm));
  const scale = {};
  for (const [stop, targetL, chromaFactor] of TONAL_STOPS) {
    scale[stop] = oklchToHex({ L: targetL, C: C * chromaFactor, h }) || norm;
  }
  return scale;
}

function escapeXml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Export a palette to `'json' | 'css' | 'tailwind' | 'scss' | 'svg'`.
 *
 * @param {string[]} colors
 * @param {object} [options]
 * @param {'json'|'css'|'tailwind'|'scss'|'svg'} [options.format='css']
 * @param {string} [options.prefix='palette']
 * @param {string[]} [options.names]
 * @param {string} [options.title='ColorWander Palette']
 * @returns {string}
 */
export function exportPalette(
  colors,
  { format = 'css', prefix = 'palette', names = [], title = 'ColorWander Palette' } = {}
) {
  const list = colors.map(normalizeHex);
  const fmt = String(format).toLowerCase();

  if (fmt === 'json') {
    const payload = list.map((hex, i) => ({
      index: i + 1,
      hex,
      ...(names[i] ? { name: names[i] } : {}),
    }));
    return JSON.stringify(payload, null, 2) + '\n';
  }

  if (fmt === 'css') {
    const lines = [':root {'];
    list.forEach((hex, i) => {
      const comment = names[i] ? ` /* ${names[i]} */` : '';
      lines.push(`  --${prefix}-${i + 1}: ${hex};${comment}`);
    });
    lines.push('}', '');
    return lines.join('\n');
  }

  if (fmt === 'scss') {
    const lines = list.map((hex, i) => {
      const comment = names[i] ? ` // ${names[i]}` : '';
      return `$${prefix}-${i + 1}: ${hex};${comment}`;
    });
    return lines.join('\n') + '\n';
  }

  if (fmt === 'tailwind') {
    const obj = {};
    list.forEach((hex, i) => {
      obj[String(i + 1)] = hex;
    });
    return (
      JSON.stringify(
        {
          theme: {
            extend: {
              colors: {
                [prefix]: obj,
              },
            },
          },
        },
        null,
        2
      ) + '\n'
    );
  }

  if (fmt === 'svg') {
    const W = 960;
    const H = 320;
    const pad = 28;
    const headerH = 56;
    const gap = 12;
    const n = Math.max(1, list.length);
    const swW = (W - pad * 2 - gap * (n - 1)) / n;
    const swH = H - headerH - pad * 2;
    const cells = list
      .map((hex, i) => {
        const x = pad + i * (swW + gap);
        const ink = swatchInk(hex);
        const label = names[i] || '';
        return [
          `  <rect x="${x.toFixed(1)}" y="${headerH}" width="${swW.toFixed(1)}" height="${swH}" rx="12" fill="${hex}" />`,
          label
            ? `  <text x="${(x + 14).toFixed(1)}" y="${headerH + swH - 36}" fill="${ink}" font-family="-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif" font-size="16" font-weight="600">${escapeXml(label)}</text>`
            : '',
          `  <text x="${(x + 14).toFixed(1)}" y="${headerH + swH - 14}" fill="${ink}" fill-opacity="0.82" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12">${hex}</text>`,
        ]
          .filter(Boolean)
          .join('\n');
      })
      .join('\n');

    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
      `  <rect width="${W}" height="${H}" rx="18" fill="#F0EEE9" />`,
      `  <text x="${pad}" y="38" fill="#1A1A1A" font-family="-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif" font-size="18" font-weight="600">${escapeXml(title)}</text>`,
      `  <text x="${W - pad}" y="38" text-anchor="end" fill="#5C6E8A" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12">colorwander.app</text>`,
      cells,
      '</svg>',
      '',
    ].join('\n');
  }

  throw new RangeError(`Unsupported export format: "${format}"`);
}

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  DATASET_COUNTS,
  ciede2000,
  classifyLabHueFamily,
  contrastRatio,
  convertColor,
  deltaE2000,
  deltaEOK,
  exportPalette,
  extractPaletteFromPixels,
  generateTonalScale,
  getColorDataset,
  getHarmonies,
  hexToLab,
  hexToOklab,
  hexToRgb,
  hslToRgb,
  labToRgb,
  nameColor,
  namePalette,
  nearestColors,
  normalizeHex,
  oklabToHex,
  oklchToHex,
  recommendedTextColor,
  rgbToHex,
  rgbToHsl,
  rgbToLab,
  rgbToOklch,
  searchColors,
  swatchInk,
  wcagAudit,
} from '../src/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

describe('spaces — conversions & gamut mapping', () => {
  it('normalizes 3/6/8-digit hex strings', () => {
    assert.equal(normalizeHex('#f0e'), '#FF00EE');
    assert.equal(normalizeHex('5c6e8a'), '#5C6E8A');
    assert.equal(normalizeHex('#f4b89dff'), '#F4B89D');
    assert.throws(() => normalizeHex('not-a-hex'), RangeError);
  });

  it('round-trips RGB ↔ HSL, Lab, OKLab, and OKLCH cleanly', () => {
    for (const hex of ['#F0EEE9', '#1A1A1A', '#F4B89D', '#5C6E8A', '#DC9FB4', '#377BF6']) {
      const rgb = hexToRgb(hex);
      assert.equal(rgbToHex(hslToRgb(rgbToHsl(rgb))), hex);
      const fromLab = rgbToHex(labToRgb(rgbToLab(rgb)));
      assert.ok(deltaE2000(hex, fromLab) < 0.8, `Lab round-trip drift too large for ${hex} -> ${fromLab}`);
      assert.equal(oklabToHex(hexToOklab(hex)), hex);
      assert.equal(oklchToHex(rgbToOklch(rgb)), hex);
    }
  });

  it('gamut-maps out-of-gamut OKLCH back to valid sRGB hex without NaN', () => {
    const mapped = oklchToHex({ L: 0.72, C: 0.45, h: 145 });
    assert.match(mapped, /^#[0-9A-F]{6}$/);
  });

  it('convertColor returns all expected color spaces and CSS strings', () => {
    const c = convertColor('#5C6E8A');
    assert.equal(c.hex, '#5C6E8A');
    assert.deepEqual(c.rgb, { r: 92, g: 110, b: 138 });
    assert.ok(c.css.oklch.startsWith('oklch('));
    assert.ok(c.cmyk.k >= 0 && c.cmyk.k <= 100);
  });
});

describe('distance — Sharma (2005) CIEDE2000 reference pairs & WCAG', () => {
  it('matches published Sharma, Wu & Dalal (2005) CIEDE2000 test vectors', () => {
    // Pair 1: (50.0, 2.6772, -79.7751) vs (50.0, 0.0, -82.7485) => 2.0425
    const p1 = ciede2000({ L: 50.0, a: 2.6772, b: -79.7751 }, { L: 50.0, a: 0.0, b: -82.7485 });
    assert.ok(Math.abs(p1 - 2.0425) < 0.0002, `Pair 1 got ${p1}`);

    // Pair 2: (50.0, 3.1571, -77.2803) vs (50.0, 0.0, -82.7485) => 2.8615
    const p2 = ciede2000({ L: 50.0, a: 3.1571, b: -77.2803 }, { L: 50.0, a: 0.0, b: -82.7485 });
    assert.ok(Math.abs(p2 - 2.8615) < 0.0002, `Pair 2 got ${p2}`);

    // Pair 17: (50.0, 2.5, 0.0) vs (73.0, 25.0, -18.0) => 27.1492
    const p17 = ciede2000({ L: 50.0, a: 2.5, b: 0.0 }, { L: 73.0, a: 25.0, b: -18.0 });
    assert.ok(Math.abs(p17 - 27.1492) < 0.0002, `Pair 17 got ${p17}`);

    // Identical colors must have ΔE = 0
    assert.equal(deltaE2000('#5C6E8A', '#5C6E8A'), 0);
  });

  it('enforces WCAG AA >= 4.5 for swatchInk and avoids white-on-yellow anti-pattern', () => {
    const yellowInk = swatchInk('#EAB308');
    assert.ok(contrastRatio(yellowInk, '#EAB308') >= 4.5);
    assert.equal(recommendedTextColor('#EAB308'), '#1A1A1A');

    for (const bg of ['#F0EEE9', '#1A1A1A', '#F4B89D', '#5C6E8A', '#747A85', '#7C7E55', '#FFFFFF', '#000000']) {
      const ink = swatchInk(bg, 4.5);
      assert.ok(contrastRatio(ink, bg) >= 4.5, `Ink ${ink} over ${bg} contrast < 4.5`);
    }

    const audit = wcagAudit('#1A1A1A', '#F0EEE9');
    assert.equal(audit.level, 'AAA');
    assert.ok(audit.ratio > 14);
  });
});

describe('naming — CIEDE2000 perceptual naming, neutral gate & deduplication', () => {
  it('prevents muted warm-gray taupe from matching vivid 竹青 (neutral-tone gate)', () => {
    const res = nameColor('#826F6A', { locale: 'zh-Hans', preset: 'curated' });
    assert.notEqual(res.name, '竹青');
    assert.equal(res.name, '灰褐');
  });

  it('classifies royal blue as blue, never purple (Lab hue calibration)', () => {
    const royalLab = hexToLab('#254EDB');
    assert.equal(classifyLabHueFamily(royalLab.a, royalLab.b), 'blue');
  });

  it('deduplicates entire palette so near-duplicate chips get distinct names', () => {
    const results = namePalette(
      ['#0D0806', '#826F6A', '#A08172', '#A8897A', '#F09C57', '#D36D42'],
      { locale: 'zh-Hans', preset: 'curated' }
    );
    const names = results.map((r) => r.name);
    assert.equal(new Set(names).size, names.length, `Duplicate names found: ${names.join(', ')}`);
  });

  it('supports Simplified Chinese, Traditional Chinese, Japanese, and English', () => {
    const hans = nameColor('#FF8181', { locale: 'zh-Hans', preset: 'curated' });
    const hant = nameColor('#FF8181', { locale: 'zh-Hant', preset: 'curated' });
    assert.equal(hans.name, '凤仙红');
    assert.equal(hant.name, '鳳仙紅');

    const ja = nameColor('#DC9FB4', { locale: 'ja', preset: 'extended' });
    assert.equal(ja.name, '撫子');
    assert.equal(ja.deltaE, 0);

    const en = nameColor('#F0F8FF', { locale: 'en' });
    assert.equal(en.name, 'Alice Blue');
  });

  it('finds nearest colors and searches by name, pinyin, romaji, and hex', () => {
    const near = nearestColors('#5C6E8A', { locale: 'zh-Hans', preset: 'extended', limit: 5 });
    assert.equal(near.length, 5);
    assert.ok(near[0].deltaE <= near[1].deltaE);

    const hits = searchColors('nadeshiko', { locale: 'ja', preset: 'extended' });
    assert.ok(hits.some((h) => h.name === '撫子'));

    const zhHits = searchColors('天青', { locale: 'zh-Hans', preset: 'extended' });
    assert.ok(zhHits.length >= 1);
  });
});

describe('extract — OKLab 3-layer & k-means pixel extraction', () => {
  it('extracts dominant + accent colors from a synthetic multi-color RGBA image', () => {
    // 20x20 image: 60% deep slate, 25% warm sand, 15% bright coral accent
    const w = 20;
    const h = 20;
    const rgba = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i += 1) {
      let r = 40; let g = 65; let b = 105;
      if (i >= 240 && i < 340) { r = 215; g = 185; b = 145; }
      else if (i >= 340) { r = 235; g = 88; b = 62; }
      rgba[i * 4] = r;
      rgba[i * 4 + 1] = g;
      rgba[i * 4 + 2] = b;
      rgba[i * 4 + 3] = 255;
    }

    const okPal = extractPaletteFromPixels(rgba, { count: 6, algorithm: 'oklab' });
    assert.equal(okPal.length, 6);
    assert.ok(okPal.some((s) => s.layer === 'dominant'));
    assert.ok(okPal.some((s) => deltaEOK(s.hex, '#EB583E') < 0.08), 'Coral accent should be preserved');

    const kmPal = extractPaletteFromPixels(rgba, { count: 4, algorithm: 'kmeans' });
    assert.equal(kmPal.length, 4);
  });

  it('fills all 6 distinct slots even on a pure monochrome image via lightness-gap synthesis', () => {
    const rgba = new Uint8Array(16 * 16 * 4);
    for (let i = 0; i < 16 * 16; i += 1) {
      rgba[i * 4] = 92;
      rgba[i * 4 + 1] = 110;
      rgba[i * 4 + 2] = 138;
      rgba[i * 4 + 3] = 255;
    }
    const pal = extractPaletteFromPixels(rgba, { count: 6, algorithm: 'oklab' });
    assert.equal(pal.length, 6);
    assert.equal(new Set(pal.map((p) => p.hex)).size, 6);
  });
});

describe('harmony & exporters', () => {
  it('generates 6 harmony schemes and 11-step OKLCH tonal scale', () => {
    const h = getHarmonies('#5C6E8A');
    assert.equal(h.complementary.length, 2);
    assert.equal(h.analogous.length, 3);
    assert.equal(h.triadic.length, 3);
    assert.equal(h.monochrome.length, 5);

    const scale = generateTonalScale('#5C6E8A');
    assert.equal(Object.keys(scale).length, 11);
    assert.ok(hexToOklab(scale['50']).L > hexToOklab(scale['950']).L);
  });

  it('exports valid JSON, CSS, Tailwind, SCSS, and SVG', () => {
    const cols = ['#F0EEE9', '#1A1A1A', '#F4B89D', '#5C6E8A'];
    const jsonOut = JSON.parse(exportPalette(cols, { format: 'json', names: ['米色', '墨色', '珊瑚', '石板蓝'] }));
    assert.equal(jsonOut.length, 4);
    assert.equal(jsonOut[0].name, '米色');

    const cssOut = exportPalette(cols, { format: 'css', prefix: 'cw' });
    assert.ok(cssOut.includes('--cw-1: #F0EEE9;'));

    const twOut = JSON.parse(exportPalette(cols, { format: 'tailwind', prefix: 'cw' }));
    assert.equal(twOut.theme.extend.colors.cw['4'], '#5C6E8A');

    const svgOut = exportPalette(cols, { format: 'svg', names: ['Cream', 'Ink', 'Coral', 'Slate'] });
    assert.ok(svgOut.startsWith('<svg') && svgOut.includes('</svg>'));
  });
});

describe('datasets & CLI integrity', () => {
  it('bundles complete curated + extended multi-culture datasets with valid hexes', () => {
    assert.equal(DATASET_COUNTS.curated.zh, 81);
    assert.equal(DATASET_COUNTS.curated.ja, 71);
    assert.equal(DATASET_COUNTS.curated.en, 151);
    assert.equal(DATASET_COUNTS.extended.zh, 588);
    assert.equal(DATASET_COUNTS.extended.ja, 250);

    for (const locale of ['zh-Hans', 'zh-Hant', 'ja', 'en']) {
      const ds = getColorDataset({ locale, preset: 'extended' });
      assert.ok(ds.length >= 151);
      for (const e of ds) {
        assert.match(e.hex, /^#[0-9A-F]{6}$/);
        assert.ok(e.name.length > 0);
      }
    }

    // Verify homograph fixes in Traditional Chinese dataset
    const zhJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/colors-zh.json'), 'utf8'));
    const guHuang = zhJson.find((c) => c.name === '谷黄');
    const jiangHuang = zhJson.find((c) => c.name === '姜黄');
    assert.equal(guHuang?.nameHant, '穀黃');
    assert.equal(jiangHuang?.nameHant, '薑黃');
  });

  it('runs CLI commands cleanly with --json output', () => {
    const cli = path.join(ROOT, 'bin/colorwander-colors.mjs');
    const out = execFileSync(process.execPath, [cli, 'name', '#5C6E8A', '--locale', 'zh-Hans', '--json'], {
      encoding: 'utf8',
    });
    const parsed = JSON.parse(out);
    assert.equal(parsed.input, '#5C6E8A');
    assert.equal(parsed.name, '藏蓝');
  });
});

/**
 * ColorWander Photo Palette Extraction Engine
 *
 * Zero-dependency implementations of BOTH ColorWander extraction pipelines:
 *   1. `oklab` (default, ported from ColorWander iOS `ColorExtractor.swift`):
 *      - HSV bucketing (24 hue × 3 sat × 3 brightness) with vividness scoring
 *      - 3-layer perceptual selection in OKLab (dominant / accent / neutral)
 *      - Itten hue + chroma contrast for accents
 *      - Dominant-tinted neutral & OKLab lightness-gap synthesizer so even
 *        monochrome photos fill all `count` slots with distinct harmonious steps
 *      - Albers adjacent-lightness separation in display order
 *   2. `kmeans` (ported from colorwander.app web tools):
 *      - Perceptually weighted RGB k-means clustering ordered by cluster mass
 *
 * Works identically on raw RGBA Uint8Array/Uint8ClampedArray (Node.js & Web)
 * plus a convenient Browser `extractPaletteFromImage(imgElement)` wrapper.
 *
 * @module extract
 */

import { deltaEOK, okHueDistance } from './distance.js';
import { hexToOklab, normalizeHex, oklabToHex, rgbToHex, rgbToHsb } from './spaces.js';

const FAMILY_FLOOR = 0.15;
const CROSS_FLOOR = 0.08;
const REFILL_FLOOR = 0.05;
const NEUTRAL_CHROMA = 0.02;
const JND_OK = 0.023;

const FALLBACK_PALETTE = [
  '#E8A87C',
  '#C38D9E',
  '#41B3A3',
  '#85CDCA',
  '#E27D60',
  '#8AC6D1',
];

function stableSort(arr, compareFn) {
  return arr
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => compareFn(a.item, b.item) || a.idx - b.idx)
    .map((x) => x.item);
}

function median(values) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/**
 * Bucket raw RGBA pixel data (length = width * height * 4) into vividness-ranked
 * `{ hex, area }` candidates.
 *
 * @param {Uint8Array | Uint8ClampedArray | number[]} rgba
 * @returns {Array<{ hex: string, area: number }>}
 */
export function bucketizePixels(rgba) {
  const buckets = new Map();
  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i + 3] / 255;
    if (a < 0.5) continue;
    const r = rgba[i] / 255;
    const g = rgba[i + 1] / 255;
    const b = rgba[i + 2] / 255;

    const { h, s, b: br } = rgbToHsb({ r: rgba[i], g: rgba[i + 1], b: rgba[i + 2] });
    if (s < 0.1 && (br < 0.1 || br > 0.95)) continue;

    const hueBin = Math.floor(h * 24) % 24;
    const satBin = s < 0.25 ? 0 : s < 0.55 ? 1 : 2;
    const briBin = br < 0.33 ? 0 : br < 0.66 ? 1 : 2;
    const key = hueBin * 100 + satBin * 10 + briBin;

    let cur = buckets.get(key);
    if (!cur) {
      cur = { r: 0, g: 0, b: 0, s: 0, br: 0, n: 0 };
      buckets.set(key, cur);
    }
    cur.r += r;
    cur.g += g;
    cur.b += b;
    cur.s += s;
    cur.br += br;
    cur.n += 1;
  }

  let counted = 0;
  for (const b of buckets.values()) counted += b.n;
  if (counted === 0) return [];

  const list = [];
  for (const b of buckets.values()) {
    const avgR = (b.r / b.n) * 255;
    const avgG = (b.g / b.n) * 255;
    const avgB = (b.b / b.n) * 255;
    const avgSat = b.s / b.n;
    const avgBri = b.br / b.n;
    const vividness = Math.sqrt(b.n) * (avgSat + 0.15) * (0.3 + 0.7 * avgBri);
    const area = (b.n / counted) * 100;
    list.push({
      hex: rgbToHex(avgR, avgG, avgB),
      area,
      vividness,
    });
  }
  list.sort((a, b) => b.vividness - a.vividness);
  return list.map(({ hex, area }) => ({ hex, area }));
}

/**
 * Select a harmonious `count`-color palette from `{ hex, area }[]` candidates
 * using ColorWander's OKLab 3-layer selector (`dominant`, `accent`, `neutral`, `shade`).
 *
 * @param {Array<{ hex: string, area: number }>} candidates
 * @param {number} [count=6]
 * @returns {Array<{ hex: string, layer: 'dominant'|'accent'|'neutral'|'shade', area: number }>}
 */
export function selectPalette(candidates, count = 6) {
  if (count <= 0) return [];

  const info = [];
  for (const cand of candidates) {
    try {
      const hex = normalizeHex(cand.hex);
      const ok = hexToOklab(hex);
      info.push({
        hex,
        area: cand.area || 0,
        ok,
        chroma: Math.hypot(ok.a, ok.b),
        layer: 'dominant',
      });
    } catch {
      // ignore invalid hex
    }
  }
  if (!info.length) return [];

  let neutralQuota = count >= 4 ? 1 : 0;
  const accentQuota = count >= 4 ? Math.max(1, Math.floor(count / 3)) : 0;
  const dominantQuota = count - accentQuota - neutralQuota;

  const neutrals = stableSort(
    info.filter((x) => x.chroma < NEUTRAL_CHROMA),
    (a, b) => b.area - a.area
  );
  const chromatics = info.filter((x) => x.chroma >= NEUTRAL_CHROMA);
  const neutralShare = neutrals.reduce((sum, x) => sum + x.area, 0);

  const chosen = [];
  const floor = (a, b, cross) => (okHueDistance(a.ok, b.ok) < 0.1 ? FAMILY_FLOOR : cross);
  const clears = (x, cross) => !chosen.some((e) => deltaEOK(x.ok, e.ok) < floor(x, e, cross));
  const tally = (layer) => chosen.filter((e) => e.layer === layer).length;

  // Gray-dominant photos: lead with grays, capped at half the dominant slots
  if (neutralShare >= 50) {
    const quota = Math.max(1, Math.floor(dominantQuota / 2));
    for (const g of neutrals) {
      if (tally('dominant') >= quota) break;
      if (chosen.every((e) => Math.abs(g.ok.L - e.ok.L) >= FAMILY_FLOOR)) {
        chosen.push({ ...g, layer: 'dominant' });
      }
    }
    neutralQuota = 0;
  }

  // Dominant layer — by area
  for (const c of stableSort(chromatics, (a, b) => b.area - a.area)) {
    if (tally('dominant') >= dominantQuota) break;
    if (clears(c, CROSS_FLOOR)) {
      chosen.push({ ...c, layer: 'dominant' });
    }
  }

  // Accent layer — novel hue family OR distinct chroma jump (Itten contrast)
  if (accentQuota > 0) {
    const domChromas = chosen.filter((e) => e.layer === 'dominant').map((e) => e.chroma);
    const medianChroma = median(domChromas);
    const maxChroma = chosen.length ? Math.max(...chosen.map((e) => e.chroma)) : 0;

    const pool = chromatics
      .filter((cand) => !chosen.some((e) => e.hex === cand.hex))
      .map((cand) => {
        const novelty = chosen.length
          ? Math.min(...chosen.map((e) => okHueDistance(cand.ok, e.ok)))
          : 1;
        return {
          item: cand,
          novelty,
          standsOut: novelty >= 0.1 || cand.chroma - maxChroma >= 0.05,
        };
      });

    const sortedPool = stableSort(pool, (a, b) => {
      if (a.standsOut !== b.standsOut) return a.standsOut ? -1 : 1;
      return b.item.chroma - a.item.chroma;
    });

    for (const entry of sortedPool) {
      if (tally('accent') >= accentQuota) break;
      const c = entry.item;
      const saturated = c.chroma >= Math.max(0.09, medianChroma + 0.02);
      const novelHue = entry.novelty >= 0.08;
      if (!(saturated || (novelHue && c.chroma >= 0.05 && c.area >= 0.15))) continue;
      const crowded = chosen.some((e) => {
        if (okHueDistance(c.ok, e.ok) >= 0.1) return deltaEOK(c.ok, e.ok) < CROSS_FLOOR;
        return deltaEOK(c.ok, e.ok) < FAMILY_FLOOR && c.chroma - e.chroma < 0.05;
      });
      if (crowded) continue;
      chosen.push({ ...c, layer: 'accent' });
    }
  }

  // Neutral layer — tinted subtly toward dominant hue
  if (neutralQuota > 0 && neutrals.length && neutrals[0].area >= 8) {
    const g = neutrals[0];
    let entry = { ...g, layer: 'neutral' };
    const lead = chosen.find((e) => e.layer === 'dominant') || chosen[0];
    if (lead) {
      const tinted = {
        L: g.ok.L,
        a: g.ok.a + lead.ok.a * 0.12,
        b: g.ok.b + lead.ok.b * 0.12,
      };
      const hex = oklabToHex(tinted);
      if (hex) {
        entry = {
          hex,
          area: g.area,
          ok: tinted,
          chroma: Math.hypot(tinted.a, tinted.b),
          layer: 'neutral',
        };
      }
    }
    if (chosen.every((e) => deltaEOK(entry.ok, e.ok) >= REFILL_FLOOR)) {
      chosen.push(entry);
    }
  }

  // Refill from remaining real colors with relaxed cross-family floor
  if (chosen.length < count) {
    for (const c of stableSort(info, (a, b) => b.area - a.area)) {
      if (chosen.length >= count) break;
      if (chosen.some((e) => e.hex === c.hex)) continue;
      if (clears(c, REFILL_FLOOR)) {
        chosen.push({
          ...c,
          layer: c.chroma < NEUTRAL_CHROMA ? 'neutral' : 'dominant',
        });
      }
    }
  }

  // Lightness-gap synthesizer so monochrome / low-variance images still fill all `count` slots
  if (chosen.length < count && chosen.length > 0) {
    const verifyFloor = 0.115;
    const planFloor = 0.125;
    let need = count - chosen.length;
    const anchors = chosen.map((e) => e.ok.L).sort((a, b) => a - b);
    const lowB = Math.min(0.18, anchors[0]);
    const highB = Math.max(0.92, anchors[anchors.length - 1]);

    const gaps = [];
    if (anchors[0] - lowB > 0.001) {
      gaps.push({ s: lowB, e: anchors[0], colorAtStart: false, colorAtEnd: true });
    }
    for (let i = 0; i < anchors.length - 1; i += 1) {
      if (anchors[i + 1] - anchors[i] > 0.001) {
        gaps.push({ s: anchors[i], e: anchors[i + 1], colorAtStart: true, colorAtEnd: true });
      }
    }
    if (highB - anchors[anchors.length - 1] > 0.001) {
      gaps.push({ s: anchors[anchors.length - 1], e: highB, colorAtStart: true, colorAtEnd: false });
    }

    gaps.sort((a, b) => (b.e - b.s) - (a.e - a.s) || b.s - a.s);
    const targets = [];
    for (const gap of gaps) {
      if (need <= 0) break;
      const w = gap.e - gap.s;
      const capacity =
        gap.colorAtStart && gap.colorAtEnd
          ? Math.max(0, Math.floor(w / planFloor) - 1)
          : Math.floor(w / planFloor);
      const n = Math.min(need, capacity);
      if (n <= 0) continue;
      if (gap.colorAtStart && gap.colorAtEnd) {
        const step = w / (n + 1);
        for (let i = 1; i <= n; i += 1) targets.push(gap.s + step * i);
      } else if (gap.colorAtEnd) {
        const step = w / n;
        for (let i = 1; i <= n; i += 1) targets.push(gap.e - step * i);
      } else {
        const step = w / n;
        for (let i = 1; i <= n; i += 1) targets.push(gap.s + step * i);
      }
      need -= n;
    }

    for (const L of targets) {
      if (chosen.length >= count) break;
      let nearest = chosen[0];
      let bestDiff = Math.abs(nearest.ok.L - L);
      for (const e of chosen.slice(1)) {
        const d = Math.abs(e.ok.L - L);
        if (d < bestDiff) {
          bestDiff = d;
          nearest = e;
        }
      }
      for (const cScale of [1.0, 0.35, 1.8, 2.6, 3.5]) {
        const hex = oklabToHex({
          L,
          a: nearest.ok.a * cScale,
          b: nearest.ok.b * cScale,
        });
        if (!hex) continue;
        const ok = hexToOklab(hex);
        if (
          chosen.every((e) => deltaEOK(ok, e.ok) >= verifyFloor) &&
          !chosen.some((e) => e.hex === hex)
        ) {
          chosen.push({
            hex,
            area: 0,
            ok,
            chroma: Math.hypot(ok.a, ok.b),
            layer: 'shade',
          });
          break;
        }
      }
    }

    // Secondary 3D fallback for low-color-count graphics (e.g., 2–3 flat fills)
    // where 1D lightness gaps are narrow because colors already span different hues.
    if (chosen.length < count) {
      const seeds = [...chosen];
      const probeL = [0.22, 0.36, 0.50, 0.64, 0.78, 0.90, 0.14];
      for (const L of probeL) {
        if (chosen.length >= count) break;
        for (const seed of seeds) {
          if (chosen.length >= count) break;
          for (const cScale of [0.85, 0.45, 1.35]) {
            const hex = oklabToHex({ L, a: seed.ok.a * cScale, b: seed.ok.b * cScale });
            if (!hex || chosen.some((e) => e.hex === hex)) continue;
            const ok = hexToOklab(hex);
            if (chosen.every((e) => deltaEOK(ok, e.ok) >= verifyFloor)) {
              chosen.push({
                hex,
                area: 0,
                ok,
                chroma: Math.hypot(ok.a, ok.b),
                layer: 'shade',
              });
              break;
            }
          }
        }
      }
    }
  }

  // Display order: dominants by area, neutral, synthesized shades, accents last
  const ordered = [
    ...stableSort(chosen.filter((e) => e.layer === 'dominant'), (a, b) => b.area - a.area),
    ...chosen.filter((e) => e.layer === 'neutral'),
    ...chosen.filter((e) => e.layer === 'shade'),
    ...chosen.filter((e) => e.layer === 'accent'),
  ];

  // Albers adjacent-lightness separation
  for (let i = 0; i + 1 < ordered.length; i += 1) {
    if (Math.abs(ordered[i].ok.L - ordered[i + 1].ok.L) < 2 * JND_OK && i + 2 < ordered.length) {
      const tmp = ordered[i + 1];
      ordered[i + 1] = ordered[i + 2];
      ordered[i + 2] = tmp;
    }
  }

  return ordered.map(({ hex, layer, area }) => ({
    hex,
    layer,
    area: +area.toFixed(2),
  }));
}

/**
 * Weighted perceptual RGB k-means palette extraction (ported from colorwander.app web tools).
 *
 * @param {Uint8Array | Uint8ClampedArray | number[]} rgba
 * @param {number} [k=6]
 * @param {number} [iterations=12]
 * @returns {Array<{ hex: string, layer: 'dominant', area: number }>}
 */
export function extractKMeansFromPixels(rgba, k = 6, iterations = 12) {
  const px = [];
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] > 128) px.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
  }
  if (!px.length) {
    return FALLBACK_PALETTE.slice(0, k).map((hex) => ({ hex, layer: 'dominant', area: 0 }));
  }

  let centroids = [];
  for (let j = 0; j < k; j += 1) {
    centroids.push(px[Math.floor(((j + 0.5) * px.length) / k)].slice());
  }

  for (let it = 0; it < iterations; it += 1) {
    const sums = centroids.map(() => [0, 0, 0, 0]);
    for (let p = 0; p < px.length; p += 1) {
      let best = 0;
      let bd = Infinity;
      for (let q = 0; q < k; q += 1) {
        const dr = px[p][0] - centroids[q][0];
        const dg = px[p][1] - centroids[q][1];
        const db = px[p][2] - centroids[q][2];
        const dd = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
        if (dd < bd) {
          bd = dd;
          best = q;
        }
      }
      sums[best][0] += px[p][0];
      sums[best][1] += px[p][1];
      sums[best][2] += px[p][2];
      sums[best][3] += 1;
    }
    centroids = sums.map((s, q) =>
      s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3], s[3]] : centroids[q]
    );
  }

  centroids.sort((a, b) => (b[3] || 0) - (a[3] || 0));
  return centroids.map((c) => ({
    hex: rgbToHex(c[0], c[1], c[2]),
    layer: 'dominant',
    area: +(((c[3] || 0) / px.length) * 100).toFixed(2),
  }));
}

/**
 * Extract a palette from raw RGBA pixel data.
 *
 * @param {Uint8Array | Uint8ClampedArray | number[]} rgba
 * @param {object} [options]
 * @param {number} [options.count=6]
 * @param {'oklab' | 'kmeans'} [options.algorithm='oklab']
 */
export function extractPaletteFromPixels(
  rgba,
  { count = 6, algorithm = 'oklab' } = {}
) {
  if (algorithm === 'kmeans') {
    return extractKMeansFromPixels(rgba, count);
  }
  const candidates = bucketizePixels(rgba);
  if (!candidates.length) {
    return FALLBACK_PALETTE.slice(0, count).map((hex) => ({
      hex,
      layer: 'dominant',
      area: 0,
    }));
  }
  const picked = selectPalette(candidates, count);
  if (!picked.length) {
    return FALLBACK_PALETTE.slice(0, count).map((hex) => ({
      hex,
      layer: 'dominant',
      area: 0,
    }));
  }
  return picked;
}

/**
 * Browser helper: downsample an HTMLImageElement / HTMLCanvasElement / ImageBitmap
 * onto a small offscreen canvas and extract its palette.
 *
 * @param {HTMLImageElement | HTMLCanvasElement | ImageBitmap} imageSource
 * @param {object} [options]
 * @param {number} [options.count=6]
 * @param {'oklab' | 'kmeans'} [options.algorithm='oklab']
 * @param {number} [options.maxEdge=96]
 */
export function extractPaletteFromImage(
  imageSource,
  { count = 6, algorithm = 'oklab', maxEdge = 96 } = {}
) {
  if (typeof document === 'undefined') {
    throw new Error('extractPaletteFromImage requires a browser Canvas DOM; use extractPaletteFromPixels in Node.js.');
  }
  const w0 = imageSource.naturalWidth || imageSource.width;
  const h0 = imageSource.naturalHeight || imageSource.height;
  const scale = Math.min(maxEdge / Math.max(w0, h0), 1);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w0 * scale));
  canvas.height = Math.max(1, Math.round(h0 * scale));
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imageSource, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return extractPaletteFromPixels(data, { count, algorithm });
}

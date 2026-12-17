/**
 * ColorWander Perceptual Color Naming Engine
 *
 * Faithful zero-dependency port of ColorWander iOS's `ColorNameProvider.swift`:
 *   1. CIEDE2000 perceptual color difference in CIELAB (D65)
 *   2. Neutral-first tone gate (prevents muted gray/taupe chips from matching
 *      vivid chromatic names like 竹青, and splits warm/cool/green/purple grays)
 *   3. Adaptive saturation + neighborhood-density + dark-region threshold
 *   4. Confidence-ordered whole-palette deduplication (eliminates duplicate labels)
 *   5. 3-axis Lab natural-language fallback in EN / ZH (简 & 繁) / JA
 *
 * @module naming
 */

import { getColorDataset, normalizeLocale } from './datasets.js';
import { ciede2000 } from './distance.js';
import { hexToLab, normalizeHex } from './spaces.js';

const NEUTRAL_CHIP_CHROMA = 12;
const NEUTRAL_CAND_CHROMA = 18;

const HANT_FALLBACK_CHARS = {
  '暗': '暗',
  '深': '深',
  '浅': '淺',
  '淡': '淡',
  '红': '紅',
  '橙': '橙',
  '黄': '黃',
  '绿': '綠',
  '青': '青',
  '蓝': '藍',
  '紫': '紫',
  '粉': '粉',
  '玄': '玄',
  '黑': '黑',
  '炭': '炭',
  '灰': '灰',
  '中': '中',
  '近': '近',
  '白': '白',
};

function toTraditionalFallback(str) {
  return Array.from(str, (ch) => HANT_FALLBACK_CHARS[ch] || ch).join('');
}

/**
 * Coarse tone bucket for the neutral-region tone gate.
 * 0 neutral · 1 warm · 2 green · 3 cool (teal/blue) · 4 purple · 5 pink.
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function neutralToneClass(a, b) {
  if (Math.hypot(a, b) < 4) return 0;
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  if (h >= 20 && h < 105) return 1;
  if (h >= 105 && h < 165) return 2;
  if (h >= 165 && h < 308) return 3;
  if (h >= 308 && h < 322) return 4;
  return 5;
}

/**
 * Calibrated sRGB → Lab hue family classifier.
 * Accounts for Lab's non-uniform hue compression in warm tones and wide
 * cyan→blue stretch (222°–308°), preventing royal blues from reading as purple.
 * @param {number} a
 * @param {number} b
 * @returns {'red'|'orange'|'yellow'|'green'|'teal'|'blue'|'purple'|'pink'}
 */
export function classifyLabHueFamily(a, b) {
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  if (h >= 20 && h < 48) return 'red';
  if (h >= 48 && h < 85) return 'orange';
  if (h >= 85 && h < 114) return 'yellow';
  if (h >= 114 && h < 165) return 'green';
  if (h >= 165 && h < 222) return 'teal';
  if (h >= 222 && h < 308) return 'blue';
  if (h >= 308 && h < 322) return 'purple';
  return 'pink';
}

function classifyLightness(L) {
  if (L < 15) return 'veryDark';
  if (L < 35) return 'dark';
  if (L < 65) return 'mid';
  if (L < 85) return 'light';
  return 'veryLight';
}

/**
 * 3-axis Lab natural-language descriptive fallback when no named database entry
 * falls inside the adaptive CIEDE2000 threshold.
 * @param {{ L: number, a: number, b: number }} lab
 * @param {'zh-Hans'|'zh-Hant'|'ja'|'en'} locale
 * @returns {string}
 */
export function descriptiveColorName(lab, locale = 'zh-Hans') {
  const loc = normalizeLocale(locale);
  const lightness = classifyLightness(lab.L);
  const isNeutral = Math.hypot(lab.a, lab.b) < 10;
  const hue = classifyLabHueFamily(lab.a, lab.b);

  if (loc === 'en') {
    if (isNeutral) {
      return {
        veryDark: 'Almost Black',
        dark: 'Charcoal',
        mid: 'Gray',
        light: 'Light Gray',
        veryLight: 'Off White',
      }[lightness];
    }
    const prefix = { veryDark: 'Deep ', dark: 'Dark ', mid: '', light: 'Soft ', veryLight: 'Pale ' }[lightness];
    const base = {
      red: 'Red', orange: 'Orange', yellow: 'Yellow', green: 'Green',
      teal: 'Teal', blue: 'Blue', purple: 'Purple', pink: 'Pink',
    }[hue];
    return prefix + base;
  }

  if (loc === 'ja') {
    if (isNeutral) {
      return {
        veryDark: '漆黒',
        dark: '墨色',
        mid: '鼠色',
        light: '薄灰',
        veryLight: '白茶',
      }[lightness];
    }
    const prefix = { veryDark: '暗', dark: '濃', mid: '', light: '薄', veryLight: '淡' }[lightness];
    const base = {
      red: '赤', orange: '橙', yellow: '黄', green: '緑',
      teal: '青緑', blue: '青', purple: '紫', pink: '桃',
    }[hue];
    return prefix + base;
  }

  let zh;
  if (isNeutral) {
    zh = {
      veryDark: '玄黑',
      dark: '炭灰',
      mid: '中灰',
      light: '浅灰',
      veryLight: '近白',
    }[lightness];
  } else {
    const prefix = { veryDark: '暗', dark: '深', mid: '', light: '浅', veryLight: '淡' }[lightness];
    const base = {
      red: '红', orange: '橙', yellow: '黄', green: '绿',
      teal: '青', blue: '蓝', purple: '紫', pink: '粉',
    }[hue];
    zh = prefix + base;
  }
  return loc === 'zh-Hant' ? toTraditionalFallback(zh) : zh;
}

/**
 * Adaptive CIEDE2000 acceptance threshold tuned by chroma, neighborhood
 * density, and dark-region tightening (L* < 25). Capped at ΔE 18.
 * @param {{ L: number, a: number, b: number }} lab
 * @param {number} neighborhoodCount
 * @returns {number}
 */
export function adaptiveThreshold(lab, neighborhoodCount) {
  const base = 20.0;
  const chroma = Math.hypot(lab.a, lab.b);
  const chromaNorm = Math.min(Math.max(chroma / 80.0, 0), 1);
  const saturationFactor = 1.0 - chromaNorm * 0.4;

  let densityFactor;
  if (neighborhoodCount >= 10) densityFactor = 0.6;
  else if (neighborhoodCount >= 5) densityFactor = 0.8;
  else if (neighborhoodCount >= 2) densityFactor = 1.0;
  else densityFactor = 1.15;

  const darkFactor = lab.L < 25 ? 0.65 : 1.0;
  return Math.min(18.0, base * saturationFactor * densityFactor * darkFactor);
}

function rankCandidates(targetLab, entries, { useNeutralGate = true } = {}) {
  const chipIsNeutral = useNeutralGate && Math.hypot(targetLab.a, targetLab.b) < NEUTRAL_CHIP_CHROMA;
  const chipTone = chipIsNeutral ? neutralToneClass(targetLab.a, targetLab.b) : -1;

  const ranked = [];
  for (const entry of entries) {
    if (chipIsNeutral) {
      if (Math.hypot(entry.lab.a, entry.lab.b) >= NEUTRAL_CAND_CHROMA) continue;
      if (neutralToneClass(entry.lab.a, entry.lab.b) !== chipTone) continue;
    }
    ranked.push({
      entry,
      deltaE: ciede2000(targetLab, entry.lab),
    });
  }
  ranked.sort((a, b) => a.deltaE - b.deltaE);
  return ranked;
}

function distinctDescriptive(targetLab, locale, taken) {
  const base = descriptiveColorName(targetLab, locale);
  if (!taken.has(base)) return base;
  for (const deltaL of [14, -14, 28, -28]) {
    const nudged = {
      L: Math.min(Math.max(targetLab.L + deltaL, 0), 100),
      a: targetLab.a,
      b: targetLab.b,
    };
    const cand = descriptiveColorName(nudged, locale);
    if (!taken.has(cand)) return cand;
  }
  return base;
}

/**
 * Name a single HEX color in Chinese (Simplified/Traditional), Japanese, or English.
 *
 * @param {string} hex
 * @param {object} [options]
 * @param {'zh-Hans'|'zh-Hant'|'ja'|'en'|string} [options.locale='zh-Hans']
 * @param {'curated'|'extended'} [options.preset='curated']
 * @param {boolean} [options.allowFallback=true]
 */
export function nameColor(
  hex,
  { locale = 'zh-Hans', preset = 'curated', allowFallback = true } = {}
) {
  const loc = normalizeLocale(locale);
  const norm = normalizeHex(hex);
  const target = hexToLab(norm);
  const entries = getColorDataset({ locale: loc, preset });
  const ranked = rankCandidates(target, entries);

  if (ranked.length) {
    let neighborhoodCount = 0;
    for (const r of ranked) {
      if (r.deltaE < 15) neighborhoodCount += 1;
      else break;
    }
    const threshold = adaptiveThreshold(target, neighborhoodCount);
    const best = ranked[0];
    if (!allowFallback || best.deltaE <= threshold) {
      return {
        input: norm,
        name: best.entry.name,
        matchedHex: best.entry.hex,
        romanization: best.entry.romanization || undefined,
        description: best.entry.description || undefined,
        deltaE: +best.deltaE.toFixed(2),
        threshold: +threshold.toFixed(2),
        isFallback: false,
        locale: loc,
        preset,
      };
    }
  }

  // If neutral gate excluded everything and allowFallback is false, fall back to un-gated nearest
  if (!allowFallback) {
    const ungated = rankCandidates(target, entries, { useNeutralGate: false });
    if (ungated.length) {
      const best = ungated[0];
      return {
        input: norm,
        name: best.entry.name,
        matchedHex: best.entry.hex,
        romanization: best.entry.romanization || undefined,
        description: best.entry.description || undefined,
        deltaE: +best.deltaE.toFixed(2),
        threshold: null,
        isFallback: false,
        locale: loc,
        preset,
      };
    }
  }

  return {
    input: norm,
    name: descriptiveColorName(target, loc),
    matchedHex: null,
    deltaE: ranked.length ? +ranked[0].deltaE.toFixed(2) : null,
    isFallback: true,
    locale: loc,
    preset,
  };
}

/**
 * Name an ENTIRE palette at once with confidence-ordered deduplication.
 * Tightest ΔE matches claim their names first; near-duplicate chips yield to
 * their next-nearest distinct candidate or a nudged descriptive name.
 *
 * @param {string[]} hexList
 * @param {object} [options]
 * @param {'zh-Hans'|'zh-Hant'|'ja'|'en'|string} [options.locale='zh-Hans']
 * @param {'curated'|'extended'} [options.preset='curated']
 */
export function namePalette(
  hexList,
  { locale = 'zh-Hans', preset = 'curated' } = {}
) {
  const loc = normalizeLocale(locale);
  const entries = getColorDataset({ locale: loc, preset });
  const normalized = hexList.map(normalizeHex);
  const targets = normalized.map(hexToLab);
  const rankedAll = targets.map((t) => rankCandidates(t, entries));

  const order = normalized
    .map((_, idx) => idx)
    .sort((a, b) => {
      const da = rankedAll[a].length ? rankedAll[a][0].deltaE : Infinity;
      const db = rankedAll[b].length ? rankedAll[b][0].deltaE : Infinity;
      return da - db;
    });

  const taken = new Set();
  const results = new Array(normalized.length);

  for (const i of order) {
    const target = targets[i];
    const ranked = rankedAll[i];
    let neighborhoodCount = 0;
    for (const r of ranked) {
      if (r.deltaE < 15) neighborhoodCount += 1;
      else break;
    }
    const threshold = adaptiveThreshold(target, neighborhoodCount);

    let chosen = null;
    for (const cand of ranked) {
      if (cand.deltaE > threshold) break;
      if (!taken.has(cand.entry.name)) {
        chosen = cand;
        break;
      }
    }

    if (chosen) {
      taken.add(chosen.entry.name);
      results[i] = {
        input: normalized[i],
        name: chosen.entry.name,
        matchedHex: chosen.entry.hex,
        romanization: chosen.entry.romanization || undefined,
        description: chosen.entry.description || undefined,
        deltaE: +chosen.deltaE.toFixed(2),
        threshold: +threshold.toFixed(2),
        isFallback: false,
        locale: loc,
        preset,
      };
    } else {
      const desc = distinctDescriptive(target, loc, taken);
      taken.add(desc);
      results[i] = {
        input: normalized[i],
        name: desc,
        matchedHex: null,
        deltaE: ranked.length ? +ranked[0].deltaE.toFixed(2) : null,
        threshold: +threshold.toFixed(2),
        isFallback: true,
        locale: loc,
        preset,
      };
    }
  }

  return results;
}

/**
 * Return the top-N nearest named colors ranked by CIEDE2000 ΔE.
 *
 * @param {string} hex
 * @param {object} [options]
 * @param {'zh-Hans'|'zh-Hant'|'ja'|'en'|string} [options.locale='zh-Hans']
 * @param {'curated'|'extended'} [options.preset='extended']
 * @param {number} [options.limit=5]
 * @param {boolean} [options.useNeutralGate=false]
 */
export function nearestColors(
  hex,
  { locale = 'zh-Hans', preset = 'extended', limit = 5, useNeutralGate = false } = {}
) {
  const loc = normalizeLocale(locale);
  const norm = normalizeHex(hex);
  const target = hexToLab(norm);
  const entries = getColorDataset({ locale: loc, preset });
  const ranked = rankCandidates(target, entries, { useNeutralGate });
  return ranked.slice(0, Math.max(1, limit)).map(({ entry, deltaE }) => ({
    name: entry.name,
    ...(entry.nameHant ? { nameHant: entry.nameHant } : {}),
    hex: entry.hex,
    romanization: entry.romanization || undefined,
    family: entry.family || undefined,
    description: entry.description || undefined,
    deltaE: +deltaE.toFixed(2),
    locale: loc,
  }));
}

function stripDiacritics(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Search traditional/named colors by name (Simplified/Traditional/Kanji/English),
 * accent-insensitive Pinyin/Romaji, description, or HEX substring.
 *
 * @param {string} query
 * @param {object} [options]
 * @param {'zh-Hans'|'zh-Hant'|'ja'|'en'|'all'|string} [options.locale='all']
 * @param {'curated'|'extended'} [options.preset='extended']
 * @param {number} [options.limit=20]
 */
export function searchColors(
  query,
  { locale = 'all', preset = 'extended', limit = 20 } = {}
) {
  const q = stripDiacritics(query).trim();
  if (!q) return [];
  const qCompact = q.replace(/\s+/g, '');

  const locales =
    String(locale).toLowerCase() === 'all'
      ? ['zh-Hans', 'ja', 'en']
      : [normalizeLocale(locale)];

  const hits = [];
  for (const loc of locales) {
    const entries = getColorDataset({ locale: loc, preset });
    for (const e of entries) {
      const hay = [
        e.name,
        e.nameHans,
        e.nameHant,
        e.romanization,
        e.hex,
        e.family,
        e.description,
      ]
        .filter(Boolean)
        .map(stripDiacritics);

      const exactName =
        stripDiacritics(e.name) === q ||
        (e.nameHans && stripDiacritics(e.nameHans) === q) ||
        (e.nameHant && stripDiacritics(e.nameHant) === q) ||
        (e.romanization && stripDiacritics(e.romanization).replace(/\s+/g, '') === qCompact);

      const matched = hay.some(
        (field) => field.includes(q) || field.replace(/\s+/g, '').includes(qCompact)
      );

      if (matched) {
        hits.push({
          score: exactName ? 0 : stripDiacritics(e.name).startsWith(q) ? 1 : 2,
          name: e.name,
          ...(e.nameHant ? { nameHant: e.nameHant } : {}),
          hex: e.hex,
          romanization: e.romanization || undefined,
          family: e.family || undefined,
          description: e.description || undefined,
          locale: loc,
        });
      }
    }
  }

  hits.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
  return hits.slice(0, Math.max(1, limit)).map(({ score, ...rest }) => rest);
}

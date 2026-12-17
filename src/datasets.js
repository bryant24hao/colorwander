/**
 * ColorWander Color Datasets — Universal ESM accessors
 *
 * Works identically in Node.js, Browsers, Deno, Bun, and Edge runtimes
 * with zero filesystem calls and zero third-party dependencies.
 *
 * @module datasets
 */

import curatedZhRaw from './generated/curated-zh.js';
import curatedJaRaw from './generated/curated-ja.js';
import curatedEnRaw from './generated/curated-en.js';
import extendedZhRaw from './generated/extended-zh.js';
import extendedJaRaw from './generated/extended-ja.js';
import { hexToLab } from './spaces.js';

const cache = new Map();

/**
 * Normalize locale identifiers to one of `'zh-Hans' | 'zh-Hant' | 'ja' | 'en'`.
 * @param {string} [locale='zh-Hans']
 * @returns {'zh-Hans' | 'zh-Hant' | 'ja' | 'en'}
 */
export function normalizeLocale(locale = 'zh-Hans') {
  const lower = String(locale || 'zh-Hans').trim().toLowerCase();
  if (lower === 'zh-hant' || lower === 'zh-tw' || lower === 'zh-hk' || lower === 'hant') {
    return 'zh-Hant';
  }
  if (lower === 'zh' || lower === 'zh-hans' || lower === 'zh-cn' || lower === 'hans' || lower === 'cn') {
    return 'zh-Hans';
  }
  if (lower === 'ja' || lower === 'jp' || lower === 'ja-jp' || lower === 'nippon') {
    return 'ja';
  }
  return 'en';
}

/**
 * Get the normalized color entries for a given locale and dataset preset.
 *
 * @param {object} [options]
 * @param {'zh-Hans' | 'zh-Hant' | 'ja' | 'en' | string} [options.locale='zh-Hans']
 * @param {'curated' | 'extended'} [options.preset='curated']
 * @returns {Array<{ name: string, nameHans?: string, nameHant?: string, hex: string, romanization?: string, family?: string, description?: string, lab: { L: number, a: number, b: number } }>}
 */
export function getColorDataset({ locale = 'zh-Hans', preset = 'curated' } = {}) {
  const loc = normalizeLocale(locale);
  const tier = preset === 'extended' ? 'extended' : 'curated';
  const key = `${loc}:${tier}`;
  if (cache.has(key)) return cache.get(key);

  let entries;
  if (loc === 'zh-Hans' || loc === 'zh-Hant') {
    const raw = tier === 'extended' ? extendedZhRaw : curatedZhRaw;
    entries = raw.map((row) => {
      const [nameHans, hex, pinyin, nameHant, family = '', description = ''] = row;
      return {
        name: loc === 'zh-Hant' ? (nameHant || nameHans) : nameHans,
        nameHans,
        nameHant: nameHant || nameHans,
        hex,
        romanization: pinyin || '',
        ...(family ? { family } : {}),
        ...(description ? { description } : {}),
        lab: hexToLab(hex),
      };
    });
  } else if (loc === 'ja') {
    const raw = tier === 'extended' ? extendedJaRaw : curatedJaRaw;
    entries = raw.map(([name, hex, romaji]) => ({
      name,
      hex,
      romanization: romaji || '',
      lab: hexToLab(hex),
    }));
  } else {
    entries = curatedEnRaw.map(([name, hex]) => ({
      name,
      hex,
      lab: hexToLab(hex),
    }));
  }

  cache.set(key, entries);
  return entries;
}

/**
 * Summary metadata for all bundled datasets.
 */
export const DATASET_COUNTS = Object.freeze({
  curated: Object.freeze({
    zh: curatedZhRaw.length,
    ja: curatedJaRaw.length,
    en: curatedEnRaw.length,
  }),
  extended: Object.freeze({
    zh: extendedZhRaw.length,
    ja: extendedJaRaw.length,
    en: curatedEnRaw.length,
  }),
});

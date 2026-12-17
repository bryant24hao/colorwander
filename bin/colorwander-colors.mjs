#!/usr/bin/env node
/**
 * colorwander-colors CLI — Zero-dependency perceptual color science CLI.
 *
 * Examples:
 *   colorwander-colors name "#5C6E8A" --locale zh-Hans
 *   colorwander-colors palette "#0D0806,#826F6A,#F09C57,#C59573,#D36D42" --locale ja
 *   colorwander-colors nearest "#F4B89D" --locale zh-Hans --limit 5
 *   colorwander-colors search "青" --locale zh-Hans
 *   colorwander-colors harmony "#5C6E8A"
 *   colorwander-colors scale "#5C6E8A"
 *   colorwander-colors contrast "#1A1A1A" "#F0EEE9"
 *   colorwander-colors convert "#F4B89D"
 *   colorwander-colors export "#F0EEE9,#1A1A1A,#F4B89D,#5C6E8A" --format css
 */

import {
  convertColor,
  exportPalette,
  generateTonalScale,
  getHarmonies,
  hexToRgb,
  nameColor,
  namePalette,
  nearestColors,
  searchColors,
  swatchInk,
  wcagAudit,
} from '../src/index.js';

const args = process.argv.slice(2);
const useColor = Boolean(process.stdout.isTTY) && !args.includes('--no-color');
const asJson = args.includes('--json');

function getFlag(name, fallback) {
  const idx = args.indexOf(`--${name}`);
  if (idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith('--')) {
    return args[idx + 1];
  }
  return fallback;
}

function getPositional() {
  const pos = [];
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--json' || a === '--no-color' || a === '-h' || a === '--help') continue;
    if (a.startsWith('--')) {
      i += 1;
      continue;
    }
    pos.push(a);
  }
  return pos;
}

function swatch(hex) {
  if (!useColor) return hex;
  const { r, g, b } = hexToRgb(hex);
  const ink = hexToRgb(swatchInk(hex));
  return `\x1b[48;2;${r};${g};${b}m\x1b[38;2;${ink.r};${ink.g};${ink.b}m ${hex} \x1b[0m`;
}

function printHelp() {
  console.log(`colorwander-colors — Perceptual Color Science CLI (https://colorwander.app)

Usage:
  colorwander-colors <command> [arguments] [options]

Commands:
  name <hex>                  Match closest traditional/named color via CIEDE2000
  palette <hex1,hex2,...>     Name an entire palette with confidence deduplication
  nearest <hex>               List top-N nearest colors by CIEDE2000 ΔE
  search <query>              Search Chinese, Japanese & English color datasets
  harmony <hex>               Generate 6 classical harmony schemes
  scale <hex>                 Generate OKLCH 50–950 tonal scale
  contrast <fg> <bg>          Audit WCAG 2.1 contrast ratio & AA/AAA status
  convert <hex>               Convert HEX to RGB, HSL, HSB, Lab, OKLab, OKLCH, CMYK
  export <hex1,hex2,...>      Export palette to css | tailwind | scss | json | svg

Options:
  --locale <locale>           zh-Hans | zh-Hant | ja | en | all (default: zh-Hans)
  --preset <preset>           curated | extended (default: curated; extended for nearest/search)
  --limit <n>                 Max results for nearest / search (default: 5 / 12)
  --format <fmt>              Export format: css | tailwind | scss | json | svg (default: css)
  --prefix <name>             Variable prefix for export (default: palette)
  --json                      Output raw JSON
  --no-color                  Disable ANSI truecolor swatches
`);
}

const pos = getPositional();
const cmd = pos[0];

if (!cmd || args.includes('-h') || args.includes('--help')) {
  printHelp();
  process.exit(0);
}

try {
  if (cmd === 'name') {
    const hex = pos[1];
    if (!hex) throw new Error('Missing <hex>. Example: colorwander-colors name "#5C6E8A"');
    const locale = getFlag('locale', 'zh-Hans');
    const preset = getFlag('preset', 'curated');
    const res = nameColor(hex, { locale, preset });
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      const rom = res.romanization ? ` (${res.romanization})` : '';
      const de = res.deltaE != null ? `  ΔE=${res.deltaE}` : '';
      const fb = res.isFallback ? ' [fallback]' : '';
      console.log(`${swatch(res.input)}  ${res.name}${rom}${de}${fb}`);
    }
  } else if (cmd === 'palette') {
    const raw = pos[1];
    if (!raw) throw new Error('Missing comma-separated hex list.');
    const list = raw.split(',').map((s) => s.trim()).filter(Boolean);
    const locale = getFlag('locale', 'zh-Hans');
    const preset = getFlag('preset', 'curated');
    const res = namePalette(list, { locale, preset });
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      for (const r of res) {
        const rom = r.romanization ? ` (${r.romanization})` : '';
        const de = r.deltaE != null ? `  ΔE=${r.deltaE}` : '';
        console.log(`${swatch(r.input)}  ${r.name}${rom}${de}${r.isFallback ? ' [fallback]' : ''}`);
      }
    }
  } else if (cmd === 'nearest') {
    const hex = pos[1];
    if (!hex) throw new Error('Missing <hex>.');
    const locale = getFlag('locale', 'zh-Hans');
    const preset = getFlag('preset', 'extended');
    const limit = Number(getFlag('limit', '5'));
    const res = nearestColors(hex, { locale, preset, limit });
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      for (const r of res) {
        const rom = r.romanization ? ` (${r.romanization})` : '';
        console.log(`${swatch(r.hex)}  ${r.name}${rom}  ΔE=${r.deltaE}`);
      }
    }
  } else if (cmd === 'search') {
    const query = pos.slice(1).join(' ');
    if (!query) throw new Error('Missing <query>.');
    const locale = getFlag('locale', 'all');
    const preset = getFlag('preset', 'extended');
    const limit = Number(getFlag('limit', '12'));
    const res = searchColors(query, { locale, preset, limit });
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else if (!res.length) {
      console.log('No matches found.');
    } else {
      for (const r of res) {
        const rom = r.romanization ? ` (${r.romanization})` : '';
        console.log(`${swatch(r.hex)}  [${r.locale}] ${r.name}${rom}`);
      }
    }
  } else if (cmd === 'harmony') {
    const hex = pos[1];
    if (!hex) throw new Error('Missing <hex>.');
    const res = getHarmonies(hex);
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      for (const [k, v] of Object.entries(res)) {
        if (k === 'base') continue;
        console.log(`${k.padEnd(20)} ${v.map(swatch).join(' ')}`);
      }
    }
  } else if (cmd === 'scale') {
    const hex = pos[1];
    if (!hex) throw new Error('Missing <hex>.');
    const res = generateTonalScale(hex);
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      for (const [stop, c] of Object.entries(res)) {
        console.log(`${stop.padStart(4)}  ${swatch(c)}`);
      }
    }
  } else if (cmd === 'contrast') {
    const fg = pos[1];
    const bg = pos[2];
    if (!fg || !bg) throw new Error('Usage: colorwander-colors contrast <fgHex> <bgHex>');
    const res = wcagAudit(fg, bg);
    const ink = swatchInk(bg);
    if (asJson) {
      console.log(JSON.stringify({ fg, bg, ...res, recommendedInk: ink }, null, 2));
    } else {
      console.log(`${swatch(fg)} on ${swatch(bg)} → ${res.ratio}:1 (${res.level})`);
      console.log(`Recommended swatch ink over ${bg}: ${swatch(ink)}`);
    }
  } else if (cmd === 'convert') {
    const hex = pos[1];
    if (!hex) throw new Error('Missing <hex>.');
    const res = convertColor(hex);
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(`${swatch(res.hex)}`);
      console.log(`  RGB:   ${res.css.rgb}`);
      console.log(`  HSL:   ${res.css.hsl}`);
      console.log(`  OKLCH: ${res.css.oklch}`);
      console.log(`  Lab:   L=${res.lab.L} a=${res.lab.a} b=${res.lab.b}`);
      console.log(`  CMYK:  ${res.cmyk.c}% ${res.cmyk.m}% ${res.cmyk.y}% ${res.cmyk.k}%`);
    }
  } else if (cmd === 'export') {
    const raw = pos[1];
    if (!raw) throw new Error('Missing comma-separated hex list.');
    const list = raw.split(',').map((s) => s.trim()).filter(Boolean);
    const format = getFlag('format', 'css');
    const prefix = getFlag('prefix', 'palette');
    const locale = getFlag('locale', '');
    const names = locale ? namePalette(list, { locale }).map((r) => r.name) : [];
    process.stdout.write(exportPalette(list, { format, prefix, names }));
  } else {
    throw new Error(`Unknown command: "${cmd}". Run with --help for usage.`);
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}

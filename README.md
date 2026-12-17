<div align="center">

<a href="https://colorwander.app/">
  <img src="assets/icon-256.png" alt="ColorWander App Icon" width="92" height="92" />
</a>

# ColorWander (朝色夕拾)

**Turn any photo into a color card on iPhone & iPad — plus our open-source zero-dependency perceptual color science toolkit, 989-color multi-culture traditional color datasets, CLI, and pure-frontend web tools.**

<p>
  <strong>English</strong> · <a href="./README.zh-CN.md">简体中文</a>
</p>

<p>
  <a href="https://apps.apple.com/app/id6765602238">
    <img src="https://img.shields.io/badge/App%20Store-Free%20Download-1A1A1A?style=for-the-badge&logo=apple&logoColor=white" alt="Download ColorWander on the App Store" />
  </a>
  <a href="https://colorwander.app/">
    <img src="https://img.shields.io/badge/Website-colorwander.app-5C6E8A?style=for-the-badge&logo=safari&logoColor=white" alt="ColorWander Official Website" />
  </a>
  <a href="https://bryant24hao.github.io/colorwander/tools/">
    <img src="https://img.shields.io/badge/Live%20Demo-Interactive%20Workbench-F4B89D?style=for-the-badge&logo=googlechrome&logoColor=1A1A1A" alt="Try ColorWander Open Web Tools Live" />
  </a>
</p>

<p>
  <a href="https://www.npmjs.com/package/colorwander-colors">
    <img src="https://img.shields.io/npm/v/colorwander-colors?style=flat-square&color=CB3837&logo=npm" alt="npm version" />
  </a>
  <a href="https://github.com/bryant24hao/colorwander/actions/workflows/ci.yml">
    <img src="https://github.com/bryant24hao/colorwander/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
  </a>
  <img src="https://img.shields.io/badge/Dependencies-0-2E7D32?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Traditional%20Colors-588%20ZH%20%7C%20250%20JA%20%7C%20151%20EN-5C6E8A?style=flat-square" alt="989 Traditional & Named Colors" />
  <img src="https://img.shields.io/badge/App%20Store-4.9%E2%98%85%20(435%20ratings)-F4B89D?style=flat-square&labelColor=1A1A1A" alt="App Store Rating 4.9" />
  <img src="https://img.shields.io/badge/Downloads-30%2C000%2B-1A1A1A?style=flat-square&color=5C6E8A" alt="30,000+ Downloads" />
  <img src="https://img.shields.io/badge/License-MIT-1A1A1A?style=flat-square" alt="MIT License" />
</p>

<br />

<a href="https://colorwander.app/">
  <img src="assets/og-image.jpg" alt="ColorWander — Photos as color cards on iPhone and iPad" width="840" />
</a>

</div>

---

> **About this repository & entity note:** This is the official GitHub home of **ColorWander** (Chinese name: **朝色夕拾**, website: [colorwander.app](https://colorwander.app/), App Store: [`id6765602238`](https://apps.apple.com/app/id6765602238)), an independent iPhone & iPad photo color-card app by [Zhenghao Chen (Bryant)](https://github.com/bryant24hao). Alongside official product docs, changelogs, and feedback tracking, this repo open-sources ColorWander's **battle-tested color science engine**, **multi-culture traditional color datasets**, **CLI**, and **pure-frontend browser tools** under the MIT license.
>
> *Disambiguation: ColorWander (colorwander.app) is unrelated to generative-art repositories (`color-wander`), paint brands, or children's coloring products with similar names.*

---

## Open-Source Color Science Toolkit (`colorwander-colors`)

Production color algorithms extracted directly from ColorWander iOS (30,000+ downloads), ported to **zero-dependency ES Modules** with full **TypeScript declarations** (`types/index.d.ts`) — works identically in **Node.js, Browsers, Deno, Bun, and Edge workers**.

### What's Inside

| Module | What Makes It Different |
|---|---|
| **CIEDE2000 Traditional Color Naming** (`src/naming.js`) | Full Sharma (2005) **CIEDE2000** + **Neutral-First Tone Gate** (stops desaturated gray/taupe from wrongly matching vivid names like `竹青`) + **Whole-Palette Confidence Deduplication** (no duplicate labels across a 6-color palette) + **3-axis Lab descriptive fallback** in `zh-Hans`, `zh-Hant`, `ja`, and `en`. |
| **OKLab 3-Layer Photo Palette Extractor** (`src/extract.js`) | Not naive RGB k-means: HSV vividness bucketing → OKLab perceptual separation (`dominant` / `accent` / `neutral` / `shade`) with Itten hue+chroma contrast, Albers adjacent-lightness separation, and a lightness-gap synthesizer so even monochrome images yield 6 distinct colors. Also includes weighted perceptual `kmeans`. |
| **989 Multi-Culture Named Colors** (`data/`) | **588 Chinese Traditional Colors** (Simplified + verified Traditional + Pinyin + historical descriptions), **250 Japanese Nippon Colors** (Kanji + Romaji + CMYK), **151 English Named Colors**, **48 Color Walk Wheel colors × 12 languages**, and **13 curated photo palettes** — precomputed in HEX, RGB, HSL, CIELAB, OKLCH & CMYK, plus drop-in **CSS Variables, Tailwind, and CSV** exports! |
| **Color Spaces, WCAG & OKLCH Scales** (`src/spaces.js`, `src/distance.js`, `src/harmony.js`) | `sRGB` ↔ `HEX` ↔ `HSL` ↔ `HSB` ↔ `CIELAB` ↔ `OKLab` ↔ `OKLCH` (with exact binary-search chroma gamut mapping) ↔ `CMYK`; WCAG 2.1 contrast & ColorWander's white-first accessible swatch ink (fixes white-on-yellow); 6 classical harmonies; Tailwind-style **OKLCH 50–950 tonal scales**; **JSON / CSS / Tailwind / SCSS / SVG** exporters. |
| **Zero-Dependency CLI** (`bin/colorwander-colors.mjs`) | Truecolor terminal swatches for `name`, `palette`, `nearest`, `search`, `harmony`, `scale`, `contrast`, `convert`, and `export` (`--json` supported). |
| **3 Zero-Build Browser Tools** (`tools/`) | Pure HTML/CSS/ESM **Palette Studio** (photo → traditional color card), **Traditional Color Atlas** (browse & CIEDE2000 match 989 colors), and **Color Walk Wheel (午后颜色转盘)**. |

### Quick Start (JavaScript / TypeScript)

```bash
npm install colorwander-colors
```

```js
import {
  nameColor,
  namePalette,
  nearestColors,
  extractPaletteFromPixels,
  generateTonalScale,
  getHarmonies,
  wcagAudit,
  swatchInk,
  exportPalette,
} from 'colorwander-colors';

// 1. Perceptual CIEDE2000 color naming with neutral-tone guard (zh-Hans / zh-Hant / ja / en)
nameColor('#826F6A', { locale: 'zh-Hans' });
// → { input: '#826F6A', name: '灰褐', romanization: 'huī hè', deltaE: 9.35, isFallback: false }

nameColor('#5C6E8A', { locale: 'zh-Hant' });
// → { input: '#5C6E8A', name: '藏藍', romanization: 'cáng lán', deltaE: 8.57, isFallback: false }

// 2. Whole-palette naming with confidence-ordered deduplication (zero duplicate names!)
namePalette(['#0D0806', '#826F6A', '#A08172', '#F09C57', '#C59573', '#D36D42'], {
  locale: 'zh-Hans',
});
// → 漆黑 · 灰褐 · 驼色 · 黄丹 · 黄栌 · 妃红

// 3. Nearest Japanese Nippon Colors from the 250-color extended encyclopedia
nearestColors('#DC9FB4', { locale: 'ja', preset: 'extended', limit: 3 });
// → [{ name: '撫子', romanization: 'nadeshiko', hex: '#DC9FB4', deltaE: 0 }, ...]

// 4. OKLCH 50–950 tonal scale, harmonies, WCAG audit & drop-in export
const scale = generateTonalScale('#5C6E8A');
const audit = wcagAudit('#1A1A1A', '#F0EEE9'); // { ratio: 15.01, level: 'AAA', ... }
const css = exportPalette(['#F0EEE9', '#1A1A1A', '#F4B89D', '#5C6E8A'], { format: 'css', prefix: 'cw' });
```

### CLI Examples

```bash
npx colorwander-colors name "#5C6E8A" --locale zh-Hans
npx colorwander-colors palette "#0D0806,#826F6A,#A08172,#F09C57,#C59573,#D36D42" --locale ja
npx colorwander-colors nearest "#F4B89D" --locale zh-Hans --limit 5
npx colorwander-colors search "天青" --locale zh-Hans
npx colorwander-colors scale "#5C6E8A"
npx colorwander-colors contrast "#1A1A1A" "#F0EEE9"
npx colorwander-colors export "#F0EEE9,#1A1A1A,#F4B89D,#5C6E8A" --format tailwind
```

### Try the 3 Pure-Frontend Web Tools Live (or Run Locally)

**Live Online Demo (GitHub Pages):** https://bryant24hao.github.io/colorwander/tools/

- **Palette Studio:** [Live Demo](https://bryant24hao.github.io/colorwander/tools/palette-studio/) · [`source`](./tools/palette-studio/index.html) — Photo → OKLab 3-layer / k-means → CIEDE2000 Chinese/Japanese/English naming → Harmonies, OKLCH 50–950 scale, CSS / Tailwind / SVG / PNG card export
- **Traditional Color Atlas:** [Live Demo](https://bryant24hao.github.io/colorwander/tools/traditional-colors/) · [`source`](./tools/traditional-colors/index.html) — Interactive search & CIEDE2000 HEX matcher across all 989 colors
- **Color Walk Wheel (午后颜色转盘):** [Live Demo](https://bryant24hao.github.io/colorwander/tools/color-wheel/) · [`source`](./tools/color-wheel/index.html) — Interactive Canvas wheel (4 palettes × 12 languages) with PNG keepsake export

```bash
# Or serve the repo root locally with any static HTTP server (zero build, zero npm install)
npx serve .
# Open http://localhost:3000/tools/
```

### Drop-in Datasets & Exports (`data/`)

- **JSON:** [`data/colors-zh.json`](./data/colors-zh.json) (588) · [`data/colors-ja.json`](./data/colors-ja.json) (250) · [`data/colors-en.json`](./data/colors-en.json) (151) · [`data/curated/`](./data/curated/) · [`data/color-wheel.json`](./data/color-wheel.json) (48 × 12 langs) · [`data/palettes.json`](./data/palettes.json)
- **CSS Variables:** [`colors-zh.css`](./data/exports/colors-zh.css) · [`colors-ja.css`](./data/exports/colors-ja.css) · [`colors-en.css`](./data/exports/colors-en.css)
- **Tailwind Theme:** [`tailwind-colors.json`](./data/exports/tailwind-colors.json)
- **CSV (Figma / Notion / Python / R):** [`colors-zh.csv`](./data/exports/colors-zh.csv) · [`colors-ja.csv`](./data/exports/colors-ja.csv) · [`colors-en.csv`](./data/exports/colors-en.csv)

Run tests anytime with Node 18+:

```bash
npm test
```

---

## The ColorWander iOS & iPadOS App

Looking for the full photo color-card experience on iPhone & iPad? **ColorWander (朝色夕拾)** turns everyday photos into aesthetic keepsakes completely on-device — no account, no ads.

<table>
  <tr>
    <td align="center"><img src="assets/screens/en/01.webp" alt="Turn a photo into a color card" width="160" /><br /><sub><b>Photo → Color Card</b></sub></td>
    <td align="center"><img src="assets/screens/en/02.webp" alt="One photo, 28+ keepsake layouts" width="160" /><br /><sub><b>28+ Layouts</b></sub></td>
    <td align="center"><img src="assets/screens/en/03.webp" alt="Turn your journey into a ticket" width="160" /><br /><sub><b>Travel Tickets</b></sub></td>
    <td align="center"><img src="assets/screens/en/06.webp" alt="Literary mode matched to the hour" width="160" /><br /><sub><b>Literary Mode</b></sub></td>
    <td align="center"><img src="assets/screens/en/08.webp" alt="Re-editable gallery sorted by color" width="160" /><br /><sub><b>Color Gallery</b></sub></td>
  </tr>
</table>

- **28+ Handcrafted Layouts** — Color blocks, gradients, editorial posters, text wallpapers, two-sided postcards, tickets, receipts, travel tags, stamps, Polaroids, 35mm film, calendars, glass & traditional heritage palettes, perler beads, plus **v1.6.x**: **One word** (text behind subject + 3D/Echo/Glitch), **Border**, **Cutout / Print / Offset**, **Airplane window**, and **Stamp peel**. → [Full Layout Catalog](./docs/layouts.md)
- **Literary Mode & Auto Captions** — EXIF location & timestamp auto-fill, or **4,200+ curated public-domain literary lines** matched to the hour the photo was taken.
- **39 Curated Typefaces** — Including LXGW WenKai, Source Han Serif, and Smiley Sans with CJK, Vietnamese, and Thai support.
- **Live Photo, Transparent PNG & 4K Lossless Export** — Free 2K JPEG, Live Photo cards (original audio kept), and transparent PNG stickers; Pro adds 4K JPEG and lossless PNG up to 6144 px.
- **Native iPad & 12 Languages** — Two-column landscape iPad editor, Split View, Stage Manager, drag-and-drop, and 100% offline privacy.

---

## Hosted Free Web Tools on colorwander.app

| Tool | Description | Live URL |
|---|---|---|
| **Color Palette from Photo** | Extract a photo's color palette & HEX codes in seconds | [colorwander.app/tools/palette-from-photo](https://colorwander.app/tools/palette-from-photo) |
| **Photo to Yarn Palette** | Match photo colors to real knitting yarns (Cascade 220, DROPS, Rauma) | [colorwander.app/tools/photo-to-yarn-palette/](https://colorwander.app/tools/photo-to-yarn-palette/) |
| **Color Card Maker** | Create a minimalist color card directly in your browser | [colorwander.app/tools/color-card-maker](https://colorwander.app/tools/color-card-maker) |
| **Color Harmony Generator** | Complementary, analogous, triadic, tetradic & monochrome schemes | [colorwander.app/tools/color-harmony](https://colorwander.app/tools/color-harmony) |
| **Color Wheel Spinner** | Spin a random color wheel for today's Color Walk | [colorwander.app/tools/color-wheel](https://colorwander.app/tools/color-wheel) |

---

## Docs, Feedback & Official Links

- **Repository Docs:** [Layouts](./docs/layouts.md) · [Web Tools](./docs/web-tools.md) · [FAQ](./docs/faq.md) · [Brand Kit](./docs/brand-kit.md) · [Changelog (v1.0–v1.6.2)](./CHANGELOG.md) · [Datasets](./data/README.md) · [Third-Party Notices](./THIRD_PARTY_NOTICES.md)
- **Feedback:** [Report a Bug](https://github.com/bryant24hao/colorwander/issues/new?template=bug_report.md) · [Pitch a Layout (向开发者许愿)](https://github.com/bryant24hao/colorwander/issues/new?template=layout_wish.md) · [Feature / Dataset Request](https://github.com/bryant24hao/colorwander/issues/new?template=feature_request.md) · **bryant@colorwander.app**
- **Official Site & Guides:** [colorwander.app](https://colorwander.app/) · [Manual](https://colorwander.app/docs/) · [Blog](https://colorwander.app/blog/) · [Comparisons](https://colorwander.app/vs/) · [Privacy](https://colorwander.app/privacy) · [Terms](https://colorwander.app/terms)
- **Social:** [App Store](https://apps.apple.com/app/id6765602238) · [Instagram](https://www.instagram.com/colorwander.app/) · [Threads](https://www.threads.com/@colorwander.app) · [X](https://x.com/bryantChenzh) · [小红书](https://www.xiaohongshu.com/user/profile/5eb18e9b0000000001004cea) · [抖音](https://www.douyin.com/user/MS4wLjABAAAAySuys0NeOHWAfIcQQsaX4DbqtGOugfCOQAOpGanSzHouVj8Y9Mwunr3zIHpz8k-f)

<div align="center">
  <br />
  <sub>Made with ♥︎ by <a href="https://github.com/bryant24hao">Zhenghao Chen (Bryant)</a> · If ColorWander or these open color tools help your project, consider giving it a ⭐!</sub>
</div>

# Pure-Frontend Open Web Tools (Zero Build · Zero Dependencies)

Three standalone, browser-native color tools powered directly by [`src/`](../src/index.js) and [`data/`](../data/). No bundler, no frameworks, no tracking, and photos never leave your device.

## Live Online Demo & Included Open-Source Tools

**Live Workbench (GitHub Pages):** https://bryant24hao.github.io/colorwander/tools/

| Tool | Live Demo | Source | What it does |
|---|---|---|---|
| **Open Web Workbench** | [Open Live →](https://bryant24hao.github.io/colorwander/tools/) | [`tools/index.html`](./index.html) | Landing launcher for all 3 browser tools |
| **Palette Studio** | [Open Live →](https://bryant24hao.github.io/colorwander/tools/palette-studio/) | [`tools/palette-studio/index.html`](./palette-studio/index.html) | Drop any photo → extract 4–8 colors (OKLab 3-layer or k-means) → CIEDE2000 naming in 简体中文 / 繁體中文 / 日本語 / English → harmonies & OKLCH 50–950 scale → export CSS / Tailwind / SCSS / JSON / SVG / PNG card |
| **Traditional Color Atlas** | [Open Live →](https://bryant24hao.github.io/colorwander/tools/traditional-colors/) | [`tools/traditional-colors/index.html`](./traditional-colors/index.html) | Browse & search 588 Chinese + 250 Japanese + 151 English colors, live CIEDE2000 HEX matcher, WCAG AA/AAA audit, OKLCH/Lab/CMYK inspector |
| **Color Walk Wheel (午后颜色转盘)** | [Open Live →](https://bryant24hao.github.io/colorwander/tools/color-wheel/) | [`tools/color-wheel/index.html`](./color-wheel/index.html) | Interactive Canvas color wheel with 4 palettes (Dopamine, Morandi, Seasons, Macaron), multi-language support, deep-link URLs, and downloadable PNG keepsake card |

## Run Locally (Zero Install)

Serve the repository root with any static HTTP server (needed for native ES Module imports):

```bash
npx serve .
# or with Python:
python3 -m http.server 8000
```

Then open `http://localhost:8000/tools/` in your browser.

---

## Live Hosted Tools on colorwander.app

Want to try all five hosted tools online right now?
- [Color Palette from Photo](https://colorwander.app/tools/palette-from-photo) · [Photo to Yarn Palette](https://colorwander.app/tools/photo-to-yarn-palette/) · [Color Card Maker](https://colorwander.app/tools/color-card-maker) · [Color Harmony Generator](https://colorwander.app/tools/color-harmony) · [Color Wheel Spinner](https://colorwander.app/tools/color-wheel)

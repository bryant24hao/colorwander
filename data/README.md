# Open Color Datasets (989 Named Colors + 48 Wheel Colors + 13 Photo Palettes)

Structured, MIT-licensed color datasets maintained by **ColorWander (朝色夕拾)** — precomputed across **HEX, sRGB, HSL, CIELAB (D65), OKLCH, and CMYK**, with ready-to-import exports for **CSS Variables, Tailwind CSS, and CSV**.

---

## Dataset Inventory

| File | Entries | Description |
|---|---:|---|
| [`colors-zh.json`](./colors-zh.json) | **588** | Complete Chinese Traditional Colors (中国传统色) — Simplified (`name`), verified Traditional (`nameHant`), Pinyin, historical descriptions (`description`), and color families (`family`) |
| [`colors-ja.json`](./colors-ja.json) | **250** | Complete Japanese Traditional Colors (日本の伝統色 / Nippon Colors) — Kanji/Kana (`name`), Romaji, official CMYK, HEX, Lab, OKLCH |
| [`colors-en.json`](./colors-en.json) | **151** | English Named Colors — W3C CSS Color Module Level 4 + curated extensions |
| [`curated/colors-zh.json`](./curated/colors-zh.json) | **81** | ColorWander iOS curated Chinese naming set (tuned for CIEDE2000 photo cards) |
| [`curated/colors-ja.json`](./curated/colors-ja.json) | **71** | ColorWander iOS curated Japanese naming set |
| [`curated/colors-en.json`](./curated/colors-en.json) | **151** | ColorWander iOS English naming set |
| [`color-wheel.json`](./color-wheel.json) | **48 × 12 langs** | 4 curated Color Walk wheel palettes (Dopamine, Morandi, Seasons, Macaron) with poetic captions & outing prompts in 12 languages |
| [`palettes.json`](./palettes.json) | **13 × 6** | Curated real-world travel & everyday photography palettes from [colorwander.app/palettes](https://colorwander.app/palettes/) |

---

## Drop-in Multi-Format Exports (`data/exports/`)

- **CSS Custom Properties:** [`colors-zh.css`](./exports/colors-zh.css) · [`colors-ja.css`](./exports/colors-ja.css) · [`colors-en.css`](./exports/colors-en.css)
- **Tailwind CSS Theme Config:** [`tailwind-colors.json`](./exports/tailwind-colors.json)
- **CSV (Figma / Notion / Excel / Python / R):** [`colors-zh.csv`](./exports/colors-zh.csv) · [`colors-ja.csv`](./exports/colors-ja.csv) · [`colors-en.csv`](./exports/colors-en.csv)

## Schema Example (`colors-zh.json`)

```json
{
  "slug": "ding-xiang-se",
  "name": "丁香色",
  "nameHant": "丁香色",
  "pinyin": "dīng xiāng sè",
  "hex": "#CCA4E3",
  "rgb": [204, 164, 227],
  "hsl": [278.1, 53.85, 76.67],
  "lab": [72.64, 24.47, -26.82],
  "oklch": [0.7689, 0.1056, 307.98],
  "cmyk": [10, 28, 0, 11]
}
```

## License & Upstream Attributions

All files in `data/` are MIT-licensed. Upstream MIT attributions for the 526 Zhongguose entries, classical descriptions, and 250 Nippon Colors are documented in [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md).

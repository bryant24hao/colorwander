# Third-Party Notices & Dataset Attributions

ColorWander's open color datasets in `data/` combine ColorWander's original curated lists with permissively licensed (MIT) open-source traditional color reference compilations. Full credit and copyright notices for upstream MIT datasets are preserved below.

---

## 1. Chinese Traditional Colors (526 Zhongguose entries in `data/colors-zh.json`)

- **Upstream project:** [joway/color-cn](https://github.com/joway/color-cn)
- **License:** MIT License
- **Copyright:** Copyright (c) 2018 Joway Wang

## 2. Chinese Traditional Color Families & Descriptions (`family` / `description` enrichment in `data/colors-zh.json`)

- **Upstream project:** [zerosoul/chinese-colors](https://github.com/zerosoul/chinese-colors)
- **License:** MIT License
- **Copyright:** Copyright (c) 2019 Tristan Yang

## 3. Japanese Traditional Colors (250 Nippon Colors in `data/colors-ja.json`)

- **Upstream project:** [broccolii/NipponColors](https://github.com/broccolii/NipponColors)
- **License:** MIT License
- **Copyright:** Copyright (c) 2015 Jingpeng Wu

---

## Original ColorWander Code & Assets

All algorithms in `src/` (CIEDE2000 perceptual naming with neutral-tone gate and confidence-ordered palette deduplication, OKLab 3-layer photo palette extraction, white-first WCAG swatch ink selection, OKLCH tonal scale generator), the CLI in `bin/`, the interactive web tools in `tools/`, `data/curated/`, `data/palettes.json`, and `data/color-wheel.json` are original works by Zhenghao Chen (ColorWander, https://colorwander.app), released under the MIT License (see [`LICENSE`](./LICENSE)).

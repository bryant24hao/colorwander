<div align="center">

<a href="https://colorwander.app/zh/">
  <img src="assets/icon-256.png" alt="ColorWander 朝色夕拾 App 图标" width="92" height="92" />
</a>

# ColorWander（朝色夕拾）

**照片，即色卡。iPhone / iPad 独立色彩卡片 App — 同时开源我们的零依赖感知色彩科学库、989 色中日英传统色数据集、CLI 与 3 款纯前端网页工具。**

<p>
  <a href="./README.md">English</a> · <strong>简体中文</strong>
</p>

<p>
  <a href="https://apps.apple.com/app/id6765602238">
    <img src="https://img.shields.io/badge/App%20Store-%E5%85%8D%E8%B4%B9%E4%B8%8B%E8%BD%BD-1A1A1A?style=for-the-badge&logo=apple&logoColor=white" alt="在 App Store 免费下载 ColorWander 朝色夕拾" />
  </a>
  <a href="https://colorwander.app/zh/">
    <img src="https://img.shields.io/badge/%E5%AE%98%E7%BD%91-colorwander.app-5C6E8A?style=for-the-badge&logo=safari&logoColor=white" alt="ColorWander 中文官网" />
  </a>
  <a href="https://bryant24hao.github.io/colorwander/tools/">
    <img src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%20Demo-3%20%E6%AC%BE%E5%BC%80%E6%BA%90%E4%BA%A4%E4%BA%92%E5%B7%A5%E5%85%B7-F4B89D?style=for-the-badge&logo=googlechrome&logoColor=1A1A1A" alt="在线体验 ColorWander 开源网页工具" />
  </a>
</p>

<p>
  <a href="https://www.npmjs.com/package/colorwander-colors">
    <img src="https://img.shields.io/npm/v/colorwander-colors?style=flat-square&color=CB3837&logo=npm" alt="npm 版本" />
  </a>
  <a href="https://github.com/bryant24hao/colorwander/actions/workflows/ci.yml">
    <img src="https://github.com/bryant24hao/colorwander/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
  </a>
  <img src="https://img.shields.io/badge/%E4%BE%9D%E8%B5%96-0%20%E4%BE%9D%E8%B5%96-2E7D32?style=flat-square" alt="零依赖" />
  <img src="https://img.shields.io/badge/%E4%BC%A0%E7%BB%9F%E8%89%B2%E5%BA%93-588%20%E4%B8%AD%E5%9B%BD%E8%89%B2%20%7C%20250%20%E6%97%A5%E6%9C%AC%E8%89%B2%20%7C%20151%20%E8%8B%B1%E6%96%87%E8%89%B2-5C6E8A?style=flat-square" alt="989 中日英色库" />
  <img src="https://img.shields.io/badge/App%20Store-4.9%E2%98%85%20(435%20%E6%9D%A1%E8%AF%84%E5%88%86)-F4B89D?style=flat-square&labelColor=1A1A1A" alt="App Store 评分 4.9" />
  <img src="https://img.shields.io/badge/%E4%B8%8B%E8%BD%BD%E9%87%8F-30%2C000%2B-1A1A1A?style=flat-square&color=5C6E8A" alt="超过 30,000 次下载" />
  <img src="https://img.shields.io/badge/License-MIT-1A1A1A?style=flat-square" alt="MIT 开源协议" />
</p>

<br />

<a href="https://colorwander.app/zh/">
  <img src="assets/og-image-zh-hans.jpg" alt="ColorWander 朝色夕拾 — 照片即色卡" width="840" />
</a>

</div>

---

> **官方说明与实体消歧：** 本仓库是独立 iPhone / iPad 照片色卡 App **ColorWander（朝色夕拾）** 的官方 GitHub 主页（官网：[colorwander.app/zh/](https://colorwander.app/zh/)，App Store：[`id6765602238`](https://apps.apple.com/app/id6765602238)），由独立开发者 [陈正豪（Bryant）](https://github.com/bryant24hao) 打造。除产品文档、完整更新日志与公开反馈/许愿通道外，本仓库以 MIT 协议开源了 ColorWander 生产级**感知色彩科学引擎**、**中日英传统色数据集**、**CLI 命令行工具**以及 **3 款零构建纯前端网页工具**。
>
> *说明：ColorWander（朝色夕拾）与同名开源生成艺术项目（`color-wander`）或海外颜料/涂色品牌无任何关联。*

---

## 开源色彩科学工具箱（`colorwander-colors`）

直接提炼自 ColorWander iOS 线上版本（30,000+ 下载验证）的核心色彩算法，以**零依赖 ES Modules** + 完整 **TypeScript 类型声明**（`types/index.d.ts`）开源，可在 **Node.js、浏览器、Deno、Bun 与 Edge** 环境开箱即用。

### 核心能力一览

| 模块 | 解决什么痛点 / 差异化亮点 |
|---|---|
| **CIEDE2000 感知传统色命名引擎** (`src/naming.js`) | 完整实现 Sharma (2005) **CIEDE2000** + **低饱和中性色门控**（杜绝灰褐色被误判成「竹青」、蓝灰被归到紫色）+ **整组色板按置信度去重**（6 色色卡绝不重复出两个「驼色」）+ **三轴 Lab 自然语言兜底**（支持 `zh-Hans` 简中、`zh-Hant` 繁中、`ja` 日文、`en` 英文）。 |
| **OKLab 三层照片主色提取器** (`src/extract.js`) | 不只是普通 RGB k-means：HSV 鲜艳度分桶 → OKLab 感知空间分层挑选（`dominant` 主色 / `accent` 点缀色 / `neutral` 倾向中性灰 / `shade` 补位色），融合伊顿色相+纯度对比、阿尔伯斯相邻明度隔离，以及单色调照片的**明度空档合成器**（确保纯色照片也能生成 6 个有层次的配色）。同时内置加权感知 `kmeans`。 |
| **989 色中日英传统色数据集** (`data/`) | **588 个中国传统色**（简体 + 校对繁体 + 拼音 + 传统典故描述）、**250 个日本传统色（Nippon Colors）**（汉字 + 罗马音 + CMYK）、**151 个英文色名**、**48 色 × 12 语言 Color Walk 转盘色库**、**13 组实拍照片配色**——预计算 HEX / RGB / HSL / CIELAB / OKLCH / CMYK，并提供开箱即用的 **CSS Variables、Tailwind、CSV** 导出！ |
| **色彩空间、WCAG 与 OKLCH 色阶** (`src/spaces.js`, `src/distance.js`, `src/harmony.js`) | 全套 `sRGB` / `HEX` / `HSL` / `HSB` / `CIELAB` / `OKLab` / `OKLCH`（带二分法色度色域裁剪）/ `CMYK` 转换；WCAG 2.1 对比度审计与白字优先标签墨色算法（自动规避黄底白字反模式）；6 种经典配色方案；Tailwind 风格 **OKLCH 50–950 感知色阶**；一键导出 **JSON / CSS / Tailwind / SCSS / SVG**。 |
| **零依赖命令行工具** (`bin/colorwander-colors.mjs`) | 支持终端 24 位真彩色色块预览：`name` / `palette` / `nearest` / `search` / `harmony` / `scale` / `contrast` / `convert` / `export`（全部支持 `--json`）。 |
| **3 款零构建纯前端网页工具** (`tools/`) | 原生 HTML/CSS/ESM 实现的 **Palette Studio**（照片取色 + 传统色命名 + 导出色卡）、**Traditional Color Atlas**（989 色图鉴与 CIEDE2000 检索）、**午后颜色转盘**（12 语言 Canvas 转盘）。 |

### 代码快速上手（JS / TS）

```bash
npm install colorwander-colors
```

```js
import {
  nameColor,
  namePalette,
  nearestColors,
  generateTonalScale,
  wcagAudit,
  exportPalette,
} from 'colorwander-colors';

// 1. CIEDE2000 感知匹配中国传统色（带低饱和防误判门控）
nameColor('#826F6A', { locale: 'zh-Hans' });
// → { input: '#826F6A', name: '灰褐', romanization: 'huī hè', deltaE: 9.35, isFallback: false }

nameColor('#5C6E8A', { locale: 'zh-Hant' });
// → { input: '#5C6E8A', name: '藏藍', romanization: 'cáng lán', deltaE: 8.57, isFallback: false }

// 2. 整组色板命名与置信度去重（绝不出现重复色名）
namePalette(['#0D0806', '#826F6A', '#A08172', '#F09C57', '#C59573', '#D36D42'], {
  locale: 'zh-Hans',
});
// → 漆黑 · 灰褐 · 驼色 · 黄丹 · 黄栌 · 妃红

// 3. 在 250 色日本传统色全集中查找最接近色
nearestColors('#DC9FB4', { locale: 'ja', preset: 'extended', limit: 3 });
// → [{ name: '撫子', romanization: 'nadeshiko', hex: '#DC9FB4', deltaE: 0 }, ...]

// 4. 生成 OKLCH 50–950 色阶、WCAG 对比度审计与 CSS 导出
const scale = generateTonalScale('#5C6E8A');
const audit = wcagAudit('#1A1A1A', '#F0EEE9'); // { ratio: 15.01, level: 'AAA', ... }
const css = exportPalette(['#F0EEE9', '#1A1A1A', '#F4B89D', '#5C6E8A'], { format: 'css', prefix: 'cw' });
```

### CLI 命令行示例

```bash
npx colorwander-colors name "#5C6E8A" --locale zh-Hans
npx colorwander-colors palette "#0D0806,#826F6A,#A08172,#F09C57,#C59573,#D36D42" --locale ja
npx colorwander-colors nearest "#F4B89D" --locale zh-Hans --limit 5
npx colorwander-colors search "天青" --locale zh-Hans
npx colorwander-colors scale "#5C6E8A"
npx colorwander-colors contrast "#1A1A1A" "#F0EEE9"
npx colorwander-colors export "#F0EEE9,#1A1A1A,#F4B89D,#5C6E8A" --format tailwind
```

### 在线体验 3 款纯前端开源工具（也支持本地零构建运行）

**在线体验（GitHub Pages）：** https://bryant24hao.github.io/colorwander/tools/

- **Palette Studio（照片取色与传统色命名）**：[在线体验](https://bryant24hao.github.io/colorwander/tools/palette-studio/) · [`源码`](./tools/palette-studio/index.html)
- **Traditional Color Atlas（989 色中日英传统色图鉴）**：[在线体验](https://bryant24hao.github.io/colorwander/tools/traditional-colors/) · [`源码`](./tools/traditional-colors/index.html)
- **午后颜色转盘（Color Walk Wheel）**：[在线体验](https://bryant24hao.github.io/colorwander/tools/color-wheel/) · [`源码`](./tools/color-wheel/index.html)

```bash
# 或直接在本地启动任意静态服务器（无需打包、零安装）
npx serve .
# 浏览器打开 http://localhost:3000/tools/
```

### 开箱即用的数据集与多格式导出（`data/`）

- **JSON 原始数据**：[`colors-zh.json`](./data/colors-zh.json)（588 色）· [`colors-ja.json`](./data/colors-ja.json)（250 色）· [`colors-en.json`](./data/colors-en.json)（151 色）· [`curated/`](./data/curated/)（App 精选集）· [`color-wheel.json`](./data/color-wheel.json)（48 色 × 12 语言）· [`palettes.json`](./data/palettes.json)
- **CSS 变量**：[`colors-zh.css`](./data/exports/colors-zh.css) · [`colors-ja.css`](./data/exports/colors-ja.css) · [`colors-en.css`](./data/exports/colors-en.css)
- **Tailwind 主题配置**：[`tailwind-colors.json`](./data/exports/tailwind-colors.json)
- **CSV（Figma / Notion / Excel / Python）**：[`colors-zh.csv`](./data/exports/colors-zh.csv) · [`colors-ja.csv`](./data/exports/colors-ja.csv) · [`colors-en.csv`](./data/exports/colors-en.csv)

运行单元测试（Node 18+，零依赖）：

```bash
npm test
```

---

## ColorWander（朝色夕拾）iPhone & iPad App

如果你想在手机和 iPad 上直接体验完整的照片色卡创作，欢迎在 [App Store 免费下载 ColorWander（朝色夕拾）](https://apps.apple.com/app/id6765602238)——免登录、无广告、照片 100% 本机处理：

<table>
  <tr>
    <td align="center"><img src="assets/screens/zh/01.webp" alt="把照片做成一张色彩卡片" width="160" /><br /><sub><b>照片 → 色卡</b></sub></td>
    <td align="center"><img src="assets/screens/zh/02.webp" alt="28+ 款设计布局随心选择" width="160" /><br /><sub><b>28+ 款布局</b></sub></td>
    <td align="center"><img src="assets/screens/zh/03.webp" alt="把旅途做成一张票根" width="160" /><br /><sub><b>旅途票根</b></sub></td>
    <td align="center"><img src="assets/screens/zh/06.webp" alt="文学模式匹配拍摄时辰" width="160" /><br /><sub><b>文学模式</b></sub></td>
    <td align="center"><img src="assets/screens/zh/08.webp" alt="按颜色位置时间检索作品库" width="160" /><br /><sub><b>作品库收藏</b></sub></td>
  </tr>
</table>

- **28+ 款精心打磨的布局**：色块与渐变、杂志海报、横竖排文字壁纸、双面明信片、票根、小票、旅行吊牌、邮票、拍立得、35mm 胶卷、日历、玻璃色卡、国风传统色卡、拼豆；并在 **v1.6.x** 新增**单字句号（人像后置文字 + 3D/残影/故障特效）、留白边框、剪影/网点/错版套印、飞机舷窗、撕邮票**。→ [完整布局图鉴](./docs/layouts.md)
- **拍摄地名时间 & 文学模式**：自动读取照片 EXIF 地点与时间，也可一键切换 **4,200+ 条精选公版文学语料**匹配拍摄时辰。
- **39 款精选字体**：覆盖霞鹜文楷、思源宋体、得意黑、昭源环方等简繁中日韩及东南亚语种字形。
- **实况照片、透明背景与 4K 无损导出**：2K JPEG、保留原声的 Live Photo 卡片及票根/小票/旅行吊牌/主体贴纸透明 PNG 免费导出；Pro 解锁 4K 与最高 6144 px 无损 PNG（支持一次买断永久版）。
- **原生 iPad 体验 & 12 种语言**：支持横屏双栏编辑、拖放、分屏浏览、台前调度与离线使用。

---

## 官网在线免费工具（`colorwander.app`）

| 工具 | 功能简介 | 在线地址 |
|---|---|---|
| **照片取色** | 上传照片，几秒提取主色调与 HEX 色值 | [colorwander.app/zh/tools/palette-from-photo](https://colorwander.app/zh/tools/palette-from-photo) |
| **照片转毛线配色** | 提取颜色并匹配真实毛线色号（Cascade 220、DROPS、Rauma） | [colorwander.app/zh/tools/photo-to-yarn-palette/](https://colorwander.app/zh/tools/photo-to-yarn-palette/) |
| **在线色卡制作** | 在浏览器中一键生成带渐变色带与文字的简洁色卡 | [colorwander.app/zh/tools/color-card-maker](https://colorwander.app/zh/tools/color-card-maker) |
| **配色方案生成器** | 一键生成互补、邻近、三角、分裂互补、四角与单色系方案 | [colorwander.app/zh/tools/color-harmony](https://colorwander.app/zh/tools/color-harmony) |
| **午后颜色转盘** | 随机抽取今天 Color Walk 的主题色与出门任务 | [colorwander.app/zh/tools/color-wheel](https://colorwander.app/zh/tools/color-wheel) |

---

## 文档、反馈与官方链接

- **仓库文档**：[布局图鉴](./docs/layouts.md) · [网页工具](./docs/web-tools.md) · [常见问题](./docs/faq.md) · [品牌素材](./docs/brand-kit.md) · [更新记录 (v1.0–v1.6.2)](./CHANGELOG.md) · [数据集说明](./data/README.md) · [第三方开源致谢](./THIRD_PARTY_NOTICES.md)
- **问题反馈与许愿**：[提交 Bug](https://github.com/bryant24hao/colorwander/issues/new?template=bug_report.md) · [向开发者许愿新布局](https://github.com/bryant24hao/colorwander/issues/new?template=layout_wish.md) · [功能 / 数据集建议](https://github.com/bryant24hao/colorwander/issues/new?template=feature_request.md) · **bryant@colorwander.app**
- **官方入口**：[中文官网](https://colorwander.app/zh/) · [App Store](https://apps.apple.com/app/id6765602238) · [小红书](https://www.xiaohongshu.com/user/profile/5eb18e9b0000000001004cea) · [抖音](https://www.douyin.com/user/MS4wLjABAAAAySuys0NeOHWAfIcQQsaX4DbqtGOugfCOQAOpGanSzHouVj8Y9Mwunr3zIHpz8k-f) · [Instagram](https://www.instagram.com/colorwander.app/) · [Threads](https://www.threads.com/@colorwander.app) · [X](https://x.com/bryantChenzh)

<div align="center">
  <br />
  <sub>Made with ♥︎ by <a href="https://github.com/bryant24hao">陈正豪 (Bryant)</a> · 如果 ColorWander 或这套开源色彩工具对你有帮助，欢迎点一颗 ⭐ Star！</sub>
</div>

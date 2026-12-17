export type ColorLocale = 'zh-Hans' | 'zh-Hant' | 'ja' | 'en';
export type DatasetPreset = 'curated' | 'extended';
export type PaletteLayer = 'dominant' | 'accent' | 'neutral' | 'shade';
export type ExportFormat = 'json' | 'css' | 'tailwind' | 'scss' | 'svg';

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export interface HSB {
  h: number;
  s: number;
  b: number;
}

export interface LabColor {
  L: number;
  a: number;
  b: number;
}

export interface OKLabColor {
  L: number;
  a: number;
  b: number;
}

export interface OKLCHColor {
  L: number;
  C: number;
  h: number;
}

export interface CMYK {
  c: number;
  m: number;
  y: number;
  k: number;
}

export interface ConvertedColor {
  hex: string;
  rgb: RGB;
  hsl: HSL;
  hsb: HSB;
  lab: LabColor;
  oklab: OKLabColor;
  oklch: OKLCHColor;
  cmyk: CMYK;
  css: {
    hex: string;
    rgb: string;
    hsl: string;
    oklch: string;
  };
}

export interface DatasetColorEntry {
  name: string;
  nameHans?: string;
  nameHant?: string;
  hex: string;
  romanization?: string;
  family?: string;
  description?: string;
  lab: LabColor;
}

export interface ColorNameResult {
  input: string;
  name: string;
  matchedHex: string | null;
  romanization?: string;
  description?: string;
  deltaE: number | null;
  threshold?: number | null;
  isFallback: boolean;
  locale: ColorLocale;
  preset: DatasetPreset;
}

export interface NearestColorMatch {
  name: string;
  nameHant?: string;
  hex: string;
  romanization?: string;
  family?: string;
  description?: string;
  deltaE: number;
  locale: ColorLocale;
}

export interface SearchColorHit {
  name: string;
  nameHant?: string;
  hex: string;
  romanization?: string;
  family?: string;
  description?: string;
  locale: ColorLocale;
}

export interface WcagAuditResult {
  ratio: number;
  level: 'AAA' | 'AA' | 'AA-Large' | 'Fail';
  aaNormal: boolean;
  aaLarge: boolean;
  aaaNormal: boolean;
  aaaLarge: boolean;
}

export interface PaletteCandidate {
  hex: string;
  area: number;
}

export interface ExtractedSwatch {
  hex: string;
  layer: PaletteLayer;
  area: number;
}

export interface HarmonySchemes {
  base: string;
  complementary: [string, string];
  analogous: [string, string, string];
  triadic: [string, string, string];
  splitComplementary: [string, string, string];
  tetradic: [string, string, string, string];
  monochrome: [string, string, string, string, string];
}

// Color spaces
export function clamp(v: number, min: number, max: number): number;
export function normalizeHex(hex: string): string;
export function hexToRgb(hex: string): RGB;
export function rgbToHex(rOrObj: RGB | number, g?: number, b?: number): string;
export function srgbToLinear(u: number): number;
export function linearToSrgb(u: number): number;
export function rgbToHsl(rgb: RGB): HSL;
export function hslToRgb(hsl: HSL): RGB;
export function rgbToHsb(rgb: RGB): HSB;
export function hsbToRgb(hsb: HSB): RGB;
export function rgbToLab(rgb: RGB): LabColor;
export function hexToLab(hex: string): LabColor;
export function labToRgb(lab: LabColor): RGB;
export function rgbToOklab(rgb: RGB): OKLabColor;
export function hexToOklab(hex: string): OKLabColor;
export function oklabToRgb(ok: OKLabColor): RGB | null;
export function oklabToHex(ok: OKLabColor): string | null;
export function rgbToOklch(rgb: RGB): OKLCHColor;
export function oklchToRgb(oklch: OKLCHColor): RGB | null;
export function oklchToHex(oklch: OKLCHColor): string | null;
export function rgbToCmyk(rgb: RGB): CMYK;
export function convertColor(hex: string): ConvertedColor;

// Perceptual distance & accessibility
export function ciede2000(p1: LabColor, p2: LabColor): number;
export function deltaE2000(hex1: string, hex2: string): number;
export function deltaE76(p1: LabColor, p2: LabColor): number;
export function deltaEOK(a: OKLabColor | string, b: OKLabColor | string): number;
export function okHueDistance(a: { a: number; b: number }, b: { a: number; b: number }): number;
export function relativeLuminance(color: string | RGB): number;
export function contrastRatio(a: string | RGB, b: string | RGB): number;
export function wcagAudit(fgHex: string, bgHex: string): WcagAuditResult;
export function swatchInk(backgroundHex: string, target?: number): string;
export function recommendedTextColor(background: string | string[], palette?: string[]): string;

// Datasets
export function normalizeLocale(locale?: string): ColorLocale;
export function getColorDataset(options?: {
  locale?: ColorLocale | string;
  preset?: DatasetPreset;
}): DatasetColorEntry[];
export const DATASET_COUNTS: Readonly<{
  curated: Readonly<{ zh: number; ja: number; en: number }>;
  extended: Readonly<{ zh: number; ja: number; en: number }>;
}>;

// Perceptual naming & search
export function neutralToneClass(a: number, b: number): number;
export function classifyLabHueFamily(
  a: number,
  b: number
): 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'purple' | 'pink';
export function descriptiveColorName(lab: LabColor, locale?: ColorLocale | string): string;
export function adaptiveThreshold(lab: LabColor, neighborhoodCount: number): number;
export function nameColor(
  hex: string,
  options?: {
    locale?: ColorLocale | string;
    preset?: DatasetPreset;
    allowFallback?: boolean;
  }
): ColorNameResult;
export function namePalette(
  hexList: string[],
  options?: {
    locale?: ColorLocale | string;
    preset?: DatasetPreset;
  }
): ColorNameResult[];
export function nearestColors(
  hex: string,
  options?: {
    locale?: ColorLocale | string;
    preset?: DatasetPreset;
    limit?: number;
    useNeutralGate?: boolean;
  }
): NearestColorMatch[];
export function searchColors(
  query: string,
  options?: {
    locale?: ColorLocale | 'all' | string;
    preset?: DatasetPreset;
    limit?: number;
  }
): SearchColorHit[];

// Palette extraction
export function bucketizePixels(rgba: Uint8Array | Uint8ClampedArray | number[]): PaletteCandidate[];
export function selectPalette(candidates: PaletteCandidate[], count?: number): ExtractedSwatch[];
export function extractKMeansFromPixels(
  rgba: Uint8Array | Uint8ClampedArray | number[],
  k?: number,
  iterations?: number
): ExtractedSwatch[];
export function extractPaletteFromPixels(
  rgba: Uint8Array | Uint8ClampedArray | number[],
  options?: {
    count?: number;
    algorithm?: 'oklab' | 'kmeans';
  }
): ExtractedSwatch[];
export function extractPaletteFromImage(
  imageSource: HTMLImageElement | HTMLCanvasElement | ImageBitmap,
  options?: {
    count?: number;
    algorithm?: 'oklab' | 'kmeans';
    maxEdge?: number;
  }
): ExtractedSwatch[];

// Harmonies, tonal scale & export
export function getHarmonies(hex: string): HarmonySchemes;
export function generateTonalScale(hex: string): Record<
  '50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900' | '950',
  string
>;
export function exportPalette(
  colors: string[],
  options?: {
    format?: ExportFormat;
    prefix?: string;
    names?: string[];
    title?: string;
  }
): string;

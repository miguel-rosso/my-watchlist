/**
 * Structural design tokens — the non-color parts that don't belong in global.css: per-asset brand
 * gradients, font-file family names, and the type / radius / spacing / layout scale. Values verbatim
 * from design/src/theme/tokens.ts (px === dp; do not rescale). Theme COLORS are MD3 tokens in
 * global.css (read via className or useThemeColors()).
 */

/** Font-file family names (registered 1:1 in app/_layout.tsx via expo-font). */
export const fonts = {
  manrope: {
    regular: 'Manrope-Regular',
    medium: 'Manrope-Medium',
    semibold: 'Manrope-SemiBold',
    bold: 'Manrope-Bold',
    extrabold: 'Manrope-ExtraBold',
  },
  // "mono" is not monospace — it is the numeric / display face (Space Grotesk).
  grotesk: {
    regular: 'SpaceGrotesk-Regular',
    medium: 'SpaceGrotesk-Medium',
    semibold: 'SpaceGrotesk-SemiBold',
    bold: 'SpaceGrotesk-Bold',
  },
} as const;

/** Every numeric value pairs its font with tabular figures so digits don't jitter. */
export const TABULAR = ['tabular-nums'] as const;

/**
 * Per-instrument avatar gradients (135deg), keyed by id. Brand DATA (BTC orange, ETH purple…), not
 * theme roles — they don't flip with the theme. Pass both stops to
 * <LinearGradient start={{x:0,y:0}} end={{x:1,y:1}}>.
 */
export const ASSET_GRADIENTS: Record<string, readonly [string, string]> = {
  btc: ['#f7931a', '#ffb347'],
  eth: ['#6f7bf7', '#a4adf5'],
  sol: ['#9945ff', '#19fb9b'],
  xrp: ['#0aa3d6', '#5ad1f0'],
  ada: ['#1a5fd0', '#3a8ee0'],
  doge: ['#c2a633', '#e3c14a'],
  aapl: ['#9aa0a6', '#d4d9dd'],
  tsla: ['#e31937', '#ff5a6e'],
  nvda: ['#76b900', '#a4e045'],
  msft: ['#00a4ef', '#5ac8ff'],
  amzn: ['#ff9900', '#ffb84d'],
  googl: ['#4285f4', '#67a3f7'],
  eurusd: ['#1b3a8c', '#3a5fcc'],
  gbpusd: ['#6d2a8c', '#9a4fc0'],
  usdjpy: ['#b02a2a', '#e05555'],
  xau: ['#d4af37', '#f0d77a'],
  brent: ['#3a3a3a', '#6a6a6a'],
  spx: ['#1f6feb', '#5a9bff'],
};
// Hash-based fallback: deterministic gradient for ANY id not in the seed map. A 32-bit string hash
// picks a hue; the second stop is a lighter, slightly hue-shifted variant. HSL→hex keeps it readable.
function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hslToHex(h: number, s: number, l: number): string {
  const a = (s * Math.min(l, 1 - l)) / 100;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function hashGradient(id: string): readonly [string, string] {
  const hue = hashId(id) % 360;
  // s is 0–100 (hslToHex divides by 100 internally), l is 0–1; deep saturated base, lighter hue-shifted second stop.
  return [hslToHex(hue, 62, 0.5), hslToHex((hue + 24) % 360, 70, 0.66)];
}

export function assetGradient(id: string): readonly [string, string] {
  return ASSET_GRADIENTS[id] ?? hashGradient(id);
}

/** Chart green/red are FIXED (the chart area reads dark in both themes). */
export const CHART_POS = '#3ecf8e';
export const CHART_NEG = '#f0616d';
/** Same chart green/red as raw "r,g,b" triples for rgba() interpolation. */
export const CHART_POS_RGB = '62,207,142';
export const CHART_NEG_RGB = '240,97,109';

/** Radii used across the prototype. */
export const radius = {
  card: 20, // summary card
  field: 14, // inputs, list-item buttons, primary CTAs
  chip: 10, // sort/category pills
  sheet: 24, // bottom sheet top corners
  pill: 9, // change pills
} as const;

/** Spacing actually used. */
export const space = {
  screenX: 22, // standard horizontal page padding
  rowY: 13, // list-item vertical padding
  gap: 12, // icon-to-text gap in rows
} as const;

/** Tab bar / layout constants. */
export const layout = {
  tabBarHeight: 92, // floating glass tab bar incl. home-indicator zone
  listBottomPad: 108, // so content clears the floating tab bar
  collapseThreshold: 44, // scrollY at which the collapsed header appears
  headerBar: 44, // height of the persistent AppHeader bar (content row, below the safe-area inset)
} as const;

/** House easing curve (cubic-bezier(.2,.8,.2,1)) as Reanimated bezier args. */
export const EASE_BEZIER = [0.2, 0.8, 0.2, 1] as const;

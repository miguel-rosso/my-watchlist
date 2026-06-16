// One-off generator: rasterizes the MyWatchlist brand mark (the splash diamond —
// gold-rimmed diamond + glowing gradient core) into the app's icon assets.
// Run: node scripts/gen-app-icon.mjs   (requires the dev dep @resvg/resvg-js)
import { Resvg } from '@resvg/resvg-js';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'images');
const GOLD = '#c9a96a';

// A rounded-square rotated 45° about the centre = a diamond.
const diamond = (c, side, rx, attrs) =>
  `<rect x="${c - side / 2}" y="${c - side / 2}" width="${side}" height="${side}" rx="${rx}" ry="${rx}" transform="rotate(45 ${c} ${c})" ${attrs}/>`;

function markSvg({ size = 1024, bg = null, glow = false, diamondSide, coreSide, stroke = GOLD, coreFill = 'url(#core)', strokeW }) {
  const c = size / 2;
  const ds = diamondSide ?? size * 0.41;
  const cs = coreSide ?? size * 0.195;
  const sw = strokeW ?? size * 0.023;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0c0f15"/><stop offset="1" stop-color="#06070a"/>
    </linearGradient>
    <linearGradient id="core" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ecd49a"/><stop offset="1" stop-color="${GOLD}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="${GOLD}" stop-opacity="0.5"/>
      <stop offset="0.6" stop-color="${GOLD}" stop-opacity="0.12"/>
      <stop offset="1" stop-color="${GOLD}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  ${bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : ''}
  ${glow ? `<circle cx="${c}" cy="${c}" r="${size * 0.4}" fill="url(#glow)"/>` : ''}
  ${diamond(c, ds, ds * 0.31, `fill="none" stroke="${stroke}" stroke-width="${sw}"`)}
  ${diamond(c, cs, cs * 0.31, `fill="${coreFill}"`)}
</svg>`;
}

function render(svg, size, file) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  writeFileSync(join(OUT, file), png);
  console.log('wrote', file, `${size}x${size}`);
}

// iOS / base icon — full-bleed dark field + glow.
render(markSvg({ bg: 'url(#bg)', glow: true }), 1024, 'icon.png');
// Native splash image — transparent mark (shown on the splash background colour).
render(markSvg({ glow: false }), 1024, 'splash-icon.png');
// Android adaptive foreground — transparent, smaller to sit inside the safe zone.
render(markSvg({ diamondSide: 1024 * 0.34, coreSide: 1024 * 0.16, strokeW: 1024 * 0.021, glow: false }), 1024, 'android-icon-foreground.png');
// Android adaptive background — solid brand dark.
render(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#06070a"/></svg>`, 1024, 'android-icon-background.png');
// Android monochrome (themed icon) — white silhouette inside the safe zone.
render(
  markSvg({ diamondSide: 1024 * 0.34, coreSide: 1024 * 0.16, strokeW: 1024 * 0.021, stroke: '#ffffff', coreFill: '#ffffff', glow: false }),
  1024,
  'android-icon-monochrome.png',
);

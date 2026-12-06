// Writes the site's favicon set from the Quiver mark (lib/brand-mark.ts) in the
// accent colours of app/tokens.css (via lib/design/tokens.generated.ts):
// - app/icon.svg: the mark, in the light theme's accent on light tabs and the
//   dark theme's on dark tabs (prefers-color-scheme)
// - app/favicon.ico: 16, 32 and 48 px PNGs in one ICO (light theme colours)
// - app/apple-icon.png: 180 px, full bleed (iOS rounds the corners)
//
// At 16 px the mark switches to MARK_PATH_SMALL: a heavier ring and wider
// channels, so the sliding piece stays separate from the ring.
//
// Run by hand after changing the mark or the accent: `node scripts/build-favicons.mjs`.
// Uses sharp, which Next already installs for image optimisation.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { root } from "./ts-hooks.mjs";

const { MARK_PATH, MARK_PATH_SMALL, TILE_RADIUS, markSvg } = await import("../lib/brand-mark.ts");
const { THEME } = await import("../lib/design/tokens.generated.ts");

const LIGHT = { tile: THEME.light.accent, ink: THEME.light["accent-ink"] };
const DARK = { tile: THEME.dark.accent, ink: THEME.dark["accent-ink"] };

const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <style>
    .tile { fill: ${LIGHT.tile} }
    .mark { fill: ${LIGHT.ink} }
    @media (prefers-color-scheme: dark) {
      .tile { fill: ${DARK.tile} }
      .mark { fill: ${DARK.ink} }
    }
  </style>
  <rect class="tile" width="24" height="24" rx="${TILE_RADIUS}"/>
  <path class="mark" d="${MARK_PATH}"/>
</svg>
`;

const png = (svg, size) => sharp(Buffer.from(svg), { density: 72 * (size / 24) * 4 }).resize(size, size).png().toBuffer();

/** An ICO holding PNG images (supported by every current browser). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map(({ data }) => data)]);
}

const app = join(root, "app");
writeFileSync(join(app, "icon.svg"), iconSvg);

const icoImages = [];
for (const size of [16, 32, 48]) {
  const svg = markSvg({ ...LIGHT, path: size === 16 ? MARK_PATH_SMALL : MARK_PATH });
  icoImages.push({ size, data: await png(svg, size) });
}
writeFileSync(join(app, "favicon.ico"), ico(icoImages));

// Full bleed: a square tile (iOS applies its own corner mask), the mark inset
// to 80% so the mask clears it.
const apple = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="${LIGHT.tile}"/><path fill="${LIGHT.ink}" transform="translate(12 12) scale(0.8) translate(-12 -12)" d="${MARK_PATH}"/></svg>`;
writeFileSync(join(app, "apple-icon.png"), await sharp(Buffer.from(apple), { density: 72 * 8 * 4 }).resize(180, 180).png().toBuffer());

console.log("Wrote app/icon.svg, app/favicon.ico (16, 32, 48) and app/apple-icon.png (180).");

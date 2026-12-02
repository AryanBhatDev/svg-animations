// Writes the site's favicon set from the Quiver mark (components/site/logo-mark.tsx):
// - app/icon.svg: the mark, in the light theme's accent on light tabs and the
//   dark theme's on dark tabs (prefers-color-scheme)
// - app/favicon.ico: 16, 32 and 48 px PNGs in one ICO
// - app/apple-icon.png: 180 px, full bleed (iOS rounds the corners)
//
// At favicon sizes the mark's strokes go heavier (2.5 of 24 rather than 2) so
// they stay a whole pixel wide, and at 16 px the fletching is dropped: there it
// merges with the head and the arrow reads as a two-way "expand" glyph.
//
// Run by hand after changing the mark: `node scripts/build-favicons.mjs`.
// Uses sharp, which Next already installs for image optimisation.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { root } from "./ts-hooks.mjs";

const LIGHT = { tile: "#cc2d00", arrow: "#fffbf9" }; // --accent / --accent-ink, light theme
const DARK = { tile: "#fb794a", arrow: "#1d0d07" }; // --accent / --accent-ink, dark theme

const ARROW = '<path d="M6.5 17.5 17 7"/><path d="M10.5 6.5h7v7"/><path d="M6.5 13v4.5H11"/>';
const ARROW_SMALL = '<path d="M6.5 17.5 17 7"/><path d="M10 7h7v7"/>';
const strokes = (inner, width, color) =>
  `<g fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;

const mark = ({ tile, arrow }, { arrowPaths = ARROW, width = 2.5, rx = 6 } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="${rx}" fill="${tile}"/>${strokes(arrowPaths, width, arrow)}</svg>`;

const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <style>
    .tile { fill: ${LIGHT.tile} }
    .arrow { stroke: ${LIGHT.arrow} }
    @media (prefers-color-scheme: dark) {
      .tile { fill: ${DARK.tile} }
      .arrow { stroke: ${DARK.arrow} }
    }
  </style>
  <rect class="tile" width="24" height="24" rx="6"/>
  <g class="arrow" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    ${ARROW}
  </g>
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
  const svg = mark(LIGHT, size === 16 ? { arrowPaths: ARROW_SMALL, width: 2.75 } : {});
  icoImages.push({ size, data: await png(svg, size) });
}
writeFileSync(join(app, "favicon.ico"), ico(icoImages));

// Full bleed: the arrow at the mark's own weight, inset so iOS's corner mask clears it.
const apple = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="${LIGHT.tile}"/><g transform="translate(12 12) scale(0.85) translate(-12 -12)">${strokes('<path d="M7 17 16.5 7.5"/><path d="M11 7h6v6"/><path d="M7 13v4h4"/>', 2, LIGHT.arrow)}</g></svg>`;
writeFileSync(join(app, "apple-icon.png"), await sharp(Buffer.from(apple), { density: 72 * 8 * 4 }).resize(180, 180).png().toBuffer());

console.log("Wrote app/icon.svg, app/favicon.ico (16, 32, 48) and app/apple-icon.png (180).");

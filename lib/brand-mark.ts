// Quiver's brand mark: a Q drawn as a thick ring whose lower-right piece has
// slid out along its own track, the way an icon's part moves and comes back.
// Filled shapes only (no strokes), so no end or cap can poke past the shape it
// meets: the gaps are straight channels of even width, parallel to the
// direction of travel.
//
// Geometry lives here once; components/site/logo-mark.tsx, the Open Graph
// images (lib/og.tsx) and scripts/build-favicons.mjs all draw from it.

type MarkGeometry = {
  /** Outer and inner radius of the ring. */
  outer: number;
  inner: number;
  /** Half the width of the sliding piece. */
  halfWidth: number;
  /** Width of the channel between the piece and the ring. */
  gap: number;
  /** How far the piece has slid out, along the 45° diagonal. */
  travel: number;
};

const round = (n: number) => +n.toFixed(3);
const U = Math.SQRT1_2;

/** The mark's path data on a 24 × 24 grid, centred. */
export function markPath({ outer: R, inner: r, halfWidth: w, gap, travel: d }: MarkGeometry): string {
  // A point on a circle of radius `rad`, offset `s` across the diagonal.
  const angle = (rad: number, s: number) => Math.PI / 4 + Math.atan2(s, Math.sqrt(rad * rad - s * s));
  // Centre the whole glyph: the ring reaches -R, the piece reaches further out.
  const reach = Math.max(...[-w, w].map((s) => R * Math.cos(angle(R, s)) + d * U));
  const c = 12 - (reach - R) / 2;
  const p = (rad: number, s: number, shift = 0) => {
    const a = angle(rad, s);
    return `${round(c + rad * Math.cos(a) + shift * U)} ${round(c + rad * Math.sin(a) + shift * U)}`;
  };
  const e = w + gap;
  const ring = `M${p(R, e)}A${R} ${R} 0 1 1 ${p(R, -e)}L${p(r, -e)}A${r} ${r} 0 1 0 ${p(r, e)}Z`;
  const piece = `M${p(R, -w, d)}A${R} ${R} 0 0 1 ${p(R, w, d)}L${p(r, w, d)}A${r} ${r} 0 0 0 ${p(r, -w, d)}Z`;
  return ring + piece;
}

/** The mark at 20 px and up. */
export const MARK_PATH = markPath({ outer: 7, inner: 4, halfWidth: 1.75, gap: 1.25, travel: 2.5 });

/** The 16 px favicon: a heavier ring and wider channels, so they stay whole pixels. */
export const MARK_PATH_SMALL = markPath({ outer: 7.5, inner: 3.4, halfWidth: 1.4, gap: 1.4, travel: 2.4 });

/** Corner radius of the brand tile on the 24 grid. */
export const TILE_RADIUS = 6;

/** The mark on its tile as a standalone SVG string (favicons, Open Graph). */
export function markSvg({
  tile,
  ink,
  path = MARK_PATH,
  radius = TILE_RADIUS,
}: {
  tile: string;
  ink: string;
  path?: string;
  radius?: number;
}): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="${radius}" fill="${tile}"/><path fill="${ink}" d="${path}"/></svg>`;
}

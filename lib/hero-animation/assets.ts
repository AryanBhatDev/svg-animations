/**
 * The hero animation's two files. Both are referenced with
 * `new URL(..., import.meta.url)`, so the bundler emits them under
 * /_next/static/media with a content hash in the name, served
 * `public, max-age=31536000, immutable` by Next and the host's CDN alike. A
 * re-export of the .riv gets a new URL; nothing goes stale. Absolute, so the
 * worker can fetch them whatever its own base URL is.
 */
export interface HeroAssets {
  wasm: string;
  riv: string;
}

export function heroAssets(): HeroAssets {
  return {
    wasm: new URL(new URL("../../assets/rive/rive.wasm", import.meta.url).href, location.href).href,
    riv: new URL(new URL("../../assets/rive/quiver-hero.riv", import.meta.url).href, location.href).href,
  };
}

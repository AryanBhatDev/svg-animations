import { EventType, Fit, Layout, Rive, RuntimeLoader } from "@rive-app/canvas";
import type { HeroRuntime } from "./controller";

/**
 * The Rive side of the hero animation. Imported only with `import()` after the
 * first paint (hero-animation.tsx), so the runtime never reaches the initial
 * JS. The WASM is self-hosted: scripts/copy-rive-wasm.mjs copies the
 * package's own build to assets/rive/, and the CDN fallback is switched off,
 * so the page never talks to a third party.
 *
 * Both files are referenced with `new URL(..., import.meta.url)`, so the
 * bundler emits them under /_next/static/media with a content hash in the
 * name, served `public, max-age=31536000, immutable` by Next and the host's
 * CDN alike. A re-export of the .riv gets a new URL; nothing goes stale.
 */
export const RIVE_WASM_URL = new URL("../../assets/rive/rive.wasm", import.meta.url).href;
export const HERO_RIV_URL = new URL("../../assets/rive/quiver-hero.riv", import.meta.url).href;

RuntimeLoader.setWasmUrl(RIVE_WASM_URL);
RuntimeLoader.setWasmFallbackUrl(null);

/** Loads the hero's .riv into `canvas`; resolves once it can play, paused. */
export function loadHeroRuntime(canvas: HTMLCanvasElement): Promise<HeroRuntime> {
  return new Promise((resolve, reject) => {
    let resize: ResizeObserver | null = null;
    const rive = new Rive({
      canvas,
      src: HERO_RIV_URL,
      artboard: "Hero",
      stateMachine: "Hero",
      autoplay: false,
      autoBind: true,
      shouldDisableRiveListeners: true,
      isTouchScrollEnabled: true,
      layout: new Layout({ fit: Fit.Contain }),
      onLoad: () => {
        rive.resizeDrawingSurfaceToCanvas();
        resize = new ResizeObserver(() => rive.resizeDrawingSurfaceToCanvas());
        resize.observe(canvas);
        resolve({
          play: () => rive.play(),
          pause: () => rive.pause(),
          setDark: (dark) => {
            const prop = rive.viewModelInstance?.boolean("dark");
            if (prop) prop.value = dark;
          },
          onFirstFrame: (fn) => {
            // The runtime declares a Draw event but doesn't emit it (2.57):
            // Advance fires in the frame that renders, so the next frame has
            // the drawing on screen.
            const advanced = () => {
              rive.off(EventType.Advance, advanced);
              requestAnimationFrame(() => fn());
            };
            rive.on(EventType.Advance, advanced);
          },
          cleanup: () => {
            resize?.disconnect();
            rive.cleanup();
          },
        });
      },
      onLoadError: () => {
        rive.cleanup();
        reject(new Error("The hero animation failed to load"));
      },
    });
  });
}

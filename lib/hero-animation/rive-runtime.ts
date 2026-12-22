import { EventType, Fit, Layout, Rive, RuntimeLoader } from "@rive-app/canvas";
import type { HeroAssets } from "./assets";
import type { HeroRuntime } from "./controller";

/** The Rive scene in one canvas, sized by its owner in device pixels. */
export interface HeroScene extends HeroRuntime {
  resize(width: number, height: number): void;
}

/**
 * The Rive side of the hero animation, the same on the page or in a worker
 * (hero.worker.ts, the usual home). Never in the initial JS. The WASM is
 * self-hosted: scripts/copy-rive-wasm.mjs copies the package's own build to
 * assets/rive/, and the CDN fallback is switched off, so the page never talks
 * to a third party.
 *
 * Loads the hero's .riv into `canvas`; resolves once it can play, paused.
 */
export function loadHeroScene(canvas: HTMLCanvasElement | OffscreenCanvas, assets: HeroAssets): Promise<HeroScene> {
  RuntimeLoader.setWasmUrl(assets.wasm);
  RuntimeLoader.setWasmFallbackUrl(null);
  return new Promise((resolve, reject) => {
    const rive = new Rive({
      canvas,
      src: assets.riv,
      artboard: "Hero",
      stateMachine: "Hero",
      autoplay: false,
      autoBind: true,
      shouldDisableRiveListeners: true,
      isTouchScrollEnabled: true,
      layout: new Layout({ fit: Fit.Contain }),
      onLoad: () => {
        resolve({
          play: () => rive.play(),
          pause: () => rive.pause(),
          setDark: (dark) => {
            const prop = rive.viewModelInstance?.boolean("dark");
            if (prop) prop.value = dark;
          },
          resize: (width, height) => {
            if (canvas.width === width && canvas.height === height) return;
            canvas.width = width;
            canvas.height = height;
            rive.resizeToCanvas();
            // Setting a canvas's size clears it, so a paused scene redraws too.
            rive.drawFrame();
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
          cleanup: () => rive.cleanup(),
        });
      },
      onLoadError: () => {
        rive.cleanup();
        reject(new Error("The hero animation failed to load"));
      },
    });
  });
}

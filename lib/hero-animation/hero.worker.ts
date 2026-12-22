import "./worker-shim";
import { type HeroScene, loadHeroScene } from "./rive-runtime";
import type { FromWorker, ToWorker } from "./worker-messages";

/**
 * Runs the hero's Rive scene off the main thread: the runtime's compile, its
 * WASM and every frame it draws happen here, so the page stays free to
 * respond even where the browser draws without a GPU.
 */
const scope = self as unknown as {
  postMessage(message: FromWorker): void;
  onmessage: ((event: MessageEvent<ToWorker>) => void) | null;
};

let canvas: OffscreenCanvas | null = null;
let scene: HeroScene | null = null;
/** Bumped by every load and cleanup, so a scene that arrives late knows it's stale. */
let generation = 0;
let size = { width: 0, height: 0 };

function load(message: Extract<ToWorker, { type: "load" }>) {
  const mine = ++generation;
  size = { width: message.width, height: message.height };
  loadHeroScene(canvas!, message.assets).then(
    (loaded) => {
      if (mine !== generation) return loaded.cleanup();
      scene = loaded;
      loaded.resize(size.width, size.height);
      loaded.onFirstFrame(() => {
        if (scene === loaded) scope.postMessage({ type: "first-frame" });
      });
      scope.postMessage({ type: "loaded" });
    },
    () => {
      if (mine === generation) scope.postMessage({ type: "failed" });
    },
  );
}

scope.onmessage = ({ data }) => {
  switch (data.type) {
    case "canvas":
      canvas = data.canvas;
      break;
    case "load":
      load(data);
      break;
    case "resize":
      size = { width: data.width, height: data.height };
      scene?.resize(size.width, size.height);
      break;
    case "dark":
      scene?.setDark(data.dark);
      break;
    case "play":
      scene?.play();
      break;
    case "pause":
      scene?.pause();
      break;
    case "cleanup":
      generation++;
      scene?.cleanup();
      scene = null;
      break;
  }
};

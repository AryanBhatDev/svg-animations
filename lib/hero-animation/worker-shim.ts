/**
 * The two DOM names Rive's runtime reads without checking they exist, so it
 * can draw to an OffscreenCanvas in a worker: `canvas instanceof
 * HTMLCanvasElement` (never true here) and `document?.timeline` (none, so it
 * draws on requestAnimationFrame). Imported before the runtime.
 */
const scope = globalThis as unknown as Record<string, unknown>;
scope.HTMLCanvasElement ??= class HTMLCanvasElement {};
scope.document ??= {
  hidden: false,
  addEventListener() {},
  removeEventListener() {},
  createElement: () => new OffscreenCanvas(1, 1),
};

export {};

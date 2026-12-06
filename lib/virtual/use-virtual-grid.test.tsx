// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useVirtualGrid } from "./use-virtual-grid";

// jsdom has no layout: the container's width and position are stubbed, and
// ResizeObserver / requestAnimationFrame run their callbacks at once.
function container({ width, top }: { width: number; top: number }) {
  const element = document.createElement("div");
  Object.defineProperty(element, "clientWidth", { value: width });
  element.getBoundingClientRect = () => ({ top, left: 0, width, height: 0 }) as DOMRect;
  return element;
}

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe() {
        this.callback();
      }
      disconnect() {}
    },
  );
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
  vi.stubGlobal("innerHeight", 900);
});

afterEach(() => vi.unstubAllGlobals());

function measure(element: HTMLElement) {
  const hook = renderHook(() => useVirtualGrid({ count: 304, rowHeight: 116, minItemWidth: 112 }));
  act(() => hook.result.current.containerRef(element));
  return hook.result.current;
}

describe("useVirtualGrid", () => {
  it("draws the rows in and near the viewport", () => {
    const grid = measure(container({ width: 348, top: 650 }));
    expect(grid.columns).toBe(3);
    expect(grid.start).toBe(0);
    expect(grid.end).toBe(18);
  });

  // Large text or a short window can push the grid's top more than a screen
  // and the overscan below the fold.
  it("draws nothing, never everything, for a grid far below the viewport", () => {
    const grid = measure(container({ width: 308, top: 1556 }));
    expect(grid.end - grid.start).toBe(0);
    expect(grid.end).toBeGreaterThanOrEqual(0);
  });
});

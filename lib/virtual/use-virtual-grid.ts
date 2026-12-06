"use client";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";

// Windowing for long uniform lists and grids: only the rows near the viewport
// are rendered. Rows have a fixed height; the column count follows the
// container width the same way CSS `repeat(auto-fill, minmax(minItemWidth, 1fr))`
// would. A list is a grid with `minItemWidth` larger than the container.

export type VirtualGridOptions = {
  count: number;
  /** Row height in px, excluding the gap. */
  rowHeight: number;
  /** Minimum item width in px; columns = as many as fit. */
  minItemWidth: number;
  /** Gap between rows and columns in px. */
  gap?: number;
  /** Extra rows rendered above and below the viewport. */
  overscan?: number;
  /** Scrolling element; defaults to the window. */
  scrollRef?: RefObject<HTMLElement | null>;
};

export type VirtualGrid = {
  /** Attach to the element that holds the rows (its height is `totalHeight`). */
  containerRef: (element: HTMLElement | null) => void;
  /** 0 until the container has been measured: render a non-virtual fallback. */
  columns: number;
  /** Item index range to render, `[start, end)`. */
  start: number;
  end: number;
  /** Translate the rendered rows down by this many px. */
  offset: number;
  totalHeight: number;
};

/** A measurement, with the layout it was taken for. */
type Range = { columns: number; startRow: number; endRow: number; layout: string };

export function useVirtualGrid({
  count,
  rowHeight,
  minItemWidth,
  gap = 0,
  overscan = 3,
  scrollRef,
}: VirtualGridOptions): VirtualGrid {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [range, setRange] = useState<Range>({ columns: 0, startRow: 0, endRow: 0, layout: "" });
  const frame = useRef(0);

  const stride = rowHeight + gap;
  // A range measured for another item size is stale until the next measurement.
  const layout = `${minItemWidth}/${stride}`;

  useEffect(() => {
    if (!element) return;
    const scroller = scrollRef?.current ?? null;

    const measure = () => {
      frame.current = 0;
      const width = element.clientWidth;
      const columns = Math.max(1, Math.floor((width + gap) / (minItemWidth + gap)));
      const viewportTop = scroller ? scroller.getBoundingClientRect().top : 0;
      const viewportHeight = scroller ? scroller.clientHeight : window.innerHeight;
      const top = viewportTop - element.getBoundingClientRect().top;
      const rows = Math.ceil(count / columns);
      // Both ends are held inside [0, rows]: a grid more than a screen below
      // the fold (large text, a short window) would otherwise get a negative
      // end, which slice() reads as "all but the last few" and draws them all.
      const startRow = Math.min(rows, Math.max(0, Math.floor(top / stride) - overscan));
      const endRow = Math.max(startRow, Math.min(rows, Math.ceil((top + viewportHeight) / stride) + overscan));
      setRange((prev) =>
        prev.columns === columns && prev.startRow === startRow && prev.endRow === endRow && prev.layout === layout
          ? prev
          : { columns, startRow, endRow, layout },
      );
    };
    const schedule = () => {
      if (!frame.current) frame.current = requestAnimationFrame(measure);
    };

    // The observer fires once on observe, which takes the first measurement.
    const resize = new ResizeObserver(schedule);
    resize.observe(element);
    if (scroller) resize.observe(scroller);
    const target: HTMLElement | Window = scroller ?? window;
    target.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();

    return () => {
      resize.disconnect();
      target.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [element, scrollRef, count, gap, minItemWidth, overscan, stride, layout]);

  const containerRef = useCallback((node: HTMLElement | null) => setElement(node), []);

  const current = range.layout === layout;
  const columns = current ? range.columns : 0;
  const { startRow, endRow } = range;
  const rows = columns ? Math.ceil(count / columns) : 0;
  return {
    containerRef,
    columns,
    start: Math.min(count, startRow * columns),
    end: Math.min(count, endRow * columns),
    offset: startRow * stride,
    totalHeight: rows ? rows * stride - gap : 0,
  };
}

/** A grid of icons: how many, how many across, and how many rows a page holds. */
export type GridShape = { count: number; columns: number; pageRows: number };

/**
 * The index a key moves focus to in a grid of icons (site rule 29): the
 * arrows by a cell or a row, PageUp/PageDown by a page of rows, Home/End to
 * either end. Moves stay inside the grid; any other key gives null.
 */
export function gridMove(key: string, index: number, { count, columns, pageRows }: GridShape): number | null {
  const across = Math.max(columns, 1);
  const page = Math.max(pageRows, 1) * across;
  const last = count - 1;
  const clamp = (i: number) => Math.min(Math.max(i, 0), last);
  switch (key) {
    case "ArrowRight":
      return clamp(index + 1);
    case "ArrowLeft":
      return clamp(index - 1);
    case "ArrowDown":
      return clamp(index + across);
    case "ArrowUp":
      // The top row has nowhere to go up to.
      return index - across < 0 ? index : index - across;
    case "PageDown":
      return clamp(index + page);
    case "PageUp":
      return clamp(index - page);
    case "Home":
      return 0;
    case "End":
      return last;
    default:
      return null;
  }
}

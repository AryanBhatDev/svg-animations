import { describe, expect, it } from "vitest";
import { gridMove } from "./grid-keys";

// A 10-icon grid, 4 across (rows: 0-3, 4-7, 8-9), 2 rows to a page.
const grid = { count: 10, columns: 4, pageRows: 2 };

describe("gridMove", () => {
  it("moves one cell left and right, and a row up and down", () => {
    expect(gridMove("ArrowRight", 5, grid)).toBe(6);
    expect(gridMove("ArrowLeft", 5, grid)).toBe(4);
    expect(gridMove("ArrowDown", 1, grid)).toBe(5);
    expect(gridMove("ArrowUp", 5, grid)).toBe(1);
  });

  it("goes to the first and last icon with Home and End", () => {
    expect(gridMove("Home", 6, grid)).toBe(0);
    expect(gridMove("End", 2, grid)).toBe(9);
  });

  it("moves a page of rows with PageUp and PageDown", () => {
    expect(gridMove("PageDown", 1, grid)).toBe(9);
    expect(gridMove("PageUp", 9, grid)).toBe(1);
  });

  it("stays inside the grid at its edges", () => {
    expect(gridMove("ArrowLeft", 0, grid)).toBe(0);
    expect(gridMove("ArrowRight", 9, grid)).toBe(9);
    expect(gridMove("ArrowUp", 2, grid)).toBe(2);
    // Down from a column the short last row lacks lands on its last icon.
    expect(gridMove("ArrowDown", 7, grid)).toBe(9);
  });

  it("ignores other keys", () => {
    expect(gridMove("Enter", 3, grid)).toBeNull();
    expect(gridMove("a", 3, grid)).toBeNull();
  });
});

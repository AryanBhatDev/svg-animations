import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { MOTION_LINES } from "@/lib/icons/motion-lines.generated";
import { WALL_ICONS, waveDelays } from "./index";

describe("WALL_ICONS", () => {
  it("is a short curated set of real icons, each with a motion line", () => {
    expect(WALL_ICONS.length).toBe(24);
    expect(new Set(WALL_ICONS).size).toBe(WALL_ICONS.length);
    for (const name of WALL_ICONS) {
      expect(getIcon(name), name).toBeTruthy();
      expect(MOTION_LINES[name], name).toBeTruthy();
    }
  });
});

describe("waveDelays", () => {
  it("starts at the top-left tile and ends on the bottom-right one at the total", () => {
    const delays = waveDelays(24, 8, 700);
    expect(delays).toHaveLength(24);
    expect(delays[0]).toBe(0);
    expect(delays[23]).toBe(700);
  });

  it("plays each diagonal together", () => {
    const delays = waveDelays(24, 8, 700);
    // (row 0, col 1) and (row 1, col 0) share a diagonal.
    expect(delays[1]).toBe(delays[8]);
    expect(delays[2]).toBe(delays[9]);
  });

  it("shrinks the gaps between diagonals as the wave goes on, never uniform", () => {
    const delays = waveDelays(24, 8, 700);
    // The diagonals along the first row, then down the last column.
    const diagonals = [0, 1, 2, 3, 4, 5, 6, 7, 15, 23].map((i) => delays[i]);
    const gaps = diagonals.slice(1).map((d, i) => d - diagonals[i]);
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeLessThan(gaps[i - 1]);
  });

  it("handles a single tile and a single column", () => {
    expect(waveDelays(1, 8, 700)).toEqual([0]);
    expect(waveDelays(3, 1, 600)).toEqual([0, expect.any(Number), 600]);
  });
});

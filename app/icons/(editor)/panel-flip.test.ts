import { describe, expect, it } from "vitest";
import { flipPlan } from "./panel-flip";

describe("flipPlan", () => {
  const rows = [
    { old: 0, now: 0 }, // stays
    { old: 120, now: 84 }, // moved up 36px (a row above it went)
    { old: null, now: 120 }, // new
  ];

  it("moves shifted rows from their old place and fades new rows in", () => {
    expect(flipPlan(rows, false)).toEqual([null, { kind: "move", from: 36 }, { kind: "enter" }]);
  });

  it("under reduced motion, nothing moves; new rows still fade", () => {
    expect(flipPlan(rows, true)).toEqual([null, null, { kind: "enter" }]);
  });

  it("ignores sub-pixel jitter", () => {
    expect(flipPlan([{ old: 10.2, now: 10 }], false)).toEqual([null]);
  });
});

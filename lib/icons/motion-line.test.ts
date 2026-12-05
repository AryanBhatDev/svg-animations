import { describe, expect, it } from "vitest";
import { MOTION_LINES } from "./motion-lines.generated";
import { motionLine } from "./motion-line";

describe("motionLine", () => {
  it("reads the first sentence of the opening comment, as a sentence", () => {
    const source = [
      'import type { CubicBezier } from "@/lib/engine";',
      "",
      "// bell: it rings. The body swings from its crown in a decaying ring; the",
      "// clapper follows.",
    ].join("\n");
    expect(motionLine(source, "bell")).toBe("It rings.");
  });

  it("joins a first sentence that wraps over comment lines", () => {
    const source = ["// arrow-right: the arrow travels its way, shaft and head", "// together. Then it settles."].join("\n");
    expect(motionLine(source, "arrow-right")).toBe("The arrow travels its way, shaft and head together.");
  });

  it("ends the sentence at a question or exclamation mark too", () => {
    expect(motionLine("// help-circle: hm? The question mark tilts.", "help-circle")).toBe("Hm?");
  });

  it("is undefined when the file has no opening line for the icon", () => {
    expect(motionLine("// something else entirely.", "bell")).toBeUndefined();
  });

  it("has a line for every icon in the generated index", () => {
    expect(Object.keys(MOTION_LINES)).toHaveLength(304);
    expect(MOTION_LINES.accessibility).toBe("The figure opens its arms.");
  });
});

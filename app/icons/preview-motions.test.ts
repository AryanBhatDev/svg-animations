import { describe, expect, it } from "vitest";
import { getIconPreviews } from "@/lib/catalog";
import { previewMotionsFor } from "./preview-motions";

const bell = getIconPreviews().find((icon) => icon.name === "bell")!;
const table = previewMotionsFor(getIconPreviews());

describe("previewMotionsFor", () => {
  it("keys every icon's motion and own defaults by name, and nothing else", () => {
    expect(Object.keys(table)).toHaveLength(getIconPreviews().length);
    expect(table.bell).toEqual({ motion: bell.motion, defaults: bell.defaults });
  });
});

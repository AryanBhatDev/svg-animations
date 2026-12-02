import { describe, expect, it } from "vitest";
import { BASE_CONFIG } from "@/lib/config";
import { previewConfig } from "@/lib/icon-search";
import { getAllIcons, getIcon, getIconPreviews } from "./index";

describe("getIconPreviews", () => {
  it("lists every icon with only what a hover preview tile renders", () => {
    const previews = getIconPreviews();
    expect(previews.map((p) => p.name)).toEqual(getAllIcons().map((i) => i.name));
    const bell = previews.find((p) => p.name === "bell")!;
    expect(Object.keys(bell).filter((k) => k !== "defaults").sort()).toEqual(
      ["aliases", "art", "categories", "motion", "name", "tags", "title"],
    );
    expect(bell.motion).toBe(getIcon("bell")!.motion);
  });

  it("returns the same objects on every call, so a page can reference one twice", () => {
    expect(getIconPreviews()[0]).toBe(getIconPreviews()[0]);
  });

  it("carries an icon's defaults only where they differ from the base config", () => {
    const previews = getIconPreviews();
    for (const preview of previews) {
      const full = getIcon(preview.name)!;
      // The tile plays exactly the icon's defaults, rebuilt from the base.
      expect(previewConfig(preview)).toEqual({ ...full.defaults, trigger: "manual", loop: false });
      for (const [key, value] of Object.entries(preview.defaults ?? {})) {
        expect(value).not.toEqual(BASE_CONFIG[key as keyof typeof BASE_CONFIG]);
      }
    }
  });
});

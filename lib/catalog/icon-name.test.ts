import { describe, expect, expectTypeOf, it } from "vitest";
import { getIcon, type IconEntry, type IconName } from "./index";

describe("IconName", () => {
  it("names a catalog icon, so a known name always finds one", () => {
    const bell: IconName = "bell";
    expectTypeOf(getIcon(bell)).toEqualTypeOf<IconEntry>();
    expect(getIcon(bell).name).toBe("bell");
  });

  it("rejects a typo at compile time", () => {
    // @ts-expect-error "bel" is not an icon.
    const typo: IconName = "bel";
    expect(getIcon(typo as string)).toBeUndefined();
  });
});

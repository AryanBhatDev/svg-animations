import { describe, expect, it } from "vitest";
import { getAllIcons } from "@/lib/catalog";
import { customConfig } from "@/lib/custom";
import { catalogEntries, catalogEntry, DRAW_ON_ENTRY, FAMILY_RULES, familyRuleFor } from "@/lib/custom/catalog";
import { HAND_MADE } from "@/lib/custom/hand-made";

const entries = catalogEntries();

describe("the Custom catalog", () => {
  it("covers every icon in the icon catalog, and nothing else", () => {
    expect(entries.map((e) => e.name)).toEqual(getAllIcons().map((icon) => icon.name));
  });

  it("gives every icon a tier, a one-line motion, the parts that move and why", () => {
    for (const entry of entries) {
      expect(["hand-made", "family", "fallback"]).toContain(entry.tier);
      for (const text of [entry.motion, entry.why]) {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(text).not.toContain("\n");
      }
      expect(entry.parts.length).toBeGreaterThan(0);
    }
  });

  it("plans about 200 to 300 hand-made icons", () => {
    const handMade = entries.filter((e) => e.tier === "hand-made");
    expect(handMade.length).toBeGreaterThanOrEqual(200);
    expect(handMade.length).toBeLessThanOrEqual(300);
  });

  it("lists every built choreography as hand-made, with the parts that actually move", () => {
    for (const [name, choreography] of Object.entries(HAND_MADE)) {
      const entry = catalogEntry(name)!;
      expect(entry).toMatchObject({ tier: "hand-made", built: true });
      const moving = new Set(choreography.steps.flat().map((t) => t.part));
      expect(new Set(entry.parts)).toEqual(moving);
    }
    expect(entries.filter((e) => e.built).map((e) => e.name).sort()).toEqual(Object.keys(HAND_MADE).sort());
  });

  it("maps whole families to a hand-made model, the first matching rule winning", () => {
    expect(familyRuleFor("bell-dot")?.model).toBe("bell");
    expect(familyRuleFor("arrow-down-left")?.model).toBe("arrow-right");
    expect(familyRuleFor("battery-low")?.model).toBe("battery-charging");
    expect(familyRuleFor("loader")?.model).toBeUndefined();
    expect(familyRuleFor("loader-pinwheel")?.model).toBe("loader-circle");
    // An -off icon is the thing stopped: its family's motion would contradict it.
    expect(familyRuleFor("bell-off")).toBeUndefined();
    for (const rule of FAMILY_RULES) {
      expect(catalogEntry(rule.model)?.tier).toBe("hand-made");
    }
  });

  it("files each icon under the tier its name earns: hand-made first, then its family rule, else the draw-on", () => {
    for (const entry of entries) {
      if (entry.tier === "hand-made") continue;
      const rule = familyRuleFor(entry.name);
      if (rule) {
        expect(entry).toMatchObject({ tier: "family", rule: rule.id, model: rule.model, motion: rule.motion });
      } else {
        expect(entry).toMatchObject({ tier: "fallback", ...DRAW_ON_ENTRY });
      }
    }
    expect(catalogEntry("bell-ring")?.tier).toBe("hand-made");
    expect(catalogEntry("bell-dot")).toMatchObject({ tier: "family", model: "bell" });
    expect(catalogEntry("a-arrow-down")?.tier).toBe("fallback");
  });

  it("is a plan: an icon not built yet still plays the draw-on", () => {
    expect(catalogEntry("timer")).toMatchObject({ tier: "hand-made", built: false });
    expect(catalogEntry("bell-dot")).toMatchObject({ built: false });
    expect(customConfig("timer").custom!.choreography.parts).toEqual({ icon: {} });
  });
});

import { describe, expect, it } from "vitest";
import { getAllIcons } from "@/lib/catalog";
import { choreographyFor, fallbackFor, WHOLE_ICON } from "@/lib/custom";
import { catalogEntries, catalogEntry, FALLBACK_ENTRIES, FAMILY_RULES, familyRuleFor } from "@/lib/custom/catalog";
import { FAMILIES, resolveFamily } from "@/lib/custom/families";
import { HAND_MADE } from "@/lib/custom/hand-made";

const entries = catalogEntries();
const icons = getAllIcons();

describe("the Custom catalog", () => {
  it("covers every icon in the icon catalog, and nothing else", () => {
    expect(entries.map((e) => e.name)).toEqual(icons.map((icon) => icon.name));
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

  it("lists every built choreography as hand-made, with the parts that actually move", () => {
    for (const [name, choreography] of Object.entries(HAND_MADE)) {
      const entry = catalogEntry(name)!;
      expect(entry).toMatchObject({ tier: "hand-made", built: true });
      const moving = new Set(choreography.steps.flat().map((t) => t.part));
      expect(new Set(entry.parts)).toEqual(moving);
    }
    expect(entries.filter((e) => e.built).map((e) => e.name).sort()).toEqual(Object.keys(HAND_MADE).sort());
  });

  it("has one rule per family, each saying what moves, about which pivot, why, and the icon it was designed on", () => {
    expect(FAMILY_RULES.map((rule) => rule.id)).toEqual(FAMILIES.map((family) => family.id));
    for (const rule of FAMILY_RULES) {
      expect(rule.match.length).toBeGreaterThan(0);
      for (const text of [rule.motion, rule.pivot, rule.why]) expect(text.trim().length).toBeGreaterThan(0);
      expect(rule.parts.length).toBeGreaterThan(0);
      expect(catalogEntry(rule.model)).toBeDefined();
    }
  });

  it("covers every family in the svg-icon-motion pattern table", () => {
    const ids = new Set(FAMILY_RULES.map((rule) => rule.id));
    for (const id of [
      // Direction
      "to-line", "from-line", "arrow", "chevron", "external-link", "log-in-out", "corner", "undo-redo", "maximize", "minimize",
      // Rotation and cycles
      "gear", "loader", "refresh", "clock", "plus", "x", "fan",
      // Swing and ring
      "bell", "alarm-clock", "phone", "hand", "tag", "moon", "folder",
      // Drop, lift, land
      "download", "upload", "trash", "bookmark", "land", "layers", "lock",
      // Pulse and life
      "heart", "star", "sun", "zap", "radiate", "signal", "volume", "mic", "message",
      // Tools and actions
      "check", "copy", "search", "send", "pen", "link", "menu", "house", "play", "pause", "cart", "vehicle", "plane",
    ]) {
      expect(ids, id).toContain(id);
    }
  });

  it("matches a name to its first rule; -off icons match none", () => {
    expect(familyRuleFor("arrow-right-to-line")?.id).toBe("to-line");
    expect(familyRuleFor("arrow-down-left")?.id).toBe("arrow");
    expect(familyRuleFor("bell-dot")?.id).toBe("bell");
    expect(familyRuleFor("user-cog")?.id).toBe("gear");
    expect(familyRuleFor("bell-off")).toBeUndefined();
    expect(familyRuleFor("wifi-off")).toBeUndefined();
  });

  it("files every icon under what it plays: hand-made, else its family, else its whole-icon fallback", () => {
    for (const { name, nodes } of icons) {
      const entry = catalogEntry(name)!;
      const played = choreographyFor(name, nodes);
      if (Object.hasOwn(HAND_MADE, name)) {
        expect(entry.tier).toBe("hand-made");
        continue;
      }
      const family = resolveFamily(name, nodes);
      if (family) {
        expect(entry, name).toMatchObject({ tier: "family", rule: family.family.id });
        expect(played).toBe(family.choreography);
      } else {
        expect(played, name).toBe(WHOLE_ICON[fallbackFor(name)]);
        // A planned hand-made icon keeps its plan until it is built; it plays the fallback meanwhile.
        if (entry.tier !== "hand-made") {
          expect(entry, name).toMatchObject({ tier: "fallback", fallback: fallbackFor(name), ...FALLBACK_ENTRIES[fallbackFor(name)] });
        }
      }
    }
  }, 30_000);
});

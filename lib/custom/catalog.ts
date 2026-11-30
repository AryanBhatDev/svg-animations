// The Custom catalog: every icon's planned Custom animation, read from one
// data file (./custom-catalog.json, held to docs/motion-brief.md). Three tiers:
// hand-made icons are designed part by part (the built ones are in
// ./hand-made.ts), family rules reuse a hand-made model across names that
// match, and everything else draws on. It is a reviewable plan: an icon
// plays its own choreography only once it is built; until then, the draw-on.
// Server-side in practice (the data is ~130 KB).
import data from "./custom-catalog.json";
import { HAND_MADE } from "./hand-made";

export type Tier = "hand-made" | "family" | "fallback";

/** What a family of icons does: a hand-made model's motion, reused. */
export type FamilyRule = {
  id: string;
  /** Name globs (`*` matches anything); an icon takes the first rule that matches. */
  match: string[];
  /** The hand-made icon whose choreography the family reuses. */
  model: string;
  motion: string;
  parts: string[];
  why: string;
};

export type CatalogEntry = {
  name: string;
  tier: Tier;
  /** One line: what the icon does. */
  motion: string;
  /** The parts that move. */
  parts: string[];
  /** Why that motion means something for this icon. */
  why: string;
  /** For a family icon: its rule, and the hand-made model it reuses. */
  rule?: string;
  model?: string;
  /** Whether its choreography is built (hand-made only, for now). */
  built: boolean;
};

type Row =
  | { tier: "hand-made"; motion: string; parts: string[]; why: string }
  | { tier: "family"; rule: string }
  | { tier: "fallback" };

/** The fallback's motion, parts and why: the draw-on every other icon plays. */
export const DRAW_ON_ENTRY: Pick<CatalogEntry, "motion" | "parts" | "why"> = data.fallback;

export const FAMILY_RULES: readonly FamilyRule[] = data.rules;

const rows = data.icons as Record<string, Row>;
const rulesById = new Map(FAMILY_RULES.map((rule) => [rule.id, rule]));
const globs = new Map(
  FAMILY_RULES.flatMap((rule) => rule.match).map((glob) => [
    glob,
    new RegExp(`^${glob.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\-]/g, "\\$&")).join(".*")}$`),
  ]),
);

/**
 * The family rule an icon's name earns: the first that matches. An `-off`
 * icon is the thing stopped, so its family's motion would contradict it; it
 * matches none.
 */
export function familyRuleFor(name: string): FamilyRule | undefined {
  if (name.endsWith("-off")) return undefined;
  return FAMILY_RULES.find((rule) => rule.match.some((glob) => globs.get(glob)!.test(name)));
}

function entryOf(name: string, row: Row): CatalogEntry {
  const built = Object.hasOwn(HAND_MADE, name);
  if (row.tier === "hand-made") return { name, ...row, built };
  if (row.tier === "family") {
    const { id, model, motion, parts, why } = rulesById.get(row.rule)!;
    return { name, tier: "family", rule: id, model, motion, parts, why, built };
  }
  return { name, tier: "fallback", ...DRAW_ON_ENTRY, built };
}

const entries = Object.entries(rows)
  .map(([name, row]) => entryOf(name, row))
  .sort((a, b) => (a.name < b.name ? -1 : 1));
const entriesByName = new Map(entries.map((entry) => [entry.name, entry]));

/** Every icon's entry, sorted by name. */
export function catalogEntries(): readonly CatalogEntry[] {
  return entries;
}

/** One icon's entry (by its canonical Lucide name). */
export function catalogEntry(name: string): CatalogEntry | undefined {
  return entriesByName.get(name);
}

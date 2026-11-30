// The Custom catalog: every icon's Custom animation, read from one data file
// (./custom-catalog.json, held to docs/motion-brief.md). Three tiers:
// hand-made icons are designed part by part (the built ones are in
// ./hand-made.ts), family rules give a whole family the motion of its use
// (./families.ts reads each icon's geometry), and every other icon takes a
// whole-icon press or tilt. Each row says what the icon plays: a planned
// hand-made icon that is not built yet plays its fallback until it is.
// Server-side in practice (the data is ~130 KB).
import data from "./custom-catalog.json";
import { FAMILIES, familiesMatching } from "./families";
import { isHandMade, type WHOLE_ICON } from "./index";

export type Tier = "hand-made" | "family" | "fallback";
export type Fallback = keyof typeof WHOLE_ICON;

/** What a family of icons does: one motion, resolved per icon from its shapes. */
export type FamilyRule = {
  id: string;
  /** Name globs (`*` matches anything), from ./families.ts; the first rule that matches and reads the icon wins. */
  match: string[];
  /** The icon the rule was designed on (the svg-icon-motion process). */
  model: string;
  motion: string;
  parts: string[];
  /** What it turns, scales or travels about. */
  pivot: string;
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
  /** For a family icon: its rule, the model it was designed on, and its pivot. */
  rule?: string;
  model?: string;
  pivot?: string;
  /** For a fallback icon (or a planned hand-made one not built yet): the whole-icon motion it plays. */
  fallback?: Fallback;
  /** Whether it has a hand-made choreography built. */
  built: boolean;
};

type Row =
  | { tier: "hand-made"; motion: string; parts: string[]; why: string }
  | { tier: "family"; rule: string }
  | { tier: "fallback"; fallback: Fallback };

/** The fallbacks' motion, parts and why. */
export const FALLBACK_ENTRIES: Record<Fallback, Pick<CatalogEntry, "motion" | "parts" | "why">> = data.fallback;

export const FAMILY_RULES: readonly FamilyRule[] = data.rules.map((rule) => ({
  ...rule,
  match: FAMILIES.find((family) => family.id === rule.id)?.match ?? [],
}));

const rows = data.icons as Record<string, Row>;
const rulesById = new Map(FAMILY_RULES.map((rule) => [rule.id, rule]));

/**
 * The first family rule whose globs match a name (the rule it is tried with
 * first; a rule that cannot read the icon's shapes passes it on). An `-off`
 * icon is the thing stopped, so its family's motion would contradict it; it
 * matches none.
 */
export function familyRuleFor(name: string): FamilyRule | undefined {
  const [family] = familiesMatching(name);
  return family && rulesById.get(family.id);
}

function entryOf(name: string, row: Row): CatalogEntry {
  const built = isHandMade(name);
  if (row.tier === "hand-made") return { name, ...row, built };
  if (row.tier === "family") {
    const { id, model, motion, parts, pivot, why } = rulesById.get(row.rule)!;
    return { name, tier: "family", rule: id, model, motion, parts, pivot, why, built };
  }
  return { name, tier: "fallback", fallback: row.fallback, ...FALLBACK_ENTRIES[row.fallback], built };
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

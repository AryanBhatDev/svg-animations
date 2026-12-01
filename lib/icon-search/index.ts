// Icon search: matches a query against icon names, aliases and tags, ranks the
// matches, then filters by category. Client-safe (no catalog import), so the
// browser grid and the editor's icon list can run it on whatever icon data
// they were given.
import type { ArtNode } from "@/lib/engine";

export type SearchableIcon = {
  name: string;
  tags: readonly string[];
  aliases: readonly string[];
  categories: readonly string[];
};

/** What an icon list needs of an icon: its search terms, title and still art (no motion). */
export type IconSummary = SearchableIcon & { title: string; art: ArtNode[] };

export type IconQuery = {
  query: string;
  /** A category id; empty or undefined means every category. */
  category?: string;
};

/** Lower ranks list first; icons with equal rank keep their input order. */
function rank(name: string, aliases: string[], tags: string[], q: string): number {
  if (name === q || aliases.includes(q)) return 0;
  if (name.startsWith(q)) return 1;
  if (name.includes(q)) return 2;
  if (aliases.some((alias) => alias.includes(q))) return 3;
  if (tags.includes(q)) return 4;
  if (tags.some((tag) => tag.includes(q))) return 5;
  return -1;
}

/**
 * Builds a search over `icons` (lowercasing their terms once). An empty query
 * returns every icon (in the category) in input order.
 */
export function createIconSearch<T extends SearchableIcon>(icons: readonly T[]) {
  const indexed = icons.map((icon) => ({
    icon,
    name: icon.name.toLowerCase(),
    aliases: icon.aliases.map((alias) => alias.toLowerCase()),
    tags: icon.tags.map((tag) => tag.toLowerCase()),
  }));

  return function search({ query, category }: IconQuery): T[] {
    const q = query.trim().toLowerCase();
    const inCategory = category
      ? indexed.filter(({ icon }) => icon.categories.includes(category))
      : indexed;
    if (!q) return inCategory.map(({ icon }) => icon);

    return inCategory
      .map((entry) => ({ entry, rank: rank(entry.name, entry.aliases, entry.tags, q) }))
      .filter((match) => match.rank >= 0)
      .sort((a, b) => a.rank - b.rank)
      .map((match) => match.entry.icon);
  };
}

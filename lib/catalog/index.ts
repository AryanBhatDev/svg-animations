// The icon catalog: every Quiver icon, read from its three source files in
// icons/ (indexed by scripts/build-icons.mjs into lib/icons/sources.generated.ts)
// and checked against the format on load, so an invalid icon fails the build.
// Import it from Server Components, route handlers and generateStaticParams,
// then pass only the icons a client component shows down to it.
import { BASE_CONFIG, type IconTuning, tuningFor } from "@/lib/config";
import type { IconConfig } from "@/lib/engine";
import type { IconPreview, IconSummary } from "@/lib/icon-search";
import { ICON_SOURCES, type IconName } from "@/lib/icons/sources.generated";
import { CATEGORIES, type Category, type IconSource, readIcon } from "@/lib/icons/source";

export { CATEGORIES, type Category } from "@/lib/icons/source";
export type { IconName } from "@/lib/icons/sources.generated";

/** An icon: its metadata, art and motion, and how it is tuned. */
export type IconEntry = IconSource & IconTuning;

const icons: IconEntry[] = ICON_SOURCES.map((source) => {
  const icon = readIcon(source);
  return { ...icon, ...tuningFor(icon) };
}).sort((a, b) => a.name.localeCompare(b.name));

const iconsByName = new Map(icons.map((icon) => [icon.name, icon]));

/** Every icon, sorted by name. */
export function getAllIcons(): readonly IconEntry[] {
  return icons;
}

/** Every icon's list data (name, title, search terms, still art), for client lists. */
export function getIconSummaries(): IconSummary[] {
  return icons.map(({ name, title, tags, aliases, categories, art }) => ({
    name,
    title,
    tags,
    aliases,
    categories,
    art,
  }));
}

/**
 * The defaults an icon sets beyond BASE_CONFIG: always its Duration (its own
 * cycle, which BASE_CONFIG can't hold), plus anything its motion file overrides.
 */
function ownDefaults(defaults: IconConfig): IconPreview["defaults"] {
  const base: Partial<IconConfig> = BASE_CONFIG;
  const own = Object.fromEntries(
    Object.entries(defaults).filter(([key, value]) => value !== base[key as keyof IconConfig]),
  );
  return { ...own, duration: defaults.duration };
}

const previews: IconPreview[] = icons.map(({ name, title, tags, aliases, categories, art, motion, defaults }) => ({
  name,
  title,
  tags,
  aliases,
  categories,
  art,
  motion,
  defaults: ownDefaults(defaults),
}));

/**
 * Every icon's hover-preview data (summary, motion, own defaults), for client
 * grids that list them all. The same objects on every call, so a payload that
 * lists an icon twice references it once.
 */
export function getIconPreviews(): readonly IconPreview[] {
  return previews;
}

/** Looks up an icon by its name (aliases are not resolved); a known IconName always finds one. */
export function getIcon(name: IconName): IconEntry;
export function getIcon(name: string): IconEntry | undefined;
export function getIcon(name: string): IconEntry | undefined {
  return iconsByName.get(name);
}

/** The categories at least one icon belongs to, in the fixed list's order. */
export function getCategories(): readonly Category[] {
  return CATEGORIES.filter((category) => icons.some((icon) => icon.categories.includes(category)));
}

/** The featured icons, by name. */
export function getFeaturedIcons(): readonly IconEntry[] {
  return icons.filter((icon) => icon.featured);
}

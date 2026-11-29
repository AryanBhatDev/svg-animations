// The icon catalog: every Lucide icon, built at build time from Lucide's
// published packages. Server-only in practice (it pulls ~1.5 MB of JSON):
// import it from Server Components, route handlers and generateStaticParams,
// then pass a single icon's data down to client components.
import iconNodes from "lucide-static/icon-nodes.json";
import iconTags from "lucide-static/tags.json";
import type { IconNode } from "@/lib/engine";
import iconAliases from "./aliases.json";

export type IconEntry = {
  /** Lucide's kebab-case name, e.g. "alarm-clock-check". */
  name: string;
  /** Shape nodes, `[tag, attrs][]`, in drawing order. */
  nodes: IconNode;
  tags: string[];
  /** Other names Lucide accepts for this icon, e.g. "alarm-check". */
  aliases: string[];
};

const nodesByName = iconNodes as unknown as Record<string, IconNode>;
const tagsByName = iconTags as Record<string, string[]>;
const aliasesByName = iconAliases as Record<string, string[]>;

const icons: IconEntry[] = Object.keys(nodesByName)
  .sort()
  .map((name) => ({
    name,
    nodes: nodesByName[name],
    tags: tagsByName[name] ?? [],
    aliases: aliasesByName[name] ?? [],
  }));

const iconsByName = new Map(icons.map((icon) => [icon.name, icon]));

/** Every Lucide icon, sorted by name. */
export function getAllIcons(): readonly IconEntry[] {
  return icons;
}

/** Looks up an icon by its canonical Lucide name (aliases are not resolved). */
export function getIcon(name: string): IconEntry | undefined {
  return iconsByName.get(name);
}

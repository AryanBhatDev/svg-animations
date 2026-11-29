// The editor list's search data: every icon's name, tags and aliases, without
// shape nodes. Loaded with a dynamic import, so it is one shared client chunk
// (~70 kB gzipped) fetched once and cached across every editor page, instead
// of being embedded in each statically generated page.
import iconTags from "lucide-static/tags.json";
import iconAliases from "@/lib/catalog/aliases.json";
import type { SearchableIcon } from "@/lib/icon-search";

const tagsByName = iconTags as Record<string, string[]>;
const aliasesByName = iconAliases as Record<string, string[]>;

export const iconIndex: SearchableIcon[] = Object.keys(tagsByName)
  .sort()
  .map((name) => ({
    name,
    tags: tagsByName[name],
    aliases: aliasesByName[name] ?? [],
    categories: [],
  }));

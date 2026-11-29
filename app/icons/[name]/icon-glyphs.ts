// Every icon's still shape for the editor sidebar, by name. Loaded with a
// dynamic import alongside the search index, so it is one shared client chunk
// (~110 kB gzipped) fetched once and cached across every editor page; the
// list shows names first and fills in the shapes when this arrives.
import iconNodes from "lucide-static/icon-nodes.json";
import type { IconNode } from "@/lib/engine";

export const iconGlyphs = iconNodes as unknown as Record<string, IconNode>;

// The library icons the site's own chrome draws (lib/site-icons.ts). No
// imports: scripts/build-icons.mjs reads this list to write
// lib/icons/site-sources.generated.ts, so a page that shows a search field or
// a copy button ships these few icons, not the whole catalog.

/** Still icons: search fields, buttons, links. */
export const INTERFACE_SITE_ICONS = [
  "search",
  "search-x",
  "x",
  "rotate-ccw",
  "undo",
  "play",
  "pause",
  "list",
  "layout-grid",
  "file-code",
  "copy",
  "chevron-down",
  "arrow-up-right",
] as const;

/** Icons the site plays through the Engine: the theme toggle, the arrow link, the copy check. */
export const ANIMATED_SITE_ICONS = ["sun", "moon", "arrow-right", "check"] as const;

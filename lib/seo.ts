// The site's metadata pieces that pages share. A page's `openGraph` or
// `twitter` replaces the root layout's object outright (Next merges metadata
// shallowly, per key), so every page builds them through pageMetadata to keep
// the site name, locale and card type.
import type { Metadata } from "next";
import type { IconEntry } from "@/lib/catalog";
import { THEME } from "@/lib/design/tokens.generated";
import { MOTION_LINES } from "@/lib/icons/motion-lines.generated";
import { site } from "@/lib/site";
import { SITE_URL } from "@/lib/site-url";

/** The page background of each theme (--bg in app/tokens.css), for browser chrome. */
export const THEME_COLORS = { dark: THEME.dark.bg, light: THEME.light.bg } as const;

export const OPEN_GRAPH_BASE = {
  siteName: site.name,
  locale: "en_US",
  type: "website",
} as const;

export const SITE_KEYWORDS = [
  "animated icons",
  "React icons",
  "SVG icons",
  "icon animation",
  "motion",
  "shadcn registry",
];

/**
 * A page's title, description, canonical path and the Open Graph and Twitter
 * objects that repeat them. `path` is the canonical: the route without its
 * query, so a tuned editor link (`/icons/bell?duration=1`) counts as the same page.
 */
export function pageMetadata({
  title,
  description,
  path,
  keywords,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
}): Metadata {
  return {
    title,
    description,
    ...(keywords && { keywords }),
    alternates: { canonical: path },
    openGraph: { ...OPEN_GRAPH_BASE, title, description, url: path },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** An icon page's title: its own title, said as what the page offers. */
export const iconPageTitle = (icon: Pick<IconEntry, "title">) => `${icon.title} animated icon`;

/**
 * An icon page's description, from the icon's own words: its motion line,
 * then what you can do with it, then its tags.
 */
export function iconDescription(icon: Pick<IconEntry, "name" | "title" | "tags">): string {
  // Mid-sentence after the colon: "Bell, an animated React icon: it rings."
  const line = MOTION_LINES[icon.name]?.replace(/^./, (c) => c.toLowerCase());
  const tags = icon.tags.slice(0, 4).join(", ");
  return [
    `${icon.title}, an animated React icon${line ? `: ${line}` : "."}`,
    "Tune its motion live and copy the component.",
    tags && `Also for: ${tags}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

const organization = { "@type": "Organization", name: site.name, url: `${SITE_URL}/` };

/**
 * The landing page's structured data: the site itself. No SearchAction: /icons
 * keeps its search in the page, not in a query param a link could fill in.
 */
export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: `${SITE_URL}/`,
    description: site.description,
    inLanguage: "en",
    publisher: organization,
  };
}

/**
 * An icon page's structured data: the icon as a creative work by Quiver. No
 * license is claimed (Quiver is not open source).
 */
export function iconJsonLd(icon: Pick<IconEntry, "name" | "title" | "tags">) {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: `${icon.title} animated icon`,
    description: iconDescription(icon),
    url: `${SITE_URL}/icons/${icon.name}`,
    keywords: icon.tags.join(", "),
    genre: "Animated icon",
    inLanguage: "en",
    creator: organization,
    isPartOf: { "@type": "WebSite", name: site.name, url: `${SITE_URL}/` },
  };
}

export function iconPageMetadata(icon: IconEntry): Metadata {
  return pageMetadata({
    title: iconPageTitle(icon),
    description: iconDescription(icon),
    path: `/icons/${icon.name}`,
    keywords: [...new Set([icon.name, icon.title.toLowerCase(), ...icon.tags, ...icon.aliases, "animated icon", "React"])],
  });
}

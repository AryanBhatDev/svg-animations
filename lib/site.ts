export const site = {
  name: "Quiver",
  /** The production home. Install commands and share links use SITE_URL (lib/site-url). */
  url: "https://quiver-svg.com",
  description:
    "Original animated icons: tune each one's motion in a live editor and copy a self-contained React component.",
} as const;

export const navLinks = [
  { href: "/icons", label: "Icons" },
  { href: "/docs", label: "Docs" },
] as const;

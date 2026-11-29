export const site = {
  name: "Quiver",
  /** The production home: the registry index's `homepage`. Install commands use SITE_URL (lib/site-url). */
  url: "https://quiver-svg.com",
  description:
    "Animate any Lucide icon with a live editor and copy a self-contained React component.",
  lucideUrl: "https://lucide.dev",
  lucideLicenseUrl: "https://lucide.dev/license",
} as const;

export const navLinks = [
  { href: "/icons", label: "Icons" },
  { href: "/docs", label: "Docs" },
] as const;

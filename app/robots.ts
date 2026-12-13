import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

// Everything public is crawlable except the dev contact sheet and the install
// API (/api/: JSON for the quiver-svg CLI, nothing a search result should
// show; disallowing it only keeps crawlers off it, the CLI ignores robots).
// /_next/ stays open so crawlers can render pages with their CSS and JS.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dev/", "/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

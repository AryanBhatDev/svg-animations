import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

// Everything public is crawlable except the dev contact sheet. The registry
// (/r/registry.json, /r/<name>.json) stays crawlable: it is the public install
// source the shadcn CLI and docs link to, holds nothing private, and blocking
// it would only hide what anyone can fetch. /_next/ stays open so crawlers can
// render pages with their CSS and JS.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dev/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

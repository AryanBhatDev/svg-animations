import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

/**
 * Search and AI crawlers named on purpose. `*` already lets them in; a group of
 * their own says so to the ones that look for their name, and keeps them in if
 * `*` is ever tightened. A named group replaces `*`, so it repeats its rules.
 */
export const NAMED_CRAWLERS = [
  // Search, including Google's AI Overviews and AI Mode (Googlebot) and Copilot (Bingbot).
  "Googlebot",
  "Googlebot-Image",
  "Bingbot",
  "DuckDuckBot",
  "Applebot",
  // AI search indexes: what ChatGPT, Claude and Perplexity cite.
  "OAI-SearchBot",
  "Claude-SearchBot",
  "PerplexityBot",
  // Pages an assistant opens because someone asked.
  "ChatGPT-User",
  "Claude-User",
  "Perplexity-User",
  "DuckAssistBot",
  "MistralAI-User",
  // Model training and grounding, so assistants know Quiver without a search.
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
  "Applebot-Extended",
  "Amazonbot",
  "meta-externalagent",
  "CCBot",
];

// Everything public is crawlable except the dev contact sheet and the install
// API (/api/: JSON for the quiver-svg CLI, nothing a search result should
// show; disallowing it only keeps crawlers off it, the CLI ignores robots).
// /_next/ stays open so crawlers can render pages with their CSS and JS.
export default function robots(): MetadataRoute.Robots {
  const access = { allow: "/", disallow: ["/dev/", "/api/"] };
  return {
    rules: [
      { userAgent: "*", ...access },
      { userAgent: NAMED_CRAWLERS, ...access },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

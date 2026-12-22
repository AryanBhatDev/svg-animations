import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { site } from "./lib/site";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default function config(phase: string): NextConfig {
  // Install commands and the share links inline NEXT_PUBLIC_SITE_URL at
  // build time. Unset, the server render points at localhost (browsers swap in
  // the page's origin after hydration), so say so loudly for a production build.
  if (phase === PHASE_PRODUCTION_BUILD && !process.env.NEXT_PUBLIC_SITE_URL) {
    console.warn(
      "\n⚠ NEXT_PUBLIC_SITE_URL is not set. Install commands will fall back to the page's origin in the browser " +
        `and to http://localhost:3000 in server-rendered HTML. Set NEXT_PUBLIC_SITE_URL=${site.url} ` +
        "for production builds (see .env.example).\n",
    );
  }
  return nextConfig;
}

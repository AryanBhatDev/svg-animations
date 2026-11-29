/**
 * `NEXT_PUBLIC_SITE_URL` without a trailing slash, or undefined when unset.
 * NEXT_PUBLIC_ vars are inlined at build time, so set it before `next build`
 * (see .env.example); next.config.ts warns when a production build lacks it.
 */
export const CONFIGURED_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || undefined;

/**
 * The site's public origin, no trailing slash: `NEXT_PUBLIC_SITE_URL`, or
 * http://localhost:3000 when it is unset. In the browser, prefer
 * `useSiteUrl()` (lib/registry), which falls back to the page's own origin.
 */
export const SITE_URL = CONFIGURED_SITE_URL ?? "http://localhost:3000";

/**
 * The site's public origin, no trailing slash: `NEXT_PUBLIC_SITE_URL`, or
 * http://localhost:3000 when it is unset. NEXT_PUBLIC_ vars are inlined at build
 * time, so set it before `next build` (see .env.example).
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

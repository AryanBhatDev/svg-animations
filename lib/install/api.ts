// The install API under /api/v1 (server-side: loads the catalog). The
// quiver-svg CLI reads it: `GET /api/v1/icons` lists every icon, and
// `GET /api/v1/icons/<name>?<share-link params>` is one icon's generated
// component for the config in the query (the editor's share-link params).
// The response shapes are a contract with the CLI: change them only together.
import { getAllIcons, getIcon } from "@/lib/catalog";
import { componentName, generateComponent } from "@/lib/engine";
import { configFromSearchParams } from "@/lib/url-state";

/** One entry of `GET /api/v1/icons`. */
export type IconListEntry = { name: string; title: string };

/** `GET /api/v1/icons`. */
export type IconList = { icons: IconListEntry[] };

/** `GET /api/v1/icons/<name>`: the file the CLI writes, and what it needs installed. */
export type IconFile = {
  name: string;
  componentName: string;
  /** `<name>.tsx`, written into the project's icons directory. */
  fileName: string;
  dependencies: string[];
  content: string;
};

/** `{ error }`, with a 404 for an unknown icon. */
export type ApiError = { error: string };

/**
 * Headers for a response with the default config (the list, and an icon
 * without a query): public JSON that any client (the CLI, a browser) may
 * read. Contents change only with a deploy (a new icon or an Engine upgrade),
 * so a CDN keeps them a day and serves a stale copy for up to a week while it
 * refetches. Browsers get a short max-age.
 */
export const API_HEADERS = {
  "Cache-Control": "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800",
  "Access-Control-Allow-Origin": "*",
} as const;

/**
 * Headers for a tuned icon (`/api/v1/icons/<name>?<params>`). Some CDNs key
 * their cache on the pathname alone (see Next's CDN caching guide), so a
 * shared copy could hand every tuned install the default component: keep
 * these out of shared caches and let only the client hold them briefly.
 */
export const TUNED_API_HEADERS = {
  "Cache-Control": "private, max-age=300",
  "Access-Control-Allow-Origin": "*",
} as const;

/** Headers for an error: readable cross-origin, never cached by a CDN. */
export const ERROR_API_HEADERS = {
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
} as const;

/** The headers for an icon requested with `params`. */
export function apiHeaders(params: URLSearchParams) {
  return params.size > 0 ? TUNED_API_HEADERS : API_HEADERS;
}

/** Every icon of the catalog, by name and title. */
export function iconList(): IconList {
  return { icons: getAllIcons().map(({ name, title }) => ({ name, title })) };
}

/** The icon's file with the config parsed from `params` (no params: its defaults), or undefined for an unknown icon. */
export async function iconFile(name: string, params: URLSearchParams): Promise<IconFile | undefined> {
  const icon = getIcon(name);
  if (!icon) return undefined;
  const config = configFromSearchParams(params, icon);
  const content = await generateComponent({ name, art: icon.art, motion: icon.motion, config });
  return { name, componentName: componentName(name), fileName: `${name}.tsx`, dependencies: ["motion"], content };
}

// shadcn registry items for the routes under /r (server-side: loads the
// catalog). Schema: https://ui.shadcn.com/schema/registry-item.json. Each item
// is one icon's generated component for the config in the query string (the
// same params as the editor's share link).
import { getAllIcons, getIcon } from "@/lib/catalog";
import { componentName, generateComponent } from "@/lib/engine";
import { site } from "@/lib/site";
import { configFromSearchParams } from "@/lib/url-state";

type RegistryFile = {
  path: string;
  type: "registry:component";
  /** `@components/` resolves to the installing project's `aliases.components` (components.json). */
  target: string;
  content?: string;
};

export type RegistryItem = {
  $schema?: string;
  name: string;
  type: "registry:component";
  title: string;
  description: string;
  dependencies: string[];
  files: RegistryFile[];
};

export type Registry = {
  $schema: string;
  name: string;
  homepage: string;
  items: RegistryItem[];
};

/**
 * Response headers for a registry document with the default config (the index
 * and `/r/<icon>.json` without a query): public JSON that any client (the
 * shadcn CLI, a browser) may read. Contents change only with a deploy (a
 * new icon or an Engine upgrade), so a CDN keeps them a day and serves a stale copy
 * for up to a week while it refetches. The CLI never caches, so browsers get
 * a short max-age.
 */
export const REGISTRY_HEADERS = {
  "Cache-Control": "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800",
  "Access-Control-Allow-Origin": "*",
} as const;

/**
 * Headers for a tuned item (`/r/<icon>.json?<params>`). Some CDNs key their
 * cache on the pathname alone (see Next's CDN caching guide), so a shared copy
 * could hand every tuned install the default component: keep these out of
 * shared caches and let only the client hold them briefly.
 */
export const TUNED_REGISTRY_HEADERS = {
  "Cache-Control": "private, max-age=300",
  "Access-Control-Allow-Origin": "*",
} as const;

/** The headers for a registry item requested with `params`. */
export function registryHeaders(params: URLSearchParams) {
  return params.size > 0 ? TUNED_REGISTRY_HEADERS : REGISTRY_HEADERS;
}

function entry(name: string, title: string): RegistryItem {
  return {
    name,
    type: "registry:component",
    title: componentName(name),
    description: `${title}: an animated icon from ${site.name}.`,
    dependencies: ["motion"],
    files: [{ path: `components/icons/${name}.tsx`, type: "registry:component", target: `@components/icons/${name}.tsx` }],
  };
}

/** The registry item for `name` with the config parsed from `params` (no params: the icon's defaults), or undefined for an unknown icon. */
export async function registryItem(name: string, params: URLSearchParams): Promise<RegistryItem | undefined> {
  const icon = getIcon(name);
  if (!icon) return undefined;
  const config = configFromSearchParams(params, icon);
  const content = await generateComponent({ name, art: icon.art, motion: icon.motion, config });
  const item = entry(name, icon.title);
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    ...item,
    files: item.files.map((file) => ({ ...file, content })),
  };
}

/** The registry index (/r/registry.json): every icon, default config, no file contents. */
export function registryIndex(): Registry {
  return {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: site.name.toLowerCase(),
    homepage: site.url,
    items: getAllIcons().map((icon) => entry(icon.name, icon.title)),
  };
}

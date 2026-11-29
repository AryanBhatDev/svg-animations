// Install commands for the shadcn-compatible registry the site serves at
// /r/<icon>.json (app/r/[item]/route.ts). Client-safe: it does not load the
// icon catalog. The registry items themselves are built in ./item.ts.
import type { AnimatedIconConfig } from "@/lib/config";
import { SITE_URL } from "@/lib/site-url";
import { configToSearchParams } from "@/lib/url-state";

export type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

export const PACKAGE_MANAGERS: readonly PackageManager[] = ["npm", "pnpm", "yarn", "bun"];

/** How each package manager runs a package without installing it. */
const RUNNERS: Record<PackageManager, string> = {
  npm: "npx",
  pnpm: "pnpm dlx",
  yarn: "yarn dlx",
  bun: "bunx --bun",
};

export type InstallOptions = {
  /** Lucide's kebab-case icon name. */
  name: string;
  config: AnimatedIconConfig;
  /** Origin to point at; defaults to SITE_URL (NEXT_PUBLIC_SITE_URL). */
  siteUrl?: string;
};

/** The registry item's URL: `<site>/r/<name>.json`, plus the share-link query when the config isn't the default. */
export function registryItemUrl({ name, config, siteUrl = SITE_URL }: InstallOptions): string {
  const query = configToSearchParams(config);
  return `${siteUrl.replace(/\/+$/, "")}/r/${name}.json${query ? `?${query}` : ""}`;
}

/**
 * `npx shadcn@latest add <registry item URL>` (or another package manager's
 * equivalent). A URL with a query is double-quoted: unquoted, `?` is a glob in
 * zsh and `&` backgrounds the command.
 */
export function installCommand(options: InstallOptions, packageManager: PackageManager = "npm"): string {
  const url = registryItemUrl(options);
  return `${RUNNERS[packageManager]} shadcn@latest add ${url.includes("?") ? `"${url}"` : url}`;
}

/** How each package manager adds a dependency. */
const ADDERS: Record<PackageManager, string> = {
  npm: "npm i",
  pnpm: "pnpm add",
  yarn: "yarn add",
  bun: "bun add",
};

/** `npm i <pkg>` and its equivalent per package manager (the manual install's first step). */
export function dependencyInstallCommands(pkg: string): Record<PackageManager, string> {
  return Object.fromEntries(PACKAGE_MANAGERS.map((pm) => [pm, `${ADDERS[pm]} ${pkg}`])) as Record<
    PackageManager,
    string
  >;
}

/** installCommand for every package manager. */
export function installCommands(options: InstallOptions): Record<PackageManager, string> {
  return Object.fromEntries(PACKAGE_MANAGERS.map((pm) => [pm, installCommand(options, pm)])) as Record<
    PackageManager,
    string
  >;
}

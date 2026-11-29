// Install commands for Quiver's shadcn registry, served at /r/<icon>.json
// (app/r/[item]/route.ts) under the @quiver-svg namespace. Client-safe: it does
// not load the icon catalog. The registry items themselves are built in ./item.ts.
//
// A namespace name can't carry a config, so the default config installs by
// name (`@quiver-svg/<icon>`, after a one-time `registry add`) and a tuned
// config installs from its direct URL (`<site>/r/<icon>.json?<params>`).
import type { AnimatedIconConfig } from "@/lib/config";
import { SITE_URL } from "@/lib/site-url";
import { configToSearchParams } from "@/lib/url-state";

/** The shadcn namespace consumers register Quiver under. */
export const REGISTRY_NAMESPACE = "@quiver-svg";

export type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

export const PACKAGE_MANAGERS: readonly PackageManager[] = ["npm", "pnpm", "yarn", "bun"];

/** How each package manager runs a package without installing it. */
const RUNNERS: Record<PackageManager, string> = {
  npm: "npx",
  pnpm: "pnpm dlx",
  yarn: "yarn dlx",
  bun: "bunx --bun",
};

const shadcn = (pm: PackageManager, args: string) => `${RUNNERS[pm]} shadcn@latest ${args}`;
const origin = (siteUrl: string) => siteUrl.replace(/\/+$/, "");

const perManager = (command: (pm: PackageManager) => string) =>
  Object.fromEntries(PACKAGE_MANAGERS.map((pm) => [pm, command(pm)])) as Record<PackageManager, string>;

/** The namespace's URL template: `<site>/r/{name}.json` (shadcn fills in `{name}`). */
export function registryTemplate(siteUrl: string = SITE_URL): string {
  return `${origin(siteUrl)}/r/{name}.json`;
}

/** The one-time setup: `npx shadcn@latest registry add @quiver-svg=<template>`. */
export function namespaceCommand(packageManager: PackageManager = "npm", siteUrl: string = SITE_URL): string {
  return shadcn(packageManager, `registry add ${REGISTRY_NAMESPACE}=${registryTemplate(siteUrl)}`);
}

/** namespaceCommand for every package manager. */
export function namespaceCommands(siteUrl: string = SITE_URL): Record<PackageManager, string> {
  return perManager((pm) => namespaceCommand(pm, siteUrl));
}

/** The same setup by hand: the `registries` entry for components.json, as formatted JSON. */
export function componentsJsonRegistries(siteUrl: string = SITE_URL): string {
  return JSON.stringify({ registries: { [REGISTRY_NAMESPACE]: registryTemplate(siteUrl) } }, null, 2);
}

/** `npx shadcn@latest add @quiver-svg/<a> @quiver-svg/<b> …`: default-config icons by name. */
export function addCommand(names: readonly string[], packageManager: PackageManager = "npm"): string {
  return shadcn(packageManager, `add ${names.map((name) => `${REGISTRY_NAMESPACE}/${name}`).join(" ")}`);
}

export type InstallOptions = {
  /** Lucide's kebab-case icon name. */
  name: string;
  config: AnimatedIconConfig;
  /** Origin to point at; defaults to SITE_URL (NEXT_PUBLIC_SITE_URL). */
  siteUrl?: string;
};

/** True when the config is the default, so the icon installs by its namespaced name. */
export function installsByName(config: AnimatedIconConfig): boolean {
  return configToSearchParams(config) === "";
}

/** The registry item's URL: `<site>/r/<name>.json`, plus the share-link query when the config isn't the default. */
export function registryItemUrl({ name, config, siteUrl = SITE_URL }: InstallOptions): string {
  const query = configToSearchParams(config);
  return `${origin(siteUrl)}/r/${name}.json${query ? `?${query}` : ""}`;
}

/**
 * The shadcn command that installs the icon as configured: `@quiver-svg/<name>`
 * for the default config, otherwise the direct registry item URL. That URL
 * has a query, so it is double-quoted: unquoted, `?` is a glob in zsh and `&`
 * backgrounds the command.
 */
export function installCommand(options: InstallOptions, packageManager: PackageManager = "npm"): string {
  if (installsByName(options.config)) return addCommand([options.name], packageManager);
  return shadcn(packageManager, `add "${registryItemUrl(options)}"`);
}

/** installCommand for every package manager. */
export function installCommands(options: InstallOptions): Record<PackageManager, string> {
  return perManager((pm) => installCommand(options, pm));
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
  return perManager((pm) => `${ADDERS[pm]} ${pkg}`);
}

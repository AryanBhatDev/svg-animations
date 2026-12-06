// Install commands for Quiver's shadcn registry, served at /r/<icon>.json
// (app/r/[item]/route.ts) under the @quiver-svg namespace. Client-safe: it does
// not load the icon catalog. The registry items themselves are built in ./item.ts.
//
// A namespace name can't carry a config, so the default config installs by
// name (`@quiver-svg/<icon>`, after a one-time `registry add`) and a tuned
// config installs from its direct URL (`<site>/r/<icon>.json?<params>`).
import type { IconConfig, IconTuning } from "@/lib/config";
import { SITE_URL } from "@/lib/site-url";
import { configToSearchParams } from "@/lib/url-state";

/** The shadcn namespace consumers register Quiver under. */
export const REGISTRY_NAMESPACE = "@quiver-svg";

/** How each package manager runs a package without installing it, and adds a dependency. */
const PACKAGE_MANAGER_COMMANDS = {
  npm: { run: "npx", add: "npm i" },
  pnpm: { run: "pnpm dlx", add: "pnpm add" },
  yarn: { run: "yarn dlx", add: "yarn add" },
  bun: { run: "bunx --bun", add: "bun add" },
} as const satisfies Record<string, { run: string; add: string }>;

export type PackageManager = keyof typeof PACKAGE_MANAGER_COMMANDS;

export const PACKAGE_MANAGERS = Object.keys(PACKAGE_MANAGER_COMMANDS) as readonly PackageManager[];

/** A command for every package manager, keyed by package manager. */
const perPackageManager = (command: (pm: PackageManager) => string) =>
  Object.fromEntries(PACKAGE_MANAGERS.map((pm) => [pm, command(pm)])) as Record<PackageManager, string>;

const shadcn = (pm: PackageManager, args: string) => `${PACKAGE_MANAGER_COMMANDS[pm].run} shadcn@latest ${args}`;
const origin = (siteUrl: string) => siteUrl.replace(/\/+$/, "");

/** The namespace's URL template: `<site>/r/{name}.json` (shadcn fills in `{name}`). */
export function registryTemplate(siteUrl: string = SITE_URL): string {
  return `${origin(siteUrl)}/r/{name}.json`;
}

/** The one-time setup: `npx shadcn@latest registry add @quiver-svg=<template>`. Like every command builder here, the package manager is the last argument and defaults to npm. */
export function namespaceCommand(siteUrl: string = SITE_URL, packageManager: PackageManager = "npm"): string {
  return shadcn(packageManager, `registry add ${REGISTRY_NAMESPACE}=${registryTemplate(siteUrl)}`);
}

/** namespaceCommand for every package manager. */
export function namespaceCommands(siteUrl: string = SITE_URL): Record<PackageManager, string> {
  return perPackageManager((pm) => namespaceCommand(siteUrl, pm));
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
  /** The icon's kebab-case name. */
  name: string;
  config: IconConfig;
  /** The icon's own defaults: values equal to them stay out of the URL. */
  defaults: IconConfig;
  /** Origin to point at; defaults to SITE_URL (NEXT_PUBLIC_SITE_URL). */
  siteUrl?: string;
};

/** True when the config is the default, so the icon installs by its namespaced name. */
export function installsByName(config: IconConfig, { defaults }: Pick<IconTuning, "defaults">): boolean {
  return configToSearchParams(config, { defaults }) === "";
}

/** The registry item's URL: `<site>/r/<name>.json`, plus the share-link query when the config isn't the default. */
export function registryItemUrl({ name, config, defaults, siteUrl = SITE_URL }: InstallOptions): string {
  const query = configToSearchParams(config, { defaults });
  return `${origin(siteUrl)}/r/${name}.json${query ? `?${query}` : ""}`;
}

/**
 * The shadcn command that installs the icon as configured: `@quiver-svg/<name>`
 * for the default config, otherwise the direct registry item URL. That URL
 * has a query, so it is double-quoted: unquoted, `?` is a glob in zsh and `&`
 * backgrounds the command.
 */
export function installCommand(options: InstallOptions, packageManager: PackageManager = "npm"): string {
  if (installsByName(options.config, options)) return addCommand([options.name], packageManager);
  return shadcn(packageManager, `add "${registryItemUrl(options)}"`);
}

/** installCommand for every package manager. */
export function installCommands(options: InstallOptions): Record<PackageManager, string> {
  return perPackageManager((pm) => installCommand(options, pm));
}

/** `npm i <pkg>` and its equivalent per package manager (the manual install's first step). */
export function dependencyInstallCommands(pkg: string): Record<PackageManager, string> {
  return perPackageManager((pm) => `${PACKAGE_MANAGER_COMMANDS[pm].add} ${pkg}`);
}

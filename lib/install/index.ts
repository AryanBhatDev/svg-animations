// Install commands for the quiver-svg CLI. Client-safe: it does not load the
// icon catalog (the API the CLI reads is in ./api.ts, served under /api/v1).
//
// The default config installs by name (`npx quiver-svg@latest add <name>`).
// A name can't carry a config, so a tuned config installs from the editor's
// own share link (`<site>/icons/<name>?<params>`): the CLI takes the link's
// origin as the API origin, its last path segment as the icon name, and
// forwards its query.
import type { IconConfig, IconTuning } from "@/lib/config";
import { SITE_URL } from "@/lib/site-url";
import { configToSearchParams, editorHref } from "@/lib/url-state";

/** The CLI's npm package. */
export const CLI_PACKAGE = "quiver-svg";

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

/** `npx quiver-svg@latest <args>`, per package manager. */
export function cliCommand(args: string, packageManager: PackageManager = "npm"): string {
  return `${PACKAGE_MANAGER_COMMANDS[packageManager].run} ${CLI_PACKAGE}@latest ${args}`;
}

const origin = (siteUrl: string) => siteUrl.replace(/\/+$/, "");

/** `npx quiver-svg@latest add <a> <b> …`: default-config icons by name. Like every command builder here, the package manager is the last argument and defaults to npm. */
export function addCommand(names: readonly string[], packageManager: PackageManager = "npm"): string {
  return cliCommand(`add ${names.join(" ")}`, packageManager);
}

/** `npx quiver-svg@latest list`: every icon's name. */
export function listCommand(packageManager: PackageManager = "npm"): string {
  return cliCommand("list", packageManager);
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

/** True when the config is the default, so the icon installs by name. */
export function installsByName(config: IconConfig, { defaults }: Pick<IconTuning, "defaults">): boolean {
  return configToSearchParams(config, { defaults }) === "";
}

/** The editor's share link for the config: `<site>/icons/<name>`, plus its query when the config isn't the default. */
export function shareLink({ name, config, defaults, siteUrl = SITE_URL }: InstallOptions): string {
  return `${origin(siteUrl)}${editorHref(name, configToSearchParams(config, { defaults }))}`;
}

/**
 * The CLI command that installs the icon as configured: its name for the
 * default config, otherwise the editor's share link. That link has a query,
 * so it is double-quoted: unquoted, `?` is a glob in zsh and `&` backgrounds
 * the command.
 */
export function installCommand(options: InstallOptions, packageManager: PackageManager = "npm"): string {
  if (installsByName(options.config, options)) return addCommand([options.name], packageManager);
  return cliCommand(`add "${shareLink(options)}"`, packageManager);
}

/** installCommand for every package manager. */
export function installCommands(options: InstallOptions): Record<PackageManager, string> {
  return perPackageManager((pm) => installCommand(options, pm));
}

/** `npm i <pkg>` and its equivalent per package manager (the manual install's first step). */
export function dependencyInstallCommands(pkg: string): Record<PackageManager, string> {
  return perPackageManager((pm) => `${PACKAGE_MANAGER_COMMANDS[pm].add} ${pkg}`);
}

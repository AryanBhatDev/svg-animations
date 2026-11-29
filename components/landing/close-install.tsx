"use client";
import { CopyButton } from "@/components/site/copy-button";
import { addCommand, namespaceCommand } from "@/lib/registry";
import { useSiteUrl } from "@/lib/registry/use-site-url";

/**
 * The closing install snippet: register the @quiver-svg namespace once, then
 * add an icon by name. Client-side so the template uses the page's origin
 * when NEXT_PUBLIC_SITE_URL is unset.
 */
export function CloseInstall({ name, label }: { name: string; label: string }) {
  const siteUrl = useSiteUrl();
  const commands = `${namespaceCommand("npm", siteUrl)}\n${addCommand([name])}`;
  return (
    <div data-ui className="code-block close-install">
      <div className="code-block__bar">
        <span>{label}</span>
        <CopyButton text={commands} label="install commands" />
      </div>
      <pre tabIndex={0} aria-label="Install commands">
        <code>{commands}</code>
      </pre>
    </div>
  );
}

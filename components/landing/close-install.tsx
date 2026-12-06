"use client";
import { CodeBlock } from "@/components/site/code-block";
import { CommandText } from "@/components/site/command-text";
import { addCommand, namespaceCommand } from "@/lib/registry";
import { useSiteUrl } from "@/lib/registry/use-site-url";

/**
 * The closing install snippet: register the @quiver-svg namespace once, then
 * add an icon by name. Client-side so the template uses the page's origin
 * when NEXT_PUBLIC_SITE_URL is unset.
 */
export function CloseInstall({ name, label }: { name: string; label: string }) {
  const siteUrl = useSiteUrl();
  const commands = `${namespaceCommand(siteUrl)}\n${addCommand([name])}`;
  return (
    <CodeBlock
      data-ui
      className="close-install"
      bar={<span>{label}</span>}
      copy={commands}
      copyLabel="install commands"
      label="Install commands"
    >
      <CommandText>{commands}</CommandText>
    </CodeBlock>
  );
}

"use client";
import { CodeBlock } from "@/components/site/code-block";
import { CommandText } from "@/components/site/command-text";
import { addCommand } from "@/lib/install";

/** The closing install snippet: add an icon by name with the quiver-svg CLI. */
export function CloseInstall({ name, label }: { name: string; label: string }) {
  const command = addCommand([name]);
  return (
    <CodeBlock
      data-ui
      className="close-install"
      bar={<span>{label}</span>}
      copy={command}
      copyLabel="install command"
      label="Install command"
    >
      <CommandText>{command}</CommandText>
    </CodeBlock>
  );
}

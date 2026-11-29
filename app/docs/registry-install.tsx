"use client";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/site/copy-button";
import { type AnimatedIconConfig, defaultConfig } from "@/lib/config";
import {
  addCommand,
  componentsJsonRegistries,
  installCommand,
  namespaceCommand,
  REGISTRY_NAMESPACE,
} from "@/lib/registry";
import { useSiteUrl } from "@/lib/registry/use-site-url";

const EXAMPLE_ICONS = ["sparkles", "bell-ring"];
const TUNED: AnimatedIconConfig = { ...defaultConfig, trigger: "loop" };

/**
 * The shadcn install steps for /docs: register the namespace once, add icons
 * by name, or add a tuned icon from its URL. Client-side so the commands use
 * the page's origin when NEXT_PUBLIC_SITE_URL is unset.
 */
export function RegistryInstall() {
  const siteUrl = useSiteUrl();
  return (
    <>
      <P>
        Quiver is a shadcn registry. Every Lucide icon is in it, under its Lucide name, as the generated component with
        the default settings. In a project set up for shadcn (one with a <Code>components.json</Code>; run{" "}
        <Code>npx shadcn@latest init</Code> first if not), register the <Code>{REGISTRY_NAMESPACE}</Code> namespace
        once:
      </P>
      <CodeBlock label="Terminal" aria="Registry setup command">
        {namespaceCommand("npm", siteUrl)}
      </CodeBlock>
      <P spaced>
        That writes this entry into <Code>components.json</Code>. You can add it by hand instead:
      </P>
      <CodeBlock label="components.json" aria="components.json registries entry">
        {componentsJsonRegistries(siteUrl)}
      </CodeBlock>
      <P spaced>
        Then add one icon or several by name. Each lands in <Code>components/icons/&lt;name&gt;.tsx</Code> (your{" "}
        <Code>components</Code> alias), and the CLI installs <Code>motion</Code>, the only dependency.
      </P>
      <CodeBlock label="Terminal" aria="Install command">
        {addCommand(EXAMPLE_ICONS)}
      </CodeBlock>
      <CodeBlock label="Example.tsx" aria="Using installed icons">
        {`import { Sparkles } from "@/components/icons/sparkles";\nimport { BellRing } from "@/components/icons/bell-ring";\n\nexport function Example() {\n  return (\n    <>\n      <Sparkles size={32} />\n      <BellRing size={32} />\n    </>\n  );\n}`}
      </CodeBlock>
      <P spaced>
        A namespace name can&apos;t carry settings, so an icon you tuned in the editor installs from its own URL (the
        editor&apos;s CLI tab shows it). It needs no namespace. For example, the bell ring on loop:
      </P>
      <CodeBlock label="Terminal" aria="Tuned install command">
        {installCommand({ name: "bell-ring", config: TUNED, siteUrl })}
      </CodeBlock>
    </>
  );
}

function P({ children, spaced = false }: { children: ReactNode; spaced?: boolean }) {
  return <p className={`${spaced ? "mt-6 " : ""}mb-4 leading-7 text-pretty text-ink-2`}>{children}</p>;
}

function Code({ children }: { children: ReactNode }) {
  return <code className="code-inline">{children}</code>;
}

function CodeBlock({ label, aria, children }: { label: string; aria: string; children: string }) {
  return (
    <div className="code-block mt-6">
      <div className="code-block__bar">
        <span className="font-mono">{label}</span>
        <CopyButton text={children} label={aria.toLowerCase()} />
      </div>
      <pre tabIndex={0} aria-label={aria}>
        <code>{children}</code>
      </pre>
    </div>
  );
}

"use client";
import type { AnimatedIconConfig } from "@/lib/config";
import { customConfig } from "@/lib/custom";
import {
  addCommand,
  componentsJsonRegistries,
  installCommand,
  namespaceCommand,
  REGISTRY_NAMESPACE,
} from "@/lib/registry";
import { useSiteUrl } from "@/lib/registry/use-site-url";
import { Code, CodeBlock, P } from "./prose";

const EXAMPLE_ICONS = ["sparkles", "bell-ring"];
// bell-ring's Custom animation, tuned to loop.
const TUNED: AnimatedIconConfig = { ...customConfig("bell-ring"), trigger: "loop" };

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
        Quiver is a shadcn registry. Every Lucide icon is in it, under its Lucide name, as the generated component playing its
        own Custom animation. In a project set up for shadcn (one with a <Code>components.json</Code>; run{" "}
        <Code>npx shadcn@latest init</Code> first if not), register the <Code>{REGISTRY_NAMESPACE}</Code> namespace
        once:
      </P>
      <CodeBlock label="Terminal" aria="Registry setup command">
        {namespaceCommand(siteUrl)}
      </CodeBlock>
      <P>
        That writes this entry into <Code>components.json</Code>. You can add it by hand instead:
      </P>
      <CodeBlock label="components.json" aria="components.json registries entry">
        {componentsJsonRegistries(siteUrl)}
      </CodeBlock>
      <P>
        Then add one icon or several by name. Each lands in <Code>components/icons/&lt;name&gt;.tsx</Code> (your{" "}
        <Code>components</Code> alias), and the CLI installs <Code>motion</Code>, the only dependency.
      </P>
      <CodeBlock label="Terminal" aria="Install command">
        {addCommand(EXAMPLE_ICONS)}
      </CodeBlock>
      <CodeBlock label="Example.tsx" aria="Using installed icons">
        {`import { Sparkles } from "@/components/icons/sparkles";\nimport { BellRing } from "@/components/icons/bell-ring";\n\nexport function Example() {\n  return (\n    <>\n      <Sparkles size={32} />\n      <BellRing size={32} />\n    </>\n  );\n}`}
      </CodeBlock>
      <P>
        A namespace name can&apos;t carry settings, so an icon you tuned in the editor installs from its own URL (the
        editor&apos;s CLI tab shows it). It needs no namespace. For example, the bell ring on loop:
      </P>
      <CodeBlock label="Terminal" aria="Tuned install command">
        {installCommand({ name: "bell-ring", config: TUNED, siteUrl })}
      </CodeBlock>
    </>
  );
}

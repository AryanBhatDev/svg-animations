"use client";
import type { IconConfig } from "@/lib/config";
import { addCommand, installCommand, listCommand } from "@/lib/install";
import { useSiteUrl } from "@/lib/install/use-site-url";
import { Code, CodeBlock, P, RefTable } from "./prose";

const EXAMPLE_ICONS = ["bell"];

const FLAGS = [
  { flag: "--dir <path>", detail: "Write the files into this directory instead of components/icons." },
  { flag: "--overwrite", detail: "Replace a file that is already there (otherwise the CLI leaves it and says so)." },
  { flag: "--no-install", detail: "Write the files only; don't install motion." },
];

/**
 * The quiver-svg CLI install steps for /docs: add icons by name, or add a
 * tuned icon from its editor link. Client-side so the tuned command uses the
 * page's origin when NEXT_PUBLIC_SITE_URL is unset.
 */
export function CliInstall({ defaults }: { defaults: IconConfig }) {
  const siteUrl = useSiteUrl();
  return (
    <>
      <P>
        Every icon installs with one command, run in your project. It writes the generated component, playing its
        own motion, to <Code>components/icons/&lt;name&gt;.tsx</Code> (<Code>src/components/icons/</Code> in a
        project with a <Code>src</Code> folder), and installs <Code>motion</Code>, the only dependency, if it&apos;s
        missing. Name several icons to add them all at once.
      </P>
      <CodeBlock label="Terminal" aria="Install command">
        {addCommand(EXAMPLE_ICONS)}
      </CodeBlock>
      <CodeBlock label="Example.tsx" aria="Using installed icons">
        {`import { BellIcon } from "@/components/icons/bell";\n\nexport function Example() {\n  return <BellIcon size={32} />;\n}`}
      </CodeBlock>
      <P>
        An icon you tuned in the editor installs from the editor&apos;s own link, which carries your settings (the
        editor&apos;s CLI tab shows the command). Keep the quotes: the link&apos;s <Code>?</Code> and{" "}
        <Code>&amp;</Code> mean something else to a shell. For example, the bell ringing on a loop:
      </P>
      <CodeBlock label="Terminal" aria="Tuned install command">
        {installCommand({ name: "bell", config: { ...defaults, trigger: "mount", loop: true }, defaults, siteUrl })}
      </CodeBlock>
      <RefTable
        head={["Flag", "What it does"]}
        rows={FLAGS.map(({ flag, detail }) => ({ key: flag, name: <Code>{flag}</Code>, detail }))}
      />
      <P>To see every icon&apos;s name:</P>
      <CodeBlock label="Terminal" aria="List command">
        {listCommand()}
      </CodeBlock>
    </>
  );
}

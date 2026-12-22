// llms.txt (llmstxt.org): the site in plain Markdown for AI assistants. What
// Quiver is, how to install an icon, and a link and motion line for each one.
// It reads nothing at request time, so the build prerenders it.
import { getAllIcons, getCategories } from "@/lib/catalog";
import { addCommand } from "@/lib/install";
import { MOTION_LINES } from "@/lib/icons/motion-lines.generated";
import { site } from "@/lib/site";
import { SITE_URL } from "@/lib/site-url";

export function GET() {
  const icons = getAllIcons();
  const text = `# ${site.name}

> ${icons.length} original animated icons for React in ${getCategories().length} categories. Each icon has one motion designed for what it is (a bell rings, a gear turns) and installs as one self-contained TypeScript or JavaScript file that depends only on react and motion.

- Install an icon: \`${addCommand(["bell"])}\`. The file is written into your project and is yours to edit.
- Use it: \`import { BellIcon } from "@/components/icons/bell"\`, then \`<BellIcon size={32} />\`.
- Props cover the trigger (hover, click, in view, mount, manual), loop, duration, easing, delay, intensity, size, colour and stroke width.
- Every icon respects prefers-reduced-motion.
- No account is needed.

## Pages

- [Home](${SITE_URL}/): what ${site.name} is, with live demos
- [Icons](${SITE_URL}/icons): search and browse every icon
- [Docs](${SITE_URL}/docs): install, props, triggers, loop, ref control, reduced motion

## Icons

${icons.map(({ name, title }) => `- [${title}](${SITE_URL}/icons/${name})${MOTION_LINES[name] ? `: ${MOTION_LINES[name]}` : ""}`).join("\n")}
`;
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}

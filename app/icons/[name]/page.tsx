import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllIcons, getIcon, getIconSummaries } from "@/lib/catalog";
import { componentName } from "@/lib/engine";
import { Editor } from "./editor";

// Every editor page is fully static. This also makes an unknown icon name a
// real 404: Next renders the page before responding instead of streaming a
// fallback shell with a 200 first.
export const ensureStatic = "navigation";

// Switching icons from the editor's list may wait for the (static) page
// rather than show a Suspense fallback first. Reading `params` inside
// <Suspense> would make navigations "instant", but it streams a 200 before
// notFound() can set a 404 for an unknown icon.
export const instant = false;

export function generateStaticParams() {
  return getAllIcons().map((icon) => ({ name: icon.name }));
}

export async function generateMetadata({ params }: PageProps<"/icons/[name]">): Promise<Metadata> {
  const { name } = await params;
  if (!getIcon(name)) return {};
  return {
    title: `${componentName(name)} animated icon`,
    description: `Tune the animated ${name} icon and copy a self-contained React component.`,
  };
}

export default async function IconPage({ params }: PageProps<"/icons/[name]">) {
  const { name } = await params;
  const icon = getIcon(name);
  if (!icon) notFound();

  // Keyed so an editor never carries one icon's state over to another.
  return <Editor key={icon.name} icon={icon} icons={getIconSummaries()} />;
}

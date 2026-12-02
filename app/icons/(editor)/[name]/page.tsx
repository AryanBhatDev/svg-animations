import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllIcons, getIcon } from "@/lib/catalog";
import { JsonLd } from "@/components/site/json-ld";
import { iconJsonLd, iconPageMetadata } from "@/lib/seo";
import { EditorIcon } from "../editor-store";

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
  const icon = getIcon(name);
  return icon ? iconPageMetadata(icon) : {};
}

export default async function IconPage({ params }: PageProps<"/icons/[name]">) {
  const { name } = await params;
  const icon = getIcon(name);
  if (!icon) notFound();

  // The page's only output: its icon, for the workbench the layout renders.
  return (
    <>
      <JsonLd data={iconJsonLd(icon)} />
      <EditorIcon icon={icon} />
    </>
  );
}

import type { NextRequest } from "next/server";
import { registryHeaders, registryItem } from "@/lib/registry/item";

// /r/<icon>.json?<share-link params>: a shadcn registry item, so
// `npx shadcn@latest add @quiver-svg/<icon>` (the namespace's {name} template)
// or `npx shadcn@latest add "<this URL>"` installs the icon's generated
// component. It reads the query, so it runs per request; only the default
// (no query) is cached by a CDN, since some CDNs ignore the query in the key.
export async function GET(request: NextRequest, { params }: RouteContext<"/r/[item]">) {
  const { item: file } = await params;
  const name = file.endsWith(".json") ? file.slice(0, -".json".length) : undefined;
  const { searchParams } = request.nextUrl;
  const item = name ? await registryItem(name, searchParams) : undefined;
  if (!item) return Response.json({ error: `No registry item "${file}".` }, { status: 404 });
  return Response.json(item, { headers: registryHeaders(searchParams) });
}

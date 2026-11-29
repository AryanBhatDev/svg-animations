import type { NextRequest } from "next/server";
import { REGISTRY_HEADERS, registryItem } from "@/lib/registry/item";

// /r/<icon>.json?<share-link params>: a shadcn registry item, so
// `npx shadcn@latest add @quiver-svg/<icon>` (the namespace's {name} template)
// or `npx shadcn@latest add "<this URL>"` installs the icon's generated
// component. It reads the query, so it runs per request and the CDN caches it.
export async function GET(request: NextRequest, { params }: RouteContext<"/r/[item]">) {
  const { item: file } = await params;
  const name = file.endsWith(".json") ? file.slice(0, -".json".length) : undefined;
  const item = name ? await registryItem(name, request.nextUrl.searchParams) : undefined;
  if (!item) return Response.json({ error: `No registry item "${file}".` }, { status: 404 });
  return Response.json(item, { headers: REGISTRY_HEADERS });
}

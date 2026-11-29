import type { NextRequest } from "next/server";
import { registryItem } from "@/lib/registry/item";

// /r/<icon>.json?<share-link params>: a shadcn registry item, so
// `npx shadcn@latest add <this URL>` installs the icon's generated component.
export async function GET(request: NextRequest, { params }: RouteContext<"/r/[item]">) {
  const { item: file } = await params;
  const name = file.endsWith(".json") ? file.slice(0, -".json".length) : undefined;
  const item = name ? await registryItem(name, request.nextUrl.searchParams) : undefined;
  if (!item) return Response.json({ error: `No registry item "${file}".` }, { status: 404 });
  return Response.json(item);
}

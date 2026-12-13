import type { NextRequest } from "next/server";
import { apiHeaders, ERROR_API_HEADERS, iconFile } from "@/lib/install/api";

// /api/v1/icons/<name>?<share-link params>: the icon's generated component,
// which `npx quiver-svg add <name>` (or the editor's share link) writes into a
// project. It reads the query, so it runs per request; only the default (no
// query) is cached by a CDN, since some CDNs ignore the query in the key.
export async function GET(request: NextRequest, { params }: RouteContext<"/api/v1/icons/[name]">) {
  const { name } = await params;
  const { searchParams } = request.nextUrl;
  const file = await iconFile(name, searchParams);
  if (!file) return Response.json({ error: `No icon named "${name}".` }, { status: 404, headers: ERROR_API_HEADERS });
  return Response.json(file, { headers: apiHeaders(searchParams) });
}

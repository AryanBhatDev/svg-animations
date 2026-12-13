import { API_HEADERS, iconList } from "@/lib/install/api";

// /api/v1/icons: every icon by name and title, for `npx quiver-svg list`.
// Prerendered at build time.
export function GET() {
  return Response.json(iconList(), { headers: API_HEADERS });
}

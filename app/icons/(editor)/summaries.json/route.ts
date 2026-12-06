// Every icon's summary for the editor's icon list, as one static JSON file
// (see ../summaries.ts). It reads nothing at request time, so the build
// prerenders it.
import { getIconSummaries } from "@/lib/catalog";

export function GET() {
  return Response.json(getIconSummaries());
}

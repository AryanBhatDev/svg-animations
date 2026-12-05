// Every icon's preview motion for the /icons tiles, as one static JSON file.
// It reads nothing at request time, so the build prerenders it.
import { getIconPreviews } from "@/lib/catalog";
import { previewMotionsFor } from "../preview-motions";

export function GET() {
  return Response.json(previewMotionsFor(getIconPreviews()));
}

import { REGISTRY_HEADERS, registryIndex } from "@/lib/registry/item";

// /r/registry.json: the shadcn registry index (every icon, default config, no
// file contents). Prerendered at build time.
export function GET() {
  return Response.json(registryIndex(), { headers: REGISTRY_HEADERS });
}

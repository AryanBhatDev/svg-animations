import { registryIndex } from "@/lib/registry/item";

// /r/registry.json: the shadcn registry index (every icon, default config).
export function GET() {
  return Response.json(registryIndex());
}

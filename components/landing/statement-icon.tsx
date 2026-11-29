"use client";
import { AnimatedIcon, type IconNode } from "@/lib/engine";
import { STATEMENT_CONFIG } from "@/lib/landing";

/** The statement's icon: draws on, then pops, the first time it scrolls into view. */
export function StatementIcon({ nodes }: { nodes: IconNode }) {
  return <AnimatedIcon nodes={nodes} defaults={STATEMENT_CONFIG} size={320} className="statement-icon" aria-hidden="true" />;
}

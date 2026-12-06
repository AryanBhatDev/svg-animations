import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLink } from "@/components/site/arrow-link";

export const metadata: Metadata = { title: "Page not found" };

/**
 * The site's 404, for an unmatched URL and for an icon that doesn't exist
 * (`notFound()` in the editor). It renders inside the root layout, so the
 * header and footer stay, and offers the two places a lost visitor wants.
 */
export default function NotFound() {
  return (
    <section className="page-wrap flex flex-1 flex-col justify-center py-24">
      <h1 className="text-h1 text-balance">This page doesn’t exist</h1>
      {/* A rem width, not the ch-based measure: the line count must not change
          when Geist replaces its fallback, or the centred block jumps. */}
      <p className="mt-4 max-w-[36rem] text-lead text-pretty text-ink-2">
        The link may be old, or the icon may have a different name. Search the library to find it.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ArrowLink href="/icons" className="btn btn-primary">
          Browse icons
        </ArrowLink>
        <Link href="/" className="btn btn-secondary">
          Go home
        </Link>
      </div>
    </section>
  );
}

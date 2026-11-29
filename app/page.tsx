import Link from "next/link";
import { site } from "@/lib/site";

// Placeholder home until the landing page ticket lands.
export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center gap-6 px-4 py-24 sm:px-6">
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
        Animate any Lucide icon and copy the React code.
      </h1>
      <p className="max-w-xl text-lg leading-relaxed text-muted">
        {site.name} gives every Lucide icon a live motion editor. Tune it with dials, then copy a
        component that depends only on <code className="text-ink">motion</code>.
      </p>
      <div>
        <Link
          href="/icons"
          className="inline-flex h-11 items-center rounded-lg bg-accent px-5 font-medium text-accent-ink transition-[filter,transform] hover:brightness-110 active:scale-[0.98]"
        >
          Browse icons
        </Link>
      </div>
    </div>
  );
}

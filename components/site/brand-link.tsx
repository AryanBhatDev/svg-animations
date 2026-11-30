import Link from "next/link";
import { site } from "@/lib/site";
import { LogoMark } from "./logo-mark";

/** The logo mark and the site's name, linking home (the header and the footer). */
export function BrandLink({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex h-11 items-center gap-2 rounded-md text-[0.9375rem] font-semibold tracking-[-0.02em] text-ink ${className}`}>
      <LogoMark className="size-[22px]" />
      {site.name}
    </Link>
  );
}

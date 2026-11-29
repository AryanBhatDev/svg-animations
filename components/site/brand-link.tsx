import Link from "next/link";
import { site } from "@/lib/site";
import { LogoMark } from "./logo-mark";

/** The logo mark and the site's name, linking home (the header and the footer). */
export function BrandLink({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex h-11 items-center gap-2.5 rounded-md text-h3 text-ink ${className}`}>
      <LogoMark />
      {site.name}
    </Link>
  );
}

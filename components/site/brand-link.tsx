import Link from "next/link";
import { site } from "@/lib/site";
import { LogoMark } from "./logo-mark";

/**
 * The logo mark and the site's name, linking home (the header and the footer).
 * `nameClassName` styles the name: the header hides it visually when large
 * text leaves no room, and the link keeps it as its accessible name.
 */
export function BrandLink({ className = "", nameClassName = "" }: { className?: string; nameClassName?: string }) {
  return (
    <Link href="/" className={`inline-flex h-11 items-center gap-2 rounded-md text-body font-semibold tracking-[-0.02em] text-ink ${className}`}>
      <LogoMark className="size-[22px]" />
      <span className={nameClassName}>{site.name}</span>
    </Link>
  );
}

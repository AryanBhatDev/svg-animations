import Link from "next/link";
import { site } from "@/lib/site";
import { LogoMark } from "./logo-mark";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    // Exactly --header-h tall, border included: every offset under the
    // header (scroll padding, sticky tops) is built from that one token.
    <header className="nav sticky top-0 z-40 h-(--header-h) border-b border-line bg-bg">
      <a
        href="#main"
        className="sr-only rounded-lg bg-accent text-sm font-medium text-accent-ink focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-50 focus:inline-flex focus:h-10 focus:items-center focus:px-4"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-full w-full max-w-7xl items-center gap-2 px-4 sm:px-6">
        <Link
          href="/"
          className="mr-auto inline-flex h-11 items-center gap-2.5 rounded-md text-[17px] font-semibold tracking-tight text-ink"
        >
          <LogoMark />
          {site.name}
        </Link>
        <nav aria-label="Main">
          <ul className="flex items-center gap-0.5">
            <NavLinks />
          </ul>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}

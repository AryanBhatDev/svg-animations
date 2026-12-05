import { BrandLink } from "./brand-link";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    // Exactly --header-h tall, border included: every offset under the
    // header (scroll padding, sticky tops) is built from that one token.
    <header className="nav sticky top-0 z-40 h-(--header-h) border-b border-line bg-bg/85 backdrop-blur-md backdrop-saturate-150">
      <a
        href="#main"
        className="sr-only rounded-lg bg-accent text-label font-medium text-accent-ink focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-50 focus:inline-flex focus:h-10 focus:items-center focus:px-4"
      >
        Skip to content
      </a>
      <div className="page-wrap flex h-full items-center gap-2">
        <BrandLink className="mr-auto" />
        <nav aria-label="Main">
          <NavLinks />
        </nav>
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-line-strong" />
        {/* The toggle's glyph, not its 40px (44px on touch) box, meets the column's right edge. */}
        <span className="-mr-[11px] flex [@media(pointer:coarse)]:-mr-[13px]">
          <ThemeToggle />
        </span>
      </div>
    </header>
  );
}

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
      {/* A size container queried in rem: when large text leaves the row
          under about 17rem (Chrome's 150% font on a phone), the name beside
          the logo, the divider and the links' padding give way so every
          control stays on screen. Normal text never gets this narrow. */}
      <div className="page-wrap @container flex h-full items-center gap-2">
        <BrandLink className="mr-auto" nameClassName="@max-[17rem]:sr-only" />
        <nav aria-label="Main">
          <NavLinks />
        </nav>
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-line-strong @max-[17rem]:hidden" />
        <ThemeToggle />
      </div>
    </header>
  );
}

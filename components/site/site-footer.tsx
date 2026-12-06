import Link from "next/link";
import { navLinks, site } from "@/lib/site";
import { BrandLink } from "./brand-link";
import { FooterHeight } from "./footer-height";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <FooterHeight />
      <div className="page-wrap">
        {/* From lg, the nav starts on the landing's split line: the 12-column grid's middle line. */}
        <div className="grid gap-8 py-12 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-12 lg:grid-cols-[minmax(0,1fr)_calc(50%-0.75rem)] lg:gap-x-[calc((100%-16.5rem)/12+3rem)] lg:gap-y-16">
          <div>
            <BrandLink />
            <p className="mt-1 max-w-xs text-label text-pretty text-muted">{site.description}</p>
          </div>
          {/* A label, not a heading: the footer is page chrome, not a section
              of the page's outline. */}
          <nav aria-labelledby="footer-nav">
            <p id="footer-nav" className="text-micro font-medium text-ink">
              Product
            </p>
            <ul className="mt-2 flex flex-col">
              {navLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="inline-flex h-8 min-w-11 items-center rounded-md text-label text-muted transition-colors duration-(--duration-fast) ease-out hover:text-ink active:text-ink [@media(pointer:coarse)]:h-11"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex flex-col gap-1 border-t border-line py-6 text-micro text-muted sm:flex-row sm:justify-between">
          {/* One text node: a font swap then never moves a separate "." node. */}
          <p>{`Drawn and animated by ${site.name}.`}</p>
          <p>quiver-svg.com</p>
        </div>
      </div>
    </footer>
  );
}

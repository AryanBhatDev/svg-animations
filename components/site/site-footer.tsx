import Link from "next/link";
import { navLinks, site } from "@/lib/site";
import { BrandLink } from "./brand-link";
import { FooterHeight } from "./footer-height";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <FooterHeight />
      <div className="page-wrap wrap">
        <div className="grid gap-8 py-12 sm:grid-cols-[1fr_auto] sm:items-start sm:gap-12">
          <div className="max-w-xs">
            <BrandLink />
            <p className="mt-2 text-sm leading-6 text-pretty text-muted">{site.description}</p>
          </div>
          <nav aria-label="Footer">
            <h2 className="text-label font-medium text-ink">Product</h2>
            <ul className="mt-1 flex flex-col">
              {navLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="inline-flex h-9 items-center rounded-md text-sm text-muted transition-colors hover:text-ink"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex flex-col gap-1 border-t border-line py-6 text-label text-muted sm:flex-row sm:justify-between">
          <p>
            Icons from{" "}
            <a href={site.lucideUrl} className="link text-ink-2 hover:text-ink">
              Lucide
            </a>
            , used under the{" "}
            <a href={site.lucideLicenseUrl} className="link text-ink-2 hover:text-ink">
              ISC License
            </a>
            .
          </p>
          <p className="font-mono text-xs leading-5">quiver-svg.com</p>
        </div>
      </div>
    </footer>
  );
}

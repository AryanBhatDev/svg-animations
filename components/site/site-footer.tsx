import Link from "next/link";
import { navLinks, site } from "@/lib/site";
import { LogoMark } from "./logo-mark";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface/40">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 py-10 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <Link
              href="/"
              className="inline-flex h-11 items-center gap-2.5 rounded-md text-[17px] font-semibold tracking-tight text-ink"
            >
              <LogoMark />
              {site.name}
            </Link>
            <p className="mt-1 text-sm leading-relaxed text-pretty text-ink-2">{site.description}</p>
          </div>
          <nav aria-label="Footer">
            <ul className="-mx-3 flex flex-wrap">
              {navLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="inline-flex h-11 items-center rounded-md px-3 text-sm font-medium text-ink-2 transition-colors hover:text-ink"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="border-t border-line py-5 text-label text-muted">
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
      </div>
    </footer>
  );
}

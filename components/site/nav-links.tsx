"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinks } from "@/lib/site";

export function NavLinks() {
  const pathname = usePathname();

  return (
    <>
      {navLinks.map(({ href, label }) => {
        const current = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className="inline-flex h-11 items-center rounded-lg px-2.5 text-[15px] font-medium text-muted transition-colors hover:text-ink aria-[current=page]:text-ink sm:px-3"
            >
              {label}
            </Link>
          </li>
        );
      })}
    </>
  );
}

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
              className="relative inline-flex h-11 items-center rounded-md px-2.5 text-[15px] font-medium text-muted transition-colors after:absolute after:inset-x-2.5 after:-bottom-1.5 after:h-0.5 after:rounded-full after:bg-accent after:opacity-0 after:transition-opacity hover:text-ink aria-[current=page]:text-ink aria-[current=page]:after:opacity-100 sm:px-3 sm:after:inset-x-3"
            >
              {label}
            </Link>
          </li>
        );
      })}
    </>
  );
}

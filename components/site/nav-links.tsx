"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig, motion } from "motion/react";
import { navLinks } from "@/lib/site";

// The indicator moves between links that are both on screen, so it gets a
// quick ease-in-out (DESIGN.md: --ease-in-out over --duration-base, 200ms).
// MotionConfig's "user" setting makes it jump instead when the visitor asks
// for reduced motion.
const slide = { duration: 0.2, ease: [0.77, 0, 0.175, 1] } as const;

export function NavLinks() {
  const pathname = usePathname();

  return (
    <MotionConfig transition={slide} reducedMotion="user">
      {/* The header is sticky, so it stays put while the page scrolls and a
          route change resets the scroll. As a layoutRoot (which needs `layout`
          to take part, and never animates itself) the list measures the
          indicator relative to itself, so that jump never becomes motion. */}
      <motion.ul layout layoutRoot className="flex items-center gap-0.5">
        {navLinks.map(({ href, label }) => {
          const current = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className="relative inline-flex h-11 items-center rounded-md px-2.5 text-label font-medium text-muted transition-colors duration-(--duration-fast) ease-out hover:text-ink active:text-ink aria-[current=page]:text-ink sm:px-3 @max-[17rem]:px-1.5"
              >
                {label}
                {current && (
                  // One indicator shared by every link (layoutId): when the
                  // current link changes, Motion slides it from the old one.
                  // The radius is inline so Motion corrects it while scaling.
                  <motion.span
                    layoutId="nav-indicator"
                    data-nav-indicator=""
                    aria-hidden
                    className="absolute inset-x-2.5 -bottom-1.5 h-0.5 bg-accent sm:inset-x-3 @max-[17rem]:inset-x-1.5"
                    style={{ borderRadius: 1 }}
                  />
                )}
              </Link>
            </li>
          );
        })}
      </motion.ul>
    </MotionConfig>
  );
}

import Link from "next/link";
import type { ComponentProps } from "react";
import { InterfaceIcon } from "./interface-icon";

/**
 * A call-to-action link ending in an arrow. The arrow is still until the
 * library's animated arrow-right icon exists.
 */
export function ArrowLink({ children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props}>
      {children}
      <InterfaceIcon name="arrow-right" size={16} className="shrink-0" />
    </Link>
  );
}

import { INTERFACE_ICONS, type InterfaceIconName } from "@/lib/site-icons";
import { StaticIcon } from "./static-icon";

/**
 * One of the site's still interface icons (search, close, copy, chevrons…),
 * drawn in the library style. Decorative: the control it sits in carries the
 * name. A `className` size (e.g. `size-4`) overrides `size`.
 */
export function InterfaceIcon({
  name,
  size = 24,
  className,
}: {
  name: InterfaceIconName;
  size?: number;
  className?: string;
}) {
  return <StaticIcon art={INTERFACE_ICONS[name]} size={size} className={className} />;
}

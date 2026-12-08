import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";

/** Hugeicons with the app's defaults. Decorative: the surrounding button carries the label. */
export function Icon({ icon, size = 16, strokeWidth = 1.75 }: { icon: IconSvgElement; size?: number; strokeWidth?: number }) {
  return <HugeiconsIcon icon={icon} size={size} strokeWidth={strokeWidth} aria-hidden="true" focusable="false" />;
}

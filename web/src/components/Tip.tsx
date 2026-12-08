import type { ReactElement } from "react";
import { Tooltip } from "@base-ui/react/tooltip";

/** A Base UI tooltip on any button or link, with an optional key hint. */
export function Tip({ label, kbd, side = "bottom", children }: {
  label: string;
  kbd?: string;
  side?: "top" | "bottom" | "left" | "right";
  children: ReactElement;
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner className="tip-pos" side={side} sideOffset={8}>
          <Tooltip.Popup className="tip">
            {label}
            {kbd && <kbd>{kbd}</kbd>}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

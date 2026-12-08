import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toggle } from "@base-ui/react/toggle";
import { ComputerIcon, Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { actions, useTheme, type Theme } from "../data";
import { Icon } from "./Icon";

const OPTIONS: { value: Theme; label: string; icon: IconSvgElement }[] = [
  { value: "system", label: "Match system", icon: ComputerIcon },
  { value: "light", label: "Light", icon: Sun03Icon },
  { value: "dark", label: "Dark", icon: Moon02Icon },
];

export function ThemePicker() {
  const theme = useTheme();
  return (
    <ToggleGroup
      className="theme"
      aria-label="Color scheme"
      value={[theme]}
      onValueChange={v => v.length && actions.setTheme(v[0] as Theme)}
    >
      {OPTIONS.map(o => (
        <Toggle key={o.value} value={o.value} aria-label={o.label} title={o.label}><Icon icon={o.icon} size={15} /></Toggle>
      ))}
    </ToggleGroup>
  );
}

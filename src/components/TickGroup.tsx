import { Checkbox, Group, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import type { PaletteBead } from "../domain/beadPalette";

interface TickGroupProps {
  /** What the beads have in common. */
  name: string;
  /** Longer name, for groups that only make sense under another one. */
  label?: string;
  icon?: ReactNode;
  beads: readonly PaletteBead[];
  onTick: (ids: readonly string[], ticked: boolean) => void;
}

/** Ticks or unticks several beads at once. */
export function TickGroup({ name, label = name, icon, beads, onTick }: TickGroupProps) {
  const { t } = useTranslation();
  const count = beads.filter(({ ticked }) => ticked).length;
  const counted = t("colors.tickedCount", { count, total: beads.length });
  return (
    <Checkbox
      flex="none"
      checked={count === beads.length}
      indeterminate={count > 0 && count < beads.length}
      aria-label={`${label}, ${counted}`}
      label={
        <Group component="span" gap="xs" wrap="nowrap">
          {icon}
          <Text span fw="bold">
            {name}
          </Text>
          <Text span size="sm" c="dimmed">
            {counted}
          </Text>
        </Group>
      }
      onChange={(event) =>
        onTick(
          beads.map(({ id }) => id),
          event.currentTarget.checked,
        )
      }
    />
  );
}

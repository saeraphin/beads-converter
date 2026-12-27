import { CheckIcon, ColorSwatch, Group, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { readableTextTone } from "../domain/color";
import { sizes } from "../theme/tokens";
import classes from "./ColorSwatches.module.css";
import { useColorName } from "./useColorName";

interface ColorSwatchesProps {
  /** #rrggbb colors, in display order. */
  colors: readonly string[];
  selected: string;
  /** Shown when there is no color. */
  emptyText: string;
  onSelect: (color: string) => void;
}

/** Colors to draw with. */
export function ColorSwatches({ colors, selected, emptyText, onSelect }: ColorSwatchesProps) {
  const { t } = useTranslation();
  const nameOf = useColorName();
  if (colors.length === 0) {
    return (
      <Text size="sm" c="dimmed">
        {emptyText}
      </Text>
    );
  }

  return (
    <Group gap="xs" role="group" aria-label={t("draw.colors")}>
      {/* Two custom beads can share a color */}
      {[...new Set(colors)].map((hex) => (
        <ColorSwatch
          key={hex}
          component="button"
          type="button"
          className={classes.color}
          color={hex}
          c={readableTextTone(hex)}
          size={sizes.paletteColor}
          aria-label={t("draw.colorOption", { name: nameOf(hex), hex })}
          aria-pressed={hex === selected}
          onClick={() => onSelect(hex)}
        >
          {hex === selected && <CheckIcon className={classes.check} />}
        </ColorSwatch>
      ))}
    </Group>
  );
}

import { ColorSwatch, Text } from "@mantine/core";
import { readableTextTone } from "../domain/color";
import { sizes } from "../theme/tokens";
import type { BeadColor } from "../domain/types";

interface BeadSwatchProps {
  color: BeadColor;
  size?: keyof typeof sizes.beadSwatch;
}

/** Bead color with its symbol, readable without the color. */
export function BeadSwatch({ color, size = "md" }: BeadSwatchProps) {
  return (
    <ColorSwatch
      component="span"
      color={color.hex}
      c={readableTextTone(color.hex)}
      size={sizes.beadSwatch[size]}
    >
      <Text span fw="bold" size={size}>
        {color.symbol}
      </Text>
    </ColorSwatch>
  );
}

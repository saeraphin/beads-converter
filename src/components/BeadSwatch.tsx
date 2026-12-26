import { ColorSwatch, Text } from "@mantine/core";
import { readableTextTone } from "../domain/color";
import type { BeadColor } from "../domain/types";

/** Bead color with its symbol, readable without the color. */
export function BeadSwatch({ color }: { color: BeadColor }) {
  return (
    <ColorSwatch color={color.hex} c={readableTextTone(color.hex)}>
      <Text fw="bold">{color.symbol}</Text>
    </ColorSwatch>
  );
}

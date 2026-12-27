import { Group, Text } from "@mantine/core";
import type { ReactNode } from "react";
import { HexCode } from "./HexCode";
import classes from "./ColorSummary.module.css";

interface ColorSummaryProps {
  swatch: ReactNode;
  name: ReactNode;
  /** Lines under the name. Without them, only the name is shown. */
  details?: { hex: string | null; note: ReactNode };
}

/** One side of a match: a color of the drawing or a bead, with the same layout. */
export function ColorSummary({ swatch, name, details }: ColorSummaryProps) {
  return (
    <Group gap="xs" wrap="nowrap" align={details ? "start" : "center"}>
      {swatch}
      <div className={classes.text}>
        <Text size="xs" fw={details ? "bold" : undefined}>
          {name}
        </Text>
        {details?.hex && <HexCode hex={details.hex} />}
        {details?.note}
      </div>
    </Group>
  );
}

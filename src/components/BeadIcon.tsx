import { Box } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { BEAD_GAP_MM } from "../data/beadDrawing";
import { referenceBoard } from "../data/boards";
import type { BeadColor } from "../domain/types";
import { sizes } from "../theme/tokens";
import { BeadMark } from "./BeadMark";

// Same proportions as on the board
const SIZE_MM = referenceBoard.beadDiameterMm;
const RADIUS_MM = (SIZE_MM - BEAD_GAP_MM) / 2;
const VIEW_BOX = [-SIZE_MM / 2, -SIZE_MM / 2, SIZE_MM, SIZE_MM].join(" ");

interface BeadIconProps {
  bead: Pick<BeadColor, "hex" | "shape" | "finish">;
  /** Character of the bead on the pattern. */
  symbol?: string;
  size?: keyof typeof sizes.beadIcon;
}

/** A bead as it looks on the board: color, shape, finish and symbol. */
export function BeadIcon({ bead: { hex, shape, finish }, symbol, size = "md" }: BeadIconProps) {
  const { t } = useTranslation();
  // Most beads are round: only the others are worth hearing
  const label = [symbol, shape !== "round" && t(`beadShapes.${shape}`)].filter(Boolean).join(", ");
  return (
    <Box
      component="svg"
      viewBox={VIEW_BOX}
      w={sizes.beadIcon[size]}
      h={sizes.beadIcon[size]}
      flex="none"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <BeadMark
        hex={hex}
        shape={shape}
        finish={finish}
        symbol={symbol}
        x={0}
        y={0}
        radius={RADIUS_MM}
      />
    </Box>
  );
}

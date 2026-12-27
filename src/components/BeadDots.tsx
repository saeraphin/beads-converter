import { memo, useMemo } from "react";
import { BEAD_GAP_MM } from "../data/beadDrawing";
import type { BeadSymbols } from "../domain/beadCounts";
import { slotsByRow, type Slot } from "../domain/geometry";
import type { BeadColor, Board } from "../domain/types";
import classes from "./BeadDots.module.css";
import { BeadMark } from "./BeadMark";

/** Empty holes are drawn smaller, so that white beads stand out. */
const EMPTY_HOLE_SCALE = 0.4;

/** What fills the slots: either pure colors, or beads. Without both, the board is empty. */
export interface BeadDotsContent {
  /** #rrggbb or null per slot, one entry per row. Drawn as round beads. */
  colors?: (string | null)[][];
  /** Bead or null per slot, one entry per row. */
  beads?: (BeadColor | null)[][];
  /** Drawn on the beads. */
  symbols?: BeadSymbols;
  /** Without the finishes, which would waste ink on paper. */
  plain?: boolean;
}

interface BeadRowProps {
  board: Board;
  /** Slots of the same row. */
  slots: Slot[];
  colors?: (string | null)[];
  beads?: (BeadColor | null)[];
  symbols?: BeadSymbols;
  plain?: boolean;
}

/** Drawn again only when this row changes, which keeps the editor fast. */
const BeadRow = memo(function BeadRow({
  board,
  slots,
  colors,
  beads,
  symbols,
  plain,
}: BeadRowProps) {
  const beadRadius = (board.beadDiameterMm - BEAD_GAP_MM) / 2;
  return slots.map(({ col, x, y, isSeam }) => {
    const bead = beads?.[col];
    const hex = bead?.hex ?? colors?.[col];
    const seamClass = isSeam ? classes.seam : "";
    if (!hex) {
      const className = `${classes.empty} ${seamClass}`;
      return (
        <circle key={col} className={className} cx={x} cy={y} r={beadRadius * EMPTY_HOLE_SCALE} />
      );
    }
    return (
      <BeadMark
        key={col}
        className={seamClass}
        hex={hex}
        shape={bead?.shape ?? "round"}
        finish={plain ? undefined : bead?.finish}
        symbol={bead ? symbols?.get(bead.id) : undefined}
        x={x}
        y={y}
        radius={beadRadius}
      />
    );
  });
});

interface BeadDotsProps extends BeadDotsContent {
  board: Board;
  slots: Slot[];
}

/** Beads and empty holes, inside a drawing in millimetres. */
export function BeadDots({ board, slots, colors, beads, symbols, plain }: BeadDotsProps) {
  const rows = useMemo(() => slotsByRow(slots), [slots]);
  return rows.map(([row, rowSlots]) => (
    <BeadRow
      key={row}
      board={board}
      slots={rowSlots}
      colors={colors?.[row]}
      beads={beads?.[row]}
      symbols={symbols}
      plain={plain}
    />
  ));
}

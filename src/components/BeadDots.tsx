import { memo, useMemo } from "react";
import { BEAD_GAP_MM, SYMBOL_SIZE_MM } from "../data/beadDrawing";
import { readableTextTone } from "../domain/color";
import { slotsByRow, type Slot } from "../domain/geometry";
import type { Board } from "../domain/types";
import classes from "./BeadDots.module.css";

/** Empty holes are drawn smaller, so that white beads stand out. */
const EMPTY_HOLE_SCALE = 0.4;

interface BeadRowProps {
  board: Board;
  /** Slots of the same row. */
  slots: Slot[];
  colors?: (string | null)[];
  symbols?: (string | null)[];
}

/** Drawn again only when this row changes, which keeps the editor fast. */
const BeadRow = memo(function BeadRow({ board, slots, colors, symbols }: BeadRowProps) {
  const beadRadius = (board.beadDiameterMm - BEAD_GAP_MM) / 2;
  return (
    <>
      {slots.map(({ col, x, y, isSeam }) => {
        const color = colors?.[col];
        const className = [classes.slot, !color && classes.empty, isSeam && classes.seam]
          .filter(Boolean)
          .join(" ");
        return (
          <circle
            key={col}
            className={className}
            fill={color ?? undefined}
            cx={x}
            cy={y}
            r={color ? beadRadius : beadRadius * EMPTY_HOLE_SCALE}
          />
        );
      })}
      {symbols &&
        slots.map(({ col, x, y }) => {
          const symbol = symbols[col];
          const color = colors?.[col];
          if (!symbol) return null;
          return (
            <text
              key={col}
              className={classes.symbol}
              fontSize={SYMBOL_SIZE_MM}
              fill={color ? readableTextTone(color) : undefined}
              x={x}
              y={y}
            >
              {symbol}
            </text>
          );
        })}
    </>
  );
});

interface BeadDotsProps {
  board: Board;
  slots: Slot[];
  colors?: (string | null)[][];
  symbols?: (string | null)[][];
}

/** Beads and empty holes, inside a drawing in millimetres. */
export function BeadDots({ board, slots, colors, symbols }: BeadDotsProps) {
  const rows = useMemo(() => slotsByRow(slots), [slots]);
  return rows.map(([row, rowSlots]) => (
    <BeadRow
      key={row}
      board={board}
      slots={rowSlots}
      colors={colors?.[row]}
      symbols={symbols?.[row]}
    />
  ));
}

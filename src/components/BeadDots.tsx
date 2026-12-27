import { memo, useMemo } from "react";
import { BEAD_GAP_MM, SYMBOL_SIZE_MM } from "../data/beadDrawing";
import { readableTextTone } from "../domain/color";
import type { Slot } from "../domain/geometry";
import type { Board } from "../domain/types";
import classes from "./BeadDots.module.css";

/** Empty holes are drawn smaller, so that white beads stand out. */
const EMPTY_HOLE_SCALE = 0.4;

interface BeadDotsProps {
  board: Board;
  slots: Slot[];
  colors?: (string | null)[][];
  symbols?: (string | null)[][];
}

/** Beads and empty holes, inside a drawing in millimetres. */
export const BeadDots = memo(function BeadDots({ board, slots, colors, symbols }: BeadDotsProps) {
  const toneByColor = useMemo(
    () =>
      new Map(
        [...new Set(symbols && colors?.flat())].map((color) => [
          color,
          color ? readableTextTone(color) : undefined,
        ]),
      ),
    [colors, symbols],
  );
  const beadRadius = (board.beadDiameterMm - BEAD_GAP_MM) / 2;

  return (
    <>
      {slots.map(({ row, col, x, y, isSeam }) => {
        const color = colors?.[row]?.[col];
        const className = [classes.slot, !color && classes.empty, isSeam && classes.seam]
          .filter(Boolean)
          .join(" ");
        return (
          <circle
            key={`${row},${col}`}
            className={className}
            fill={color ?? undefined}
            cx={x}
            cy={y}
            r={color ? beadRadius : beadRadius * EMPTY_HOLE_SCALE}
          />
        );
      })}
      {symbols &&
        slots.map(({ row, col, x, y }) => {
          const symbol = symbols[row]?.[col];
          if (!symbol) return null;
          return (
            <text
              key={`${row},${col}`}
              className={classes.symbol}
              fontSize={SYMBOL_SIZE_MM}
              fill={toneByColor.get(colors?.[row]?.[col] ?? null)}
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

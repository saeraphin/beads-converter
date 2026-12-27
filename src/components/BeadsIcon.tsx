import type { IconProps } from "@tabler/icons-react";
import { referenceBoard } from "../data/boards";

/*
 * Same drawing area and line as Tabler icons, used next to it.
 * Rows keep the proportions of the board.
 */
const VIEW_SIZE = 24;
const PITCH = 7;
const ROW_HEIGHT = PITCH * (referenceBoard.pitchYMm / referenceBoard.pitchXMm);
const BEAD_RADIUS = 2.25;
const STROKE_WIDTH = 2;
const ROWS = ["ooo", "oo", "ooo"];

const beads = ROWS.flatMap((slots, row) =>
  Array.from(slots, (_slot, index) => ({
    x: VIEW_SIZE / 2 + (index - (slots.length - 1) / 2) * PITCH,
    y: VIEW_SIZE / 2 + (row - (ROWS.length - 1) / 2) * ROW_HEIGHT,
  })),
);

/** Three staggered rows of beads. */
export function BeadsIcon({ size = VIEW_SIZE }: Pick<IconProps, "size">) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE_WIDTH}
      aria-hidden
    >
      {beads.map(({ x, y }) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={BEAD_RADIUS} />
      ))}
    </svg>
  );
}

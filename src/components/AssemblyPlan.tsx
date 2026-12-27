import { useMemo } from "react";
import { listSlots, sizeMm } from "../domain/geometry";
import type { Size } from "../domain/printLayout";
import type { BeadColor, Board } from "../domain/types";
import classes from "./AssemblyPlan.module.css";
import { BeadDots } from "./BeadDots";

const NUMBER_SIZE_MM = 18;
const BADGE_RADIUS_MM = 14;
/** Keeps the outline of the boards inside the drawing. */
const MARGIN_MM = 1;

interface AssemblyPlanProps {
  board: Board;
  boardsX: number;
  boardsY: number;
  beads: (BeadColor | null)[][];
  area: Size;
}

/** The whole pattern, reduced to fit the page, with the number of each board. */
export function AssemblyPlan({ board, boardsX, boardsY, beads, area }: AssemblyPlanProps) {
  const slots = useMemo(() => listSlots(board, boardsX, boardsY), [board, boardsX, boardsY]);
  const { width, height } = sizeMm(board, boardsX, boardsY);
  const cell = { width: board.longRowBeads * board.pitchXMm, height: board.rows * board.pitchYMm };
  // The origin is the center of the top-left bead
  const start = -board.beadDiameterMm / 2;
  const viewBox = [
    start - MARGIN_MM,
    start - MARGIN_MM,
    width + 2 * MARGIN_MM,
    height + 2 * MARGIN_MM,
  ].join(" ");

  return (
    <svg {...area} viewBox={viewBox} preserveAspectRatio="xMidYMin">
      <BeadDots plain board={board} slots={slots} beads={beads} />
      {Array.from({ length: boardsX * boardsY }, (_board, index) => {
        const x = start + (index % boardsX) * cell.width;
        const y = start + Math.floor(index / boardsX) * cell.height;
        const center = { x: x + cell.width / 2, y: y + cell.height / 2 };
        return (
          <g key={`${x},${y}`}>
            <rect className={classes.edge} x={x} y={y} {...cell} />
            <circle className={classes.badge} cx={center.x} cy={center.y} r={BADGE_RADIUS_MM} />
            <text className={classes.number} fontSize={NUMBER_SIZE_MM} {...center}>
              {index + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

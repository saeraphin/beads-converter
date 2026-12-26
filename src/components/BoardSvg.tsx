import { listSlots, sizeMm } from "../domain/geometry";
import type { Board } from "../domain/types";
import classes from "./BoardSvg.module.css";

/** Space between the beads and the frame. */
const FRAME_PADDING_MM = 3;
/** Space around the frame, so that its stroke is not clipped. */
const OUTER_MARGIN_MM = 0.5;
/** Gap that keeps neighboring holes visually separate. */
const HOLE_GAP_MM = 0.6;

interface BoardSvgProps {
  board: Board;
  boardsX?: number;
  boardsY?: number;
  label: string;
}

/** Empty board. The viewBox is in millimetres, ready for 1:1 printing. */
export function BoardSvg({ board, boardsX = 1, boardsY = 1, label }: BoardSvgProps) {
  const { width, height } = sizeMm(board, boardsX, boardsY);

  // The origin is the center of the top-left bead
  const frameStart = -(board.beadDiameterMm / 2 + FRAME_PADDING_MM);
  const frameWidth = width + 2 * FRAME_PADDING_MM;
  const frameHeight = height + 2 * FRAME_PADDING_MM;
  const viewBox = [
    frameStart - OUTER_MARGIN_MM,
    frameStart - OUTER_MARGIN_MM,
    frameWidth + 2 * OUTER_MARGIN_MM,
    frameHeight + 2 * OUTER_MARGIN_MM,
  ].join(" ");
  const holeRadius = (board.beadDiameterMm - HOLE_GAP_MM) / 2;

  return (
    <svg role="img" aria-label={label} viewBox={viewBox} className={classes.board}>
      <rect
        className={classes.frame}
        x={frameStart}
        y={frameStart}
        width={frameWidth}
        height={frameHeight}
        rx={FRAME_PADDING_MM}
      />
      {listSlots(board, boardsX, boardsY).map(({ row, col, x, y, isSeam }) => (
        <circle
          key={`${row},${col}`}
          className={isSeam ? `${classes.hole} ${classes.seam}` : classes.hole}
          cx={x}
          cy={y}
          r={holeRadius}
        />
      ))}
    </svg>
  );
}

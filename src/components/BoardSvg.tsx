import { memo, useMemo, type ReactNode, type Ref } from "react";
import { listSlots, sizeMm } from "../domain/geometry";
import type { Board } from "../domain/types";
import { BeadDots } from "./BeadDots";
import classes from "./BoardSvg.module.css";

/** Space between the beads and the frame. */
const FRAME_PADDING_MM = 3;
/** Space around the frame, so that its stroke is not clipped. */
const OUTER_MARGIN_MM = 0.5;
interface BoardSvgProps {
  board: Board;
  boardsX?: number;
  boardsY?: number;
  /** #rrggbb or null per slot, one entry per row. Without it, the board is empty. */
  colors?: (string | null)[][];
  /** One character or null per slot, drawn on the bead. */
  symbols?: (string | null)[][];
  label: string;
  ref?: Ref<SVGSVGElement>;
  /** Drawn over the beads, in millimetres. */
  children?: ReactNode;
}

/** Board with its beads. The viewBox is in millimetres. */
export const BoardSvg = memo(function BoardSvg({
  board,
  boardsX = 1,
  boardsY = 1,
  colors,
  symbols,
  label,
  ref,
  children,
}: BoardSvgProps) {
  const { width, height } = sizeMm(board, boardsX, boardsY);
  const slots = useMemo(() => listSlots(board, boardsX, boardsY), [board, boardsX, boardsY]);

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

  return (
    <svg ref={ref} role="img" aria-label={label} viewBox={viewBox} className={classes.board}>
      <rect
        className={classes.frame}
        x={frameStart}
        y={frameStart}
        width={frameWidth}
        height={frameHeight}
        rx={FRAME_PADDING_MM}
      />
      <BeadDots board={board} slots={slots} colors={colors} symbols={symbols} />
      {children}
    </svg>
  );
});

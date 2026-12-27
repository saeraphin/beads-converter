import { sizeMm, type Slot } from "../domain/geometry";
import type { Size } from "../domain/printLayout";
import type { Board } from "../domain/types";
import { BeadDots } from "./BeadDots";

interface PrintedBoardProps {
  board: Board;
  area: Size;
  slots: Slot[];
  colors: (string | null)[][];
  symbols?: (string | null)[][];
}

/** One board at its real size, centered on the page. */
export function PrintedBoard({ board, area, ...dots }: PrintedBoardProps) {
  const radius = board.beadDiameterMm / 2;
  const left = (area.width - sizeMm(board).width) / 2;
  return (
    <g transform={`translate(${left + radius} ${radius})`}>
      <BeadDots board={board} {...dots} />
    </g>
  );
}

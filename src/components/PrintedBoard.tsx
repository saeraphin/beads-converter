import { sizeMm, type Slot } from "../domain/geometry";
import type { Size } from "../domain/printLayout";
import type { BeadColor, Board } from "../domain/types";
import type { BeadSymbols } from "../domain/beadCounts";
import { BeadDots } from "./BeadDots";

interface PrintedBoardProps {
  board: Board;
  area: Size;
  slots: Slot[];
  beads: (BeadColor | null)[][];
  symbols?: BeadSymbols;
}

/** One board at its real size, centered on the page. */
export function PrintedBoard({ board, area, ...dots }: PrintedBoardProps) {
  const radius = board.beadDiameterMm / 2;
  const left = (area.width - sizeMm(board).width) / 2;
  return (
    <g transform={`translate(${left + radius} ${radius})`}>
      <BeadDots plain board={board} {...dots} />
    </g>
  );
}

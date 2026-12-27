import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { findBoard } from "../data/boards";
import type { BeadSymbols } from "../domain/beadCounts";
import { pureColors } from "../domain/pattern";
import type { BeadColor, Pattern } from "../domain/types";
import { BoardSvg } from "./BoardSvg";

interface PatternBoardProps {
  pattern: Pattern;
  /** Bead of each slot. Without it, the pattern shows its pure colors. */
  beads?: (BeadColor | null)[][];
  symbols?: BeadSymbols;
}

export function PatternBoard({ pattern, beads, symbols }: PatternBoardProps) {
  const { t } = useTranslation();
  const colors = useMemo(() => (beads ? undefined : pureColors(pattern)), [pattern, beads]);
  const board = findBoard(pattern.boardId);
  if (!board) return null;

  const { boardsX, boardsY } = pattern;
  return (
    <BoardSvg
      board={board}
      boardsX={boardsX}
      boardsY={boardsY}
      colors={colors}
      beads={beads}
      symbols={symbols}
      label={t(beads ? "view.beadsLabel" : "view.pureLabel", { rows: board.rows * boardsY })}
    />
  );
}

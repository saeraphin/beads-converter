import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { findBoard } from "../data/boards";
import { pureColors } from "../domain/pattern";
import type { BeadColor, Pattern } from "../domain/types";
import { BoardSvg } from "./BoardSvg";

interface PatternBoardProps {
  pattern: Pattern;
  /** Bead of each slot. Without it, the pattern shows its pure colors. */
  beads?: (BeadColor | null)[][];
}

export function PatternBoard({ pattern, beads }: PatternBoardProps) {
  const { t } = useTranslation();
  const colors = useMemo(
    () => beads?.map((row) => row.map((bead) => bead?.hex ?? null)) ?? pureColors(pattern),
    [pattern, beads],
  );
  const symbols = useMemo(
    () => beads?.map((row) => row.map((bead) => bead?.symbol ?? null)),
    [beads],
  );
  const board = findBoard(pattern.boardId);
  if (!board) return null;

  const { boardsX, boardsY } = pattern;
  return (
    <BoardSvg
      board={board}
      boardsX={boardsX}
      boardsY={boardsY}
      colors={colors}
      symbols={symbols}
      label={t(beads ? "view.beadsLabel" : "view.pureLabel", { rows: board.rows * boardsY })}
    />
  );
}

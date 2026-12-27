import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { findBoard } from "../data/boards";
import { pureColors } from "../domain/pattern";
import type { Pattern } from "../domain/types";
import { BoardSvg } from "./BoardSvg";

/** A pattern in its pure colors. */
export function PatternBoard({ pattern }: { pattern: Pattern }) {
  const { t } = useTranslation();
  const colors = useMemo(() => pureColors(pattern), [pattern]);
  const board = findBoard(pattern.boardId);
  if (!board) return null;

  const { boardsX, boardsY } = pattern;
  return (
    <BoardSvg
      board={board}
      boardsX={boardsX}
      boardsY={boardsY}
      colors={colors}
      label={t("edit.boardLabel", { rows: board.rows * boardsY })}
    />
  );
}

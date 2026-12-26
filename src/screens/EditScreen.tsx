import { Container, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { NoPattern } from "../components/NoPattern";
import { PatternBoard } from "../components/PatternBoard";
import { findBoard } from "../data/boards";
import { countSlots, sizeMm } from "../domain/geometry";
import { countBeads, countSeamBeads } from "../domain/pattern";
import { usePatternStore } from "../store/patternStore";

export function EditScreen() {
  const { t } = useTranslation();
  const pattern = usePatternStore((state) => state.pattern);
  const board = pattern && findBoard(pattern.boardId);
  if (!pattern || !board) return <NoPattern />;

  const { boardsX, boardsY } = pattern;
  const { width, height } = sizeMm(board, boardsX, boardsY);
  const beads = countBeads(pattern);
  const seams = countSeamBeads(pattern, board);

  return (
    <Stack>
      <Title>{t("edit.title")}</Title>
      <Text>
        {beads > 0
          ? t("edit.beads", { count: beads })
          : t("edit.slots", { count: countSlots(board, boardsX, boardsY) })}{" "}
        · {t("edit.size", { width, height })}
      </Text>
      {seams > 0 && <Text size="sm">{t("edit.seams", { count: seams })}</Text>}
      <Container size={boardsX > 1 ? "md" : "xs"}>
        <PatternBoard pattern={pattern} />
      </Container>
    </Stack>
  );
}

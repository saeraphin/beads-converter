import { Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { BillOfMaterials } from "../components/BillOfMaterials";
import { NoPattern } from "../components/NoPattern";
import { PatternView } from "../components/PatternView";
import { findBoard } from "../data/boards";
import { countSlots, sizeMm } from "../domain/geometry";
import { countBeads } from "../domain/pattern";
import { usePatternStore } from "../store/patternStore";
import { useBeads } from "./useBeads";

export function EditScreen() {
  const { t } = useTranslation();
  const pattern = usePatternStore((state) => state.pattern);
  const { beads } = useBeads(pattern);
  const board = pattern && findBoard(pattern.boardId);
  if (!pattern || !board) return <NoPattern />;

  const { boardsX, boardsY } = pattern;
  const { width, height } = sizeMm(board, boardsX, boardsY);
  const isBlank = countBeads(pattern.rows) === 0;

  return (
    <Stack gap="xl">
      <Title>{t("edit.title")}</Title>
      <Text>
        {isBlank
          ? t("edit.slots", { count: countSlots(board, boardsX, boardsY) })
          : t("edit.beads", { count: countBeads(beads) })}{" "}
        · {t("edit.size", { width, height })}
      </Text>
      <PatternView pattern={pattern} beads={beads} defaultView="beads" />
      {!isBlank && <BillOfMaterials pattern={pattern} beads={beads} />}
    </Stack>
  );
}

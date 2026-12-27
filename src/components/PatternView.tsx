import { Container, SegmentedControl, SimpleGrid, Stack } from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { BeadSymbols } from "../domain/beadCounts";
import type { BeadColor, Pattern } from "../domain/types";
import { PatternBoard } from "./PatternBoard";

const VIEWS = ["pure", "beads", "both"] as const;
type View = (typeof VIEWS)[number];

interface PatternViewProps {
  pattern: Pattern;
  beads: (BeadColor | null)[][];
  symbols: BeadSymbols;
}

/** The pattern in pure colors, in beads, or both side by side. */
export function PatternView({ pattern, beads, symbols }: PatternViewProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<View>("both");
  const isLarge = view === "both" || pattern.boardsX > 1;

  return (
    <Stack>
      <SegmentedControl
        aria-label={t("view.label")}
        value={view}
        onChange={setView}
        data={VIEWS.map((option) => ({ value: option, label: t(`view.${option}`) }))}
      />
      <Container size={isLarge ? "md" : "xs"}>
        <SimpleGrid cols={view === "both" ? 2 : 1} spacing="xs">
          {view !== "beads" && <PatternBoard pattern={pattern} />}
          {view !== "pure" && <PatternBoard pattern={pattern} beads={beads} symbols={symbols} />}
        </SimpleGrid>
      </Container>
    </Stack>
  );
}

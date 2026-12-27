import { Alert, Group, Text } from "@mantine/core";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { findBoard } from "../data/boards";
import { countByBead, type BeadSymbols } from "../domain/beadCounts";
import { countBeads, countSeamBeads } from "../domain/pattern";
import type { BeadColor, Pattern } from "../domain/types";
import { BeadIcon } from "./BeadIcon";
import { BeadLabel } from "./BeadLabel";
import { PlainList } from "./PlainList";
import { Section } from "./Section";

const COLUMNS = { base: 1, xs: 2, md: 3 };

interface BillOfMaterialsProps {
  pattern: Pattern;
  /** Bead of each slot. */
  beads: (BeadColor | null)[][];
  symbols: BeadSymbols;
}

/** Beads to prepare: total, then the number for each one. */
export function BillOfMaterials({ pattern, beads, symbols }: BillOfMaterialsProps) {
  const { t } = useTranslation();
  const counts = useMemo(() => countByBead(beads), [beads]);
  const board = findBoard(pattern.boardId);
  const seams = board ? countSeamBeads(beads, board, pattern.boardsX) : 0;

  return (
    <Section title={t("materials.title")}>
      {counts.length === 0 ? (
        <Alert color="orange">{t("materials.empty")}</Alert>
      ) : (
        <Text>
          {t("materials.total", {
            beads: t("edit.beads", { count: countBeads(beads) }),
            colors: t("adjust.colorCount", { count: counts.length }),
          })}
        </Text>
      )}
      {seams > 0 && <Text size="sm">{t("edit.seams", { count: seams })}</Text>}
      <PlainList cols={COLUMNS}>
        {counts.map(({ bead, count }) => (
          <Group key={bead.id} component="li" gap="sm" wrap="nowrap">
            <BeadIcon bead={bead} symbol={symbols.get(bead.id)} />
            <div>
              <Text size="sm" fw="medium">
                <BeadLabel bead={bead} />
              </Text>
              <Text size="sm" c="dimmed">
                {t("edit.beads", { count })}
              </Text>
            </div>
          </Group>
        ))}
      </PlainList>
    </Section>
  );
}

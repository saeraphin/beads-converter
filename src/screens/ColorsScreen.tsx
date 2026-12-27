import { Alert, Stack, Text, Title } from "@mantine/core";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { BeadPaletteEditor } from "../components/BeadPaletteEditor";
import { BillOfMaterials } from "../components/BillOfMaterials";
import { ColorMatchList } from "../components/ColorMatchList";
import { PatternView } from "../components/PatternView";
import { Section } from "../components/Section";
import { countColors } from "../domain/cellGrid";
import { usePaletteStore } from "../store/paletteStore";
import { usePatternStore } from "../store/patternStore";
import { useBeads } from "./useBeads";

export function ColorsScreen() {
  const { t } = useTranslation();
  const { pattern, chooseBead, unlockColor } = usePatternStore();
  const { palette, storageError, tickBeads, addBead, editBead, resetBead } = usePaletteStore();
  const { matches, beads } = useBeads(pattern);
  const counts = useMemo(
    () =>
      new Map(countColors(pattern?.rows.flat() ?? []).map(({ color, count }) => [color, count])),
    [pattern],
  );
  const hasTickedBeads = palette.some(({ ticked }) => ticked);

  return (
    <Stack gap="xl">
      <Title>{t("colors.title")}</Title>

      {pattern && matches.length > 0 && (
        <>
          <PatternView pattern={pattern} beads={beads} defaultView="both" />
          <Section title={t("colors.matches")}>
            <Text>{t("colors.matchesHelp")}</Text>
            {hasTickedBeads ? (
              <ColorMatchList
                matches={matches}
                counts={counts}
                onChoose={chooseBead}
                onUnlock={unlockColor}
              />
            ) : (
              <Alert color="orange">{t("colors.noneTicked")}</Alert>
            )}
          </Section>
          {hasTickedBeads && <BillOfMaterials pattern={pattern} beads={beads} />}
        </>
      )}

      <Section title={t("colors.myBeads")}>
        <Text>
          {t("colors.myBeadsHelp")} {t("colors.approximate")}
        </Text>
        {storageError && <Alert color="red">{t(`colors.storage.${storageError}`)}</Alert>}
        <BeadPaletteEditor
          palette={palette}
          onTick={tickBeads}
          onAdd={addBead}
          onEdit={editBead}
          onReset={resetBead}
        />
      </Section>
    </Stack>
  );
}

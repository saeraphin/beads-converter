import { Alert, Stack, Text, Title } from "@mantine/core";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { BeadPaletteEditor } from "../components/BeadPaletteEditor";
import { BillOfMaterials } from "../components/BillOfMaterials";
import { ColorMatchList } from "../components/ColorMatchList";
import { PatternView } from "../components/PatternView";
import { ReuseColors } from "../components/ReuseColors";
import { Section } from "../components/Section";
import { countColors } from "../domain/cellGrid";
import { useCreationsStore } from "../store/creationsStore";
import { usePaletteStore } from "../store/paletteStore";
import { usePatternStore } from "../store/patternStore";
import { useBeads } from "./useBeads";

export function ColorsScreen() {
  const { t } = useTranslation();
  const { id, pattern, reuseChoices } = usePatternStore();
  const { chooseBead, unlockColor, checkColor, uncheckColor } = usePatternStore();
  const creations = useCreationsStore((state) => state.creations);
  const { palette, storageError, tickBeads, addBead, editBead, resetBead } = usePaletteStore();
  const { matches, beads, symbols } = useBeads(pattern);
  const counts = useMemo(
    () =>
      new Map(countColors(pattern?.rows.flat() ?? []).map(({ color, count }) => [color, count])),
    [pattern],
  );
  const tickedBeads = palette.filter(({ ticked }) => ticked);
  const hasTickedBeads = tickedBeads.length > 0;
  const hasSuggestions = tickedBeads.some(({ shape }) => shape === "round");

  return (
    <Stack gap="xl">
      <Title>{t("colors.title")}</Title>

      {pattern && matches.length > 0 && (
        <>
          <PatternView pattern={pattern} beads={beads} symbols={symbols} />
          <Section title={t("colors.matches")}>
            <Text>{t("colors.matchesHelp")}</Text>
            <ReuseColors
              pattern={pattern}
              creations={creations.filter((creation) => creation.id !== id)}
              onReuse={(creation) => reuseChoices(creation.pattern)}
            />
            {hasTickedBeads && !hasSuggestions && (
              <Alert color="orange">{t("colors.noRoundTicked")}</Alert>
            )}
            {hasTickedBeads ? (
              <ColorMatchList
                matches={matches}
                counts={counts}
                symbols={symbols}
                onChoose={chooseBead}
                onUnlock={unlockColor}
                onCheck={({ color, bead }, checked) =>
                  checked ? checkColor(color.id, bead?.id ?? null) : uncheckColor(color.id)
                }
              />
            ) : (
              <Alert color="orange">{t("colors.noneTicked")}</Alert>
            )}
          </Section>
          {hasTickedBeads && <BillOfMaterials pattern={pattern} beads={beads} symbols={symbols} />}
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

import { Alert, SimpleGrid, Text } from "@mantine/core";
import { useDeferredValue } from "react";
import { useTranslation } from "react-i18next";
import { BoardCountControls } from "../components/BoardCountControls";
import { ColorCleanupControls } from "../components/ColorCleanupControls";
import { GridControls } from "../components/GridControls";
import { GridPreview } from "../components/GridPreview";
import { MoveControls } from "../components/MoveControls";
import { PatternBoard } from "../components/PatternBoard";
import { PlacementModePicker } from "../components/PlacementModePicker";
import { Section } from "../components/Section";
import { cellSizeStep, minCellSize } from "../domain/gridDetection";
import { usePatternStore } from "../store/patternStore";

const COLUMNS = { base: 1, sm: 2 };

/** Settings of pixel art. Shows nothing for another image. */
export function PixelArtAdjustment() {
  const { t } = useTranslation();
  const { source, openedImage, updateSettings, setCellSize } = usePatternStore();
  // Drawing many beads is slow: a slider being moved comes first
  const result = useDeferredValue(openedImage?.pattern);
  if (!source || source.kind === "photo" || openedImage?.kind !== "pixelArt" || !result)
    return null;

  const { settings, gridReliable } = source;
  const { image, conversions } = openedImage;
  const { pattern, columns, rows, lostCells, skippedCells } = conversions[settings.mode];
  return (
    <>
      <SimpleGrid cols={COLUMNS}>
        <Section title={t("adjust.grid")}>
          {gridReliable ? (
            <Text>{t("adjust.gridHelp")}</Text>
          ) : (
            <Alert color="orange">{t("adjust.gridUnreliable")}</Alert>
          )}
          <GridPreview
            image={image}
            grid={settings.grid}
            lostCells={lostCells}
            label={t("adjust.gridLabel")}
          />
        </Section>
        <Section title={t("photo.result")}>
          <PatternBoard pattern={result} />
        </Section>
      </SimpleGrid>
      <SimpleGrid cols={COLUMNS}>
        <GridControls
          grid={settings.grid}
          minCellSize={minCellSize(image)}
          maxCellSize={Math.max(image.width, image.height)}
          cellSizeStep={cellSizeStep(image, settings.grid.cellSize)}
          onCellSize={setCellSize}
          onGrid={(grid) => updateSettings({ grid })}
        />
        <Section title={t("adjust.cleanup")}>
          <ColorCleanupControls
            removeBackground={settings.removeBackground}
            mergeThreshold={settings.mergeThreshold}
            colorCount={pattern.sourceColors.length}
            onRemoveBackground={(removeBackground) => updateSettings({ removeBackground })}
            onMergeThreshold={(mergeThreshold) => updateSettings({ mergeThreshold })}
          />
        </Section>
      </SimpleGrid>

      <Section title={t("adjust.placement")}>
        <Text>{t("adjust.size", { columns, rows })}</Text>
        {skippedCells > 0 && <Text size="sm">{t("adjust.skipped", { count: skippedCells })}</Text>}
        {lostCells.length > 0 && (
          <Alert color="orange" title={t("adjust.lost", { count: lostCells.length })}>
            {t("adjust.lostHelp")}
            {settings.mode === "spread" && <Text size="sm">{t("adjust.lostSpread")}</Text>}
          </Alert>
        )}
        <SimpleGrid cols={COLUMNS}>
          <BoardCountControls
            current={pattern}
            automatic={settings.boards === null}
            onChange={(boards) => updateSettings({ boards })}
          />
          <MoveControls shift={settings} onChange={updateSettings} />
        </SimpleGrid>
        <Text size="sm" c="dimmed">
          {t("adjust.shorter")}
        </Text>
        <PlacementModePicker
          value={settings.mode}
          conversions={conversions}
          onChange={(mode) => updateSettings({ mode })}
        />
      </Section>
    </>
  );
}

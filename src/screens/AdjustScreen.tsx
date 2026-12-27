import { Alert, Box, Button, Loader, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { paths } from "../app/paths";
import { BoardCountControls } from "../components/BoardCountControls";
import { ColorCleanupControls } from "../components/ColorCleanupControls";
import { GridControls } from "../components/GridControls";
import { GridPreview } from "../components/GridPreview";
import { MoveControls } from "../components/MoveControls";
import { EditedNotice } from "../components/EditedNotice";
import { NoPattern } from "./NoPattern";
import { PlacementModePicker } from "../components/PlacementModePicker";
import { Section } from "../components/Section";
import { cellSizeStep, minCellSize } from "../domain/gridDetection";
import { usePatternStore } from "../store/patternStore";

const COLUMNS = { base: 1, sm: 2 };
const LOCKED_OPACITY = 0.5;

export function AdjustScreen() {
  const { t } = useTranslation();
  const source = usePatternStore((state) => state.source);
  const hasPattern = usePatternStore((state) => state.pattern !== null);
  const openedImage = usePatternStore((state) => state.openedImage);
  const imageMissing = usePatternStore((state) => state.imageMissing);
  const openImage = usePatternStore((state) => state.openImage);
  const updateSettings = usePatternStore((state) => state.updateSettings);
  const removeEdits = usePatternStore((state) => state.removeEdits);
  const setCellSize = usePatternStore((state) => state.setCellSize);

  useEffect(() => {
    if (source && !openedImage) void openImage();
  }, [source, openedImage, openImage]);

  if (!hasPattern) return <NoPattern />;
  if (!source || imageMissing) {
    return (
      <Stack align="flex-start">
        <Title>{t("adjust.title")}</Title>
        <Text>{t(imageMissing ? "adjust.imageMissing" : "adjust.noImage")}</Text>
        <Button component={Link} to={paths.home}>
          {t("noPattern.action")}
        </Button>
      </Stack>
    );
  }

  if (!openedImage) return <Loader aria-label={t("common.loading")} />;

  const { settings, gridReliable, edited = false } = source;
  const { image, conversions } = openedImage;
  const { pattern, columns, rows, lostCells, skippedCells } = conversions[settings.mode];

  return (
    <Stack gap="xl">
      <Title>{t("adjust.title")}</Title>

      {edited && <EditedNotice onRemove={removeEdits} />}

      <Box inert={edited} opacity={edited ? LOCKED_OPACITY : undefined}>
        <Stack gap="xl">
          <Section title={t("adjust.grid")}>
            {gridReliable ? (
              <Text>{t("adjust.gridHelp")}</Text>
            ) : (
              <Alert color="orange">{t("adjust.gridUnreliable")}</Alert>
            )}
            <SimpleGrid cols={COLUMNS}>
              <GridPreview
                image={image}
                grid={settings.grid}
                lostCells={lostCells}
                label={t("adjust.gridLabel")}
              />
              <GridControls
                grid={settings.grid}
                minCellSize={minCellSize(image)}
                maxCellSize={Math.max(image.width, image.height)}
                cellSizeStep={cellSizeStep(image, settings.grid.cellSize)}
                onCellSize={setCellSize}
                onGrid={(grid) => updateSettings({ grid })}
              />
            </SimpleGrid>
          </Section>

          <Section title={t("adjust.cleanup")}>
            <ColorCleanupControls
              removeBackground={settings.removeBackground}
              mergeThreshold={settings.mergeThreshold}
              colorCount={pattern.sourceColors.length}
              onRemoveBackground={(removeBackground) => updateSettings({ removeBackground })}
              onMergeThreshold={(mergeThreshold) => updateSettings({ mergeThreshold })}
            />
          </Section>

          <Section title={t("adjust.placement")}>
            <Text>{t("adjust.size", { columns, rows })}</Text>
            {skippedCells > 0 && (
              <Text size="sm">{t("adjust.skipped", { count: skippedCells })}</Text>
            )}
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
        </Stack>
      </Box>
    </Stack>
  );
}

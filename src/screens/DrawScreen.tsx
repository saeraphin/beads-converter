import { Box, Group, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { useHotkeys } from "@mantine/hooks";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ColorMenu } from "../components/ColorMenu";
import { ColorPalette } from "../components/ColorPalette";
import { DrawingBoard } from "../components/DrawingBoard";
import { DrawingToolbar } from "../components/DrawingToolbar";
import { findBoard } from "../data/boards";
import { DRAWING_PALETTES } from "../data/drawingPalettes";
import { countSlots, sizeMm } from "../domain/geometry";
import { countBeads } from "../domain/pattern";
import { useEditorStore } from "../store/editorStore";
import { usePaletteStore } from "../store/paletteStore";
import { usePatternStore } from "../store/patternStore";
import { NoPattern } from "./NoPattern";

const COLUMNS = { base: 1, sm: 2 };

export function DrawScreen() {
  const { t } = useTranslation();
  const { pattern, history, draw, undoDrawing, redoDrawing } = usePatternStore();
  const { tool, color, paletteId, zoom, setTool, chooseColor, setPalette, setZoom } =
    useEditorStore();
  const beads = usePaletteStore((state) => state.palette);
  const palettes = useMemo(
    () => ({
      drawing: pattern?.sourceColors.map(({ hex }) => hex) ?? [],
      // Several beads can share a color, in other shapes
      beads: [...new Set(beads.filter(({ ticked }) => ticked).map(({ hex }) => hex.toLowerCase()))],
      ...DRAWING_PALETTES,
    }),
    [pattern, beads],
  );
  useHotkeys([
    ["mod+Z", undoDrawing],
    ["mod+shift+Z", redoDrawing],
    ["mod+Y", redoDrawing],
  ]);

  const board = pattern && findBoard(pattern.boardId);
  if (!pattern || !board) return <NoPattern />;

  const { boardsX, boardsY } = pattern;
  const { width, height } = sizeMm(board, boardsX, boardsY);
  const count = countBeads(pattern.rows);
  const currentColor = color ?? palettes[paletteId][0] ?? DRAWING_PALETTES.pico8[0];
  const colorProps = {
    palettes,
    paletteId,
    color: currentColor,
    onPalette: setPalette,
    onColor: chooseColor,
  };

  return (
    <Stack>
      <Group justify="space-between" gap="xs">
        <Title>{t("draw.title")}</Title>
        <Text size="sm" c="dimmed">
          {count === 0
            ? t("edit.slots", { count: countSlots(board, boardsX, boardsY) })
            : t("edit.beads", { count })}{" "}
          · {t("edit.size", { width, height })}
        </Text>
      </Group>
      <DrawingToolbar
        tool={tool}
        zoom={zoom}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        onTool={setTool}
        onZoom={setZoom}
        onUndo={undoDrawing}
        onRedo={redoDrawing}
      />
      <SimpleGrid cols={COLUMNS}>
        <DrawingBoard
          board={board}
          boards={pattern}
          drawing={pattern.rows}
          tool={tool}
          color={currentColor}
          zoom={zoom}
          onDraw={draw}
          onPick={chooseColor}
          onZoom={setZoom}
        />
        <Box visibleFrom="sm">
          <ColorPalette {...colorProps} />
        </Box>
      </SimpleGrid>
      <ColorMenu {...colorProps} />
    </Stack>
  );
}

import { Group, SegmentedControl, Stack, Text } from "@mantine/core";
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconArrowsMove,
  IconBucketDroplet,
  IconColorPicker,
  IconEraser,
  IconPencil,
  IconZoomIn,
  IconZoomOut,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { DRAWING_TOOLS, MAX_ZOOM, MIN_ZOOM, type DrawingTool } from "../domain/editor";
import { stepZoom } from "../domain/zoom";
import { ToolButton } from "./ToolButton";

const TOOL_ICONS = {
  move: IconArrowsMove,
  pencil: IconPencil,
  eraser: IconEraser,
  pick: IconColorPicker,
  fill: IconBucketDroplet,
};

interface DrawingToolbarProps {
  tool: DrawingTool;
  zoom: number;
  canUndo: boolean;
  canRedo: boolean;
  onTool: (tool: DrawingTool) => void;
  onZoom: (zoom: number) => void;
  onUndo: () => void;
  onRedo: () => void;
}

export function DrawingToolbar({
  tool,
  zoom,
  canUndo,
  canRedo,
  onTool,
  onZoom,
  onUndo,
  onRedo,
}: DrawingToolbarProps) {
  const { t } = useTranslation();

  return (
    <Stack gap="xs">
      <SegmentedControl
        fullWidth
        aria-label={t("draw.tool")}
        value={tool}
        onChange={onTool}
        data={DRAWING_TOOLS.map((value) => {
          const Icon = TOOL_ICONS[value];
          return {
            value,
            label: (
              <Stack gap={0} align="center">
                <Icon />
                <Text span size="xs">
                  {t(`draw.tools.${value}`)}
                </Text>
              </Stack>
            ),
          };
        })}
      />
      <Group justify="space-between">
        <Group gap="xs">
          <ToolButton
            label={t("draw.undo")}
            icon={IconArrowBackUp}
            disabled={!canUndo}
            onClick={onUndo}
          />
          <ToolButton
            label={t("draw.redo")}
            icon={IconArrowForwardUp}
            disabled={!canRedo}
            onClick={onRedo}
          />
        </Group>
        <Group gap="xs">
          <ToolButton
            label={t("draw.zoomOut")}
            icon={IconZoomOut}
            disabled={zoom <= MIN_ZOOM}
            onClick={() => onZoom(stepZoom(zoom, -1))}
          />
          <Text size="sm" c="dimmed" aria-live="polite">
            {t("draw.zoom", { value: zoom })}
          </Text>
          <ToolButton
            label={t("draw.zoomIn")}
            icon={IconZoomIn}
            disabled={zoom >= MAX_ZOOM}
            onClick={() => onZoom(stepZoom(zoom, 1))}
          />
        </Group>
      </Group>
    </Stack>
  );
}

import { ActionIcon, Stack } from "@mantine/core";
import { IconMinus, IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import {
  cellSizeToPosition,
  positionToCellSize,
  stepCellSize,
  type Grid,
} from "../domain/gridDetection";
import { LabeledSlider } from "./LabeledSlider";

const OFFSET_STEP = 0.5;
/** Share of the whole slider. */
const END_POSITION = 1;
const SIZE_POSITION_STEP = 0.001;

interface GridControlsProps {
  grid: Grid;
  minCellSize: number;
  maxCellSize: number;
  /** Fine adjustment of the cell size, in pixels. */
  cellSizeStep: number;
  onCellSize: (cellSize: number) => void;
  onGrid: (grid: Grid) => void;
}

/** Cell size and position of the grid. */
export function GridControls({
  grid,
  minCellSize,
  maxCellSize,
  cellSizeStep,
  onCellSize,
  onGrid,
}: GridControlsProps) {
  const { t } = useTranslation();
  const pixels = (value: number) => t("adjust.pixels", { value });

  const range = { min: minCellSize, max: maxCellSize };

  const stepButton = (direction: 1 | -1) => {
    const next = stepCellSize(grid.cellSize, cellSizeStep, direction);
    const Icon = direction > 0 ? IconPlus : IconMinus;
    return (
      <ActionIcon
        variant="default"
        size="input-md"
        aria-label={t(direction > 0 ? "adjust.larger" : "adjust.smaller")}
        // A detected size can be below the minimum: it can still grow
        disabled={direction > 0 ? next > maxCellSize : next < minCellSize}
        onClick={() => onCellSize(next)}
      >
        <Icon />
      </ActionIcon>
    );
  };

  return (
    <Stack>
      <LabeledSlider
        label={t("adjust.cellSize")}
        description={t("adjust.cellSizeHelp")}
        value={cellSizeToPosition(grid.cellSize, range)}
        valueText={pixels(grid.cellSize)}
        max={END_POSITION}
        step={SIZE_POSITION_STEP}
        onChange={(position) => onCellSize(positionToCellSize(position, range, cellSizeStep))}
        before={stepButton(-1)}
        after={stepButton(1)}
      />
      {(["offsetX", "offsetY"] as const).map((axis) => (
        <LabeledSlider
          key={axis}
          label={t(`adjust.${axis}`)}
          value={grid[axis]}
          valueText={pixels(grid[axis])}
          max={grid.cellSize}
          step={OFFSET_STEP}
          onChange={(offset) => onGrid({ ...grid, [axis]: offset })}
        />
      ))}
    </Stack>
  );
}

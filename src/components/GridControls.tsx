import { Input, NumberInput, Slider, Stack } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { Grid } from "../domain/gridDetection";

const CELL_SIZE_DECIMALS = 2;
const OFFSET_STEP = 0.5;

interface GridControlsProps {
  grid: Grid;
  minCellSize: number;
  maxCellSize: number;
  onCellSize: (cellSize: number) => void;
  onGrid: (grid: Grid) => void;
}

export function GridControls({
  grid,
  minCellSize,
  maxCellSize,
  onCellSize,
  onGrid,
}: GridControlsProps) {
  const { t } = useTranslation();
  const isValid = (value: unknown): value is number =>
    typeof value === "number" && value >= minCellSize && value <= maxCellSize;

  return (
    <Stack>
      <NumberInput
        label={t("adjust.cellSize")}
        value={Number(grid.cellSize.toFixed(CELL_SIZE_DECIMALS))}
        min={minCellSize}
        max={maxCellSize}
        decimalScale={CELL_SIZE_DECIMALS}
        onChange={(value) => {
          if (isValid(value)) onCellSize(value);
        }}
      />
      {(["offsetX", "offsetY"] as const).map((axis) => (
        <Input.Wrapper key={axis} label={t(`adjust.${axis}`)}>
          <Slider
            value={grid[axis]}
            max={grid.cellSize}
            step={OFFSET_STEP}
            onChange={(offset) => onGrid({ ...grid, [axis]: offset })}
            thumbLabel={t(`adjust.${axis}`)}
          />
        </Input.Wrapper>
      ))}
    </Stack>
  );
}

import { colorDistance } from "./color";

/** Pixel art reduced to one color per cell. */
export interface CellGrid {
  columns: number;
  rows: number;
  /** #rrggbb or null when empty, row by row. */
  colors: (string | null)[];
}

export interface CellPosition {
  row: number;
  column: number;
}

/** Perceived color difference under which a cell still belongs to the background. */
export const BACKGROUND_TOLERANCE = 0.04;
/** Share of the border that a background fills. Below it, the drawing fills the image. */
const MIN_BACKGROUND_SHARE = 0.5;

export function cellAt(cells: CellGrid, row: number, column: number): string | null {
  if (row < 0 || row >= cells.rows || column < 0 || column >= cells.columns) return null;
  return cells.colors[row * cells.columns + column] ?? null;
}

export function listCells(cells: CellGrid): (CellPosition & { color: string | null })[] {
  return cells.colors.map((color, index) => ({
    row: Math.floor(index / cells.columns),
    column: index % cells.columns,
    color,
  }));
}

/** Colors with their number of cells, most frequent first. */
export function countColors(
  colors: Iterable<string | null>,
): { color: string | null; count: number }[] {
  const counts = new Map<string | null, number>();
  for (const color of colors) counts.set(color, (counts.get(color) ?? 0) + 1);
  return Array.from(counts, ([color, count]) => ({ color, count })).toSorted(
    (a, b) => b.count - a.count,
  );
}

/**
 * Empties the plain background connected to the borders.
 * Areas of the same color enclosed in the drawing are kept, and so are drawings that
 * already have a transparent border or that a removal would empty.
 */
export function removeBackground(cells: CellGrid): CellGrid {
  const isBorder = ({ row, column }: CellPosition) =>
    row === 0 || column === 0 || row === cells.rows - 1 || column === cells.columns - 1;
  const border = listCells(cells).filter(isBorder);
  if (border.some(({ color }) => color === null)) return cells;
  const [mostFrequent] = countColors(border.map(({ color }) => color));
  const background = mostFrequent?.color;
  if (!background || mostFrequent.count < border.length * MIN_BACKGROUND_SHARE) return cells;

  const backgroundColors = new Set(
    [...new Set(cells.colors)].filter(
      (color) => color && colorDistance(color, background) <= BACKGROUND_TOLERANCE,
    ),
  );
  const colors = [...cells.colors];
  const pending: CellPosition[] = border;
  while (pending.length > 0) {
    const { row, column } = pending.pop()!;
    if (row < 0 || row >= cells.rows || column < 0 || column >= cells.columns) continue;
    const index = row * cells.columns + column;
    const color = colors[index];
    if (!color || !backgroundColors.has(color)) continue;
    colors[index] = null;
    pending.push(
      { row: row - 1, column },
      { row: row + 1, column },
      { row, column: column - 1 },
      { row, column: column + 1 },
    );
  }
  return colors.some(Boolean) ? { ...cells, colors } : cells;
}

/** Drops empty rows and columns around the drawing. */
export function trimEmptyBorders(cells: CellGrid): { cells: CellGrid; origin: CellPosition } {
  let [top, left, bottom, right] = [cells.rows, cells.columns, -1, -1];
  for (const { row, column, color } of listCells(cells)) {
    if (!color) continue;
    top = Math.min(top, row);
    bottom = Math.max(bottom, row);
    left = Math.min(left, column);
    right = Math.max(right, column);
  }
  if (bottom < 0) {
    return { cells: { columns: 0, rows: 0, colors: [] }, origin: { row: 0, column: 0 } };
  }
  const columns = right - left + 1;
  const rows = bottom - top + 1;
  return {
    cells: {
      columns,
      rows,
      colors: Array.from({ length: rows * columns }, (_cell, index) =>
        cellAt(cells, top + Math.floor(index / columns), left + (index % columns)),
      ),
    },
    origin: { row: top, column: left },
  };
}

import { countColors, type CellGrid } from "./cellGrid";
import { colorDistance } from "./color";

/**
 * Replaces near-identical colors with the most frequent one.
 * `threshold` is an OKLab distance; 0 keeps every color untouched.
 */
export function mergeSimilarColors(cells: CellGrid, threshold: number): CellGrid {
  if (threshold <= 0) return cells;

  const kept: string[] = [];
  const replacements = new Map<string, string>();
  for (const { color } of countColors(cells.colors)) {
    if (!color) continue;
    const similar = kept.find((candidate) => colorDistance(candidate, color) <= threshold);
    if (!similar) kept.push(color);
    replacements.set(color, similar ?? color);
  }
  return {
    ...cells,
    colors: cells.colors.map((color) => color && (replacements.get(color) ?? color)),
  };
}

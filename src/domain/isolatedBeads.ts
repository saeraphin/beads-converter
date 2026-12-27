import { colorDistance } from "./color";
import type { Drawing } from "./drawing";
import { neighbors } from "./geometry";

/**
 * A bead that touches none of its color takes the most frequent color around it, or the closest
 * one among equals. One pass is enough: a changed bead and the one it copies touch each other.
 * Beads with only empty slots around them stay.
 */
export function mergeIsolatedBeads(drawing: Drawing): Drawing {
  const merged = drawing.map((row) => [...row]);
  merged.forEach((colors, row) => {
    colors.forEach((color, col) => {
      if (!color) return;
      const around = neighbors({ row, col }).flatMap((slot) => merged[slot.row]?.[slot.col] ?? []);
      if (around.length === 0 || around.includes(color)) return;
      const countOf = (other: string) => around.filter((neighbor) => neighbor === other).length;
      colors[col] = around.reduce((best, other) => {
        const difference = countOf(other) - countOf(best);
        const isBetter =
          difference > 0 ||
          (difference === 0 && colorDistance(other, color) < colorDistance(best, color));
        return isBetter ? other : best;
      });
    });
  });
  return merged;
}

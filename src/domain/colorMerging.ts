import { countColors, type CellGrid } from "./cellGrid";
import { perceptualDistance, toPerceptual } from "./color";
import type { Triplet } from "./oklabMatrices";

interface KeptColor {
  color: string;
  lab: Triplet;
  /** 0 = most frequent. */
  rank: number;
}

const NEIGHBOR_STEPS = [-1, 0, 1];

/**
 * Colors sorted into cubes of perceptual space, `reach` wide. Similar colors are then
 * in the same cube or next to it, which avoids comparing every pair.
 */
class ColorIndex {
  private readonly cubes = new Map<string, KeptColor[]>();
  private size = 0;

  constructor(private readonly reach: number) {}

  add(color: string, lab: Triplet): void {
    const key = this.cubeOf(lab).join();
    const cube = this.cubes.get(key) ?? [];
    cube.push({ color, lab, rank: this.size++ });
    this.cubes.set(key, cube);
  }

  /** First added color within reach. */
  findSimilar(lab: Triplet): string | undefined {
    const [x, y, z] = this.cubeOf(lab);
    let first: KeptColor | undefined;
    for (const dx of NEIGHBOR_STEPS) {
      for (const dy of NEIGHBOR_STEPS) {
        for (const dz of NEIGHBOR_STEPS) {
          for (const kept of this.cubes.get([x + dx, y + dy, z + dz].join()) ?? []) {
            if (first && first.rank < kept.rank) break;
            if (perceptualDistance(kept.lab, lab) <= this.reach) first = kept;
          }
        }
      }
    }
    return first?.color;
  }

  private cubeOf([lightness, a, b]: Triplet): Triplet {
    const position = (value: number) => Math.floor(value / this.reach);
    return [position(lightness), position(a), position(b)];
  }
}

/**
 * Replaces near-identical colors with the most frequent one.
 * `threshold` is a perceived distance; 0 keeps every color untouched.
 */
export function mergeSimilarColors(cells: CellGrid, threshold: number): CellGrid {
  if (threshold <= 0) return cells;

  const kept = new ColorIndex(threshold);
  const replacements = new Map<string, string>();
  for (const { color } of countColors(cells.colors)) {
    if (!color) continue;
    const lab = toPerceptual(color);
    const similar = kept.findSimilar(lab);
    if (!similar) kept.add(color, lab);
    replacements.set(color, similar ?? color);
  }
  return {
    ...cells,
    colors: cells.colors.map((color) => color && (replacements.get(color) ?? color)),
  };
}

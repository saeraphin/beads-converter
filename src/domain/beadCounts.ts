import type { BeadColor } from "./types";

/** Easy to tell apart on a printed pattern. Skips I, O, 0 and 1. */
const SYMBOLS = Array.from("ABCDEFGHJKLMNPQRSTUVWXYZ23456789ΓΔΘΛΞΠΣΦΨΩ");

export interface BeadCount<Bead extends BeadColor = BeadColor> {
  bead: Bead;
  count: number;
}

/** Character of each bead of a pattern, by bead id. */
export type BeadSymbols = ReadonlyMap<string, string>;

/** Beads to prepare, most used first, seam beads included. */
export function countByBead<Bead extends BeadColor>(rows: (Bead | null)[][]): BeadCount<Bead>[] {
  const counts = new Map<string, BeadCount<Bead>>();
  for (const bead of rows.flat()) {
    if (!bead) continue;
    const entry = counts.get(bead.id) ?? { bead, count: 0 };
    entry.count++;
    counts.set(bead.id, entry);
  }
  return [...counts.values()].toSorted((a, b) => b.count - a.count);
}

/** Total of a list of beads. */
export const countListed = (entries: readonly BeadCount[]): number =>
  entries.reduce((total, { count }) => total + count, 0);

/**
 * Gives a character to each bead of a pattern, in palette order. There are more beads than
 * readable characters: past the last one, beads have none and rely on their color and shape.
 */
export function assignSymbols(
  rows: (BeadColor | null)[][],
  palette: readonly BeadColor[],
): BeadSymbols {
  const usedIds = new Set(rows.flat().map((bead) => bead?.id));
  const used = palette.filter(({ id }) => usedIds.has(id)).slice(0, SYMBOLS.length);
  return new Map(used.map(({ id }, index) => [id, SYMBOLS[index]!]));
}

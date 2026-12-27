import type { BeadColor } from "./types";

export interface BeadCount<Bead extends BeadColor = BeadColor> {
  bead: Bead;
  count: number;
}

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

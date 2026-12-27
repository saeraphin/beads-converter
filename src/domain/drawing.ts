import { neighbors, type SlotPosition } from "./geometry";

/** One #rrggbb color or null per slot, one entry per row. */
export type Drawing = (string | null)[][];

/**
 * Colors some slots; null empties them. Positions outside the board are ignored.
 * Unchanged rows are reused, and so is the whole drawing when nothing changes.
 */
export function paintSlots(
  drawing: Drawing,
  slots: readonly SlotPosition[],
  color: string | null,
): Drawing {
  const changed = new Map<number, (string | null)[]>();
  for (const { row, col } of slots) {
    const current = changed.get(row) ?? drawing[row];
    if (!current || current[col] === undefined || current[col] === color) continue;
    const next = changed.get(row) ?? [...current];
    next[col] = color;
    changed.set(row, next);
  }
  if (changed.size === 0) return drawing;
  return drawing.map((colors, row) => changed.get(row) ?? colors);
}

/** Slots of the same color, or empty, connected to a slot through their 6 neighbors. */
export function connectedSlots(drawing: Drawing, start: SlotPosition): SlotPosition[] {
  const color = drawing[start.row]?.[start.col];
  if (color === undefined) return [];
  const seen = new Set<string>();
  const connected: SlotPosition[] = [];
  const pending = [start];
  while (pending.length > 0) {
    const slot = pending.pop()!;
    const key = `${slot.row},${slot.col}`;
    if (seen.has(key) || drawing[slot.row]?.[slot.col] !== color) continue;
    seen.add(key);
    connected.push(slot);
    pending.push(...neighbors(slot));
  }
  return connected;
}

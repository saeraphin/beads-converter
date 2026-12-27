import { isHexColor } from "./color";
import type { BeadColor } from "./types";

/** What the user changed in the default palette. Everything else stays up to date with it. */
export interface PaletteChanges {
  version: 1;
  /** Beads the user does not own. */
  untickedIds: string[];
  /** Edited beads, which replace the default one with the same id, and added ones. */
  beads: BeadColor[];
}

export const NO_PALETTE_CHANGES: PaletteChanges = { version: 1, untickedIds: [], beads: [] };

export interface PaletteBead extends BeadColor {
  /** Only ticked beads are used in patterns. */
  ticked: boolean;
  origin: "default" | "edited" | "added";
}

/** What the user fills in for a bead. */
export type BeadDraft = Pick<BeadColor, "name" | "hex" | "symbol">;

export type BeadDraftError = "noName" | "noColor" | "noSymbol" | "symbolTaken";
export type BeadDraftErrors = Partial<Record<keyof BeadDraft, BeadDraftError>>;

/** Easy to tell apart on a printed pattern. Skips I, O, 0 and 1. */
const SYMBOLS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789ΓΔΘΛΞΠΣΦΨΩ";

export function buildPalette(
  defaults: readonly BeadColor[],
  { untickedIds, beads }: PaletteChanges,
): PaletteBead[] {
  const unticked = new Set(untickedIds);
  const changed = new Map(beads.map((bead) => [bead.id, bead]));
  const defaultIds = new Set(defaults.map(({ id }) => id));
  const withState = (bead: BeadColor, origin: PaletteBead["origin"]) => ({
    ...bead,
    ticked: !unticked.has(bead.id),
    origin,
  });
  return [
    ...defaults.map((bead) => {
      const edited = changed.get(bead.id);
      return edited ? withState(edited, "edited") : withState(bead, "default");
    }),
    ...beads.filter(({ id }) => !defaultIds.has(id)).map((bead) => withState(bead, "added")),
  ];
}

export function setTicked(
  changes: PaletteChanges,
  ids: readonly string[],
  ticked: boolean,
): PaletteChanges {
  const others = changes.untickedIds.filter((id) => !ids.includes(id));
  return { ...changes, untickedIds: ticked ? others : [...others, ...ids] };
}

/** Adds a bead, or replaces the one with the same id. */
export function putBead(changes: PaletteChanges, bead: BeadColor): PaletteChanges {
  const known = changes.beads.some(({ id }) => id === bead.id);
  return {
    ...changes,
    beads: known
      ? changes.beads.map((other) => (other.id === bead.id ? bead : other))
      : [...changes.beads, bead],
  };
}

/** Restores a default bead, or deletes an added one. */
export function dropBead(changes: PaletteChanges, id: string): PaletteChanges {
  return { ...changes, beads: changes.beads.filter((bead) => bead.id !== id) };
}

/** First symbol that no bead uses, or an empty text when they are all taken. */
export function nextSymbol(beads: readonly BeadColor[]): string {
  const taken = new Set(beads.map(({ symbol }) => symbol));
  return Array.from(SYMBOLS).find((symbol) => !taken.has(symbol)) ?? "";
}

/**
 * Adds the edited and added beads of a file. A bead that differs from the user's own is
 * left out and returned in `kept`: other patterns may rely on it.
 *
 * `untickedIds` comes with full backups, which also restore an untouched palette.
 */
export function importBeads(
  defaults: readonly BeadColor[],
  changes: PaletteChanges,
  { beads, untickedIds }: { beads: readonly BeadColor[]; untickedIds: string[] | null },
): { changes: PaletteChanges; added: number; kept: BeadColor[] } {
  const isUntouched = changes.beads.length === 0 && changes.untickedIds.length === 0;
  if (untickedIds && isUntouched) {
    return {
      changes: { ...changes, beads: [...beads], untickedIds },
      added: beads.length,
      kept: [],
    };
  }

  let next = changes;
  let added = 0;
  const kept: BeadColor[] = [];
  for (const bead of beads) {
    const palette = buildPalette(defaults, next);
    const own = palette.find(({ id }) => id === bead.id);
    if (own) {
      // Symbols do not count: they can change on import
      const isSame = own.name === bead.name && own.hex.toLowerCase() === bead.hex.toLowerCase();
      if (!isSame) kept.push(own);
      continue;
    }
    const isTaken = palette.some(({ symbol }) => symbol === bead.symbol);
    const symbol = (isTaken && nextSymbol(palette)) || bead.symbol;
    next = putBead(next, { ...bead, symbol });
    added++;
  }
  return { changes: next, added, kept };
}

/** `others` are the beads that must not share its symbol. */
export function checkBeadDraft(draft: BeadDraft, others: readonly BeadColor[]): BeadDraftErrors {
  const errors: BeadDraftErrors = {};
  if (!draft.name?.trim()) errors.name = "noName";
  if (!isHexColor(draft.hex)) errors.hex = "noColor";
  if (!isSymbol(draft.symbol)) errors.symbol = "noSymbol";
  else if (others.some(({ symbol }) => symbol === draft.symbol)) errors.symbol = "symbolTaken";
  return errors;
}

function isSymbol(value: string): boolean {
  return value.trim() !== "" && Array.from(value).length === 1;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export function isBeadColor(value: unknown): value is BeadColor {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (value.name === undefined || typeof value.name === "string") &&
    typeof value.hex === "string" &&
    isHexColor(value.hex) &&
    typeof value.symbol === "string" &&
    isSymbol(value.symbol) &&
    typeof value.provisional === "boolean"
  );
}

/** Checks data read from storage. */
export function isPaletteChanges(value: unknown): value is PaletteChanges {
  return (
    isRecord(value) &&
    value.version === NO_PALETTE_CHANGES.version &&
    Array.isArray(value.untickedIds) &&
    value.untickedIds.every((id) => typeof id === "string") &&
    Array.isArray(value.beads) &&
    value.beads.every(isBeadColor)
  );
}

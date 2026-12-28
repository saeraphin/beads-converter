import { isHexColor } from "./color";
import {
  BEAD_FINISHES,
  BEAD_SHAPES,
  type BeadColor,
  type BeadFinish,
  type BeadShape,
} from "./types";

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
export type BeadDraft = Pick<BeadColor, "name" | "hex" | "shape" | "finish">;

export type BeadDraftError = "noName" | "noColor";
export type BeadDraftErrors = Partial<Record<keyof BeadDraft, BeadDraftError>>;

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
      return edited
        ? withState({ ...edited, nameKey: bead.nameKey }, "edited")
        : withState(bead, "default");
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

export interface BeadGroup<Bead extends BeadColor = BeadColor> {
  shape: BeadShape;
  beads: Bead[];
  finishes: { finish: BeadFinish; beads: Bead[] }[];
}

/** Beads by shape, then by finish. Keeps the order of the beads and leaves out empty groups. */
export function groupBeads<Bead extends BeadColor>(beads: readonly Bead[]): BeadGroup<Bead>[] {
  return BEAD_SHAPES.map((shape) => {
    const sameShape = beads.filter((bead) => bead.shape === shape);
    const finishes = BEAD_FINISHES.map((finish) => ({
      finish,
      beads: sameShape.filter((bead) => bead.finish === finish),
    }));
    return {
      shape,
      beads: sameShape,
      finishes: finishes.filter((group) => group.beads.length > 0),
    };
  }).filter((group) => group.beads.length > 0);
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
): {
  changes: PaletteChanges;
  added: number;
  kept: BeadColor[];
  /** The list of the file, when it differs from the user's own, which stays. */
  otherUntickedIds: string[] | null;
} {
  const isUntouched = changes.beads.length === 0 && changes.untickedIds.length === 0;
  if (untickedIds && isUntouched) {
    return {
      changes: { ...changes, beads: [...beads], untickedIds },
      added: beads.length,
      kept: [],
      otherUntickedIds: null,
    };
  }

  let next = changes;
  let added = 0;
  const kept: BeadColor[] = [];
  for (const bead of beads) {
    const palette = buildPalette(defaults, next);
    const own = palette.find(({ id }) => id === bead.id);
    if (own) {
      const isSame =
        own.name === bead.name &&
        own.hex.toLowerCase() === bead.hex.toLowerCase() &&
        own.shape === bead.shape &&
        own.finish === bead.finish;
      if (!isSame) kept.push(own);
      continue;
    }
    next = putBead(next, bead);
    added++;
  }
  const own = new Set(changes.untickedIds);
  const isSameList =
    !untickedIds || (untickedIds.length === own.size && untickedIds.every((id) => own.has(id)));
  return { changes: next, added, kept, otherUntickedIds: isSameList ? null : untickedIds };
}

export function checkBeadDraft(draft: BeadDraft): BeadDraftErrors {
  const errors: BeadDraftErrors = {};
  if (!draft.name?.trim()) errors.name = "noName";
  if (!isHexColor(draft.hex)) errors.hex = "noColor";
  return errors;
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
    BEAD_SHAPES.some((shape) => shape === value.shape) &&
    BEAD_FINISHES.some((finish) => finish === value.finish)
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

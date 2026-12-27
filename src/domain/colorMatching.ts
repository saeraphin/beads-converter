import type { PaletteBead } from "./beadPalette";
import { perceptualDistance, toPerceptual } from "./color";
import type { Pattern, SourceColor } from "./types";

export interface RankedBead {
  bead: PaletteBead;
  /** Perceived distance to the source color: 0 = identical. */
  distance: number;
}

export interface ColorMatch {
  color: SourceColor;
  /** Bead used on the pattern, always a ticked one. null = no bead. */
  bead: PaletteBead | null;
  /** null without a bead. */
  distance: number | null;
  /**
   * - "suggested": closest ticked bead;
   * - "chosen": picked by hand, never replaced automatically;
   * - "unavailable": picked by hand but no longer ticked, so the closest one stands in.
   */
  status: "suggested" | "chosen" | "unavailable";
  /** Approved by the user. Never true when the approved bead is unavailable. */
  checked: boolean;
  /** The unavailable choice, unless the bead was deleted. */
  unavailableBead: PaletteBead | null;
  /** True when another color uses the same bead, which can hide an outline or a shadow. */
  shared: boolean;
  /** Closest bead that no color uses, when this one is shared. */
  alternative: PaletteBead | null;
  /** Ticked beads, closest first. */
  ranking: RankedBead[];
}

export type MatchQuality = "close" | "similar" | "far";

/*
 * Perceived distances, see `toPerceptual`, set by eye. About 0.02 is the smallest visible difference;
 * neighbors in the default palette, such as red and dark red, are about 0.2 apart.
 */
const CLOSE_DISTANCE = 0.05;
/** Pure black is 0.124 away from the black bead of the default palette. */
const SIMILAR_DISTANCE = 0.15;

export function matchQuality(distance: number): MatchQuality {
  if (distance <= CLOSE_DISTANCE) return "close";
  return distance <= SIMILAR_DISTANCE ? "similar" : "far";
}

/** Beads from closest to furthest. At equal distance, palette order wins. */
export function rankBeads(hex: string, beads: readonly PaletteBead[]): RankedBead[] {
  return createRanker(beads)(hex);
}

/** Converts the beads only once, for patterns with many colors. */
function createRanker(beads: readonly PaletteBead[]): (hex: string) => RankedBead[] {
  const candidates = beads.map((bead) => ({ bead, position: toPerceptual(bead.hex) }));
  return (hex) => {
    const target = toPerceptual(hex);
    return candidates
      .map(({ bead, position }) => ({ bead, distance: perceptualDistance(target, position) }))
      .toSorted((a, b) => a.distance - b.distance);
  };
}

/** One line per source color, in the same order. */
export function matchColors(pattern: Pattern, palette: readonly PaletteBead[]): ColorMatch[] {
  const rank = createRanker(palette.filter(({ ticked }) => ticked));
  const checkedColors = new Set(pattern.checkedColors);
  const lines = pattern.sourceColors.map((color) => {
    const ranking = rank(color.hex);
    return { color, ranking, ...pickBead(pattern.colorMapping[color.id], ranking, palette) };
  });

  const uses = new Map<string, number>();
  for (const { used } of lines) {
    if (used) uses.set(used.bead.id, (uses.get(used.bead.id) ?? 0) + 1);
  }
  return lines.map(({ used, ...line }) => {
    const shared = used !== null && uses.get(used.bead.id)! > 1;
    return {
      ...line,
      checked: line.status === "chosen" && checkedColors.has(line.color.id),
      bead: used?.bead ?? null,
      distance: used?.distance ?? null,
      shared,
      alternative: shared
        ? (line.ranking.find(({ bead }) => !uses.has(bead.id))?.bead ?? null)
        : null,
    };
  });
}

/** `choice` is undefined without a manual choice, null for "no bead". */
function pickBead(
  choice: string | null | undefined,
  ranking: RankedBead[],
  palette: readonly PaletteBead[],
): Pick<ColorMatch, "status" | "unavailableBead"> & { used: RankedBead | null } {
  const closest = ranking[0] ?? null;
  if (choice === undefined) return { status: "suggested", unavailableBead: null, used: closest };
  if (choice === null) return { status: "chosen", unavailableBead: null, used: null };

  const chosen = ranking.find(({ bead }) => bead.id === choice);
  if (chosen) return { status: "chosen", unavailableBead: null, used: chosen };
  const unavailableBead = palette.find(({ id }) => id === choice) ?? null;
  return { status: "unavailable", unavailableBead, used: closest };
}

/** Bead of each slot. Beads set by hand win over the color matches. */
export function beadsOnBoard(
  pattern: Pattern,
  matches: readonly ColorMatch[],
  palette: readonly PaletteBead[],
): (PaletteBead | null)[][] {
  const beadByColor = new Map(matches.map(({ color, bead }) => [color.id, bead]));
  const ticked = palette.filter((bead) => bead.ticked);
  const tickedById = new Map(ticked.map((bead) => [bead.id, bead]));
  const closestTicked = (id: string) => {
    const wanted = palette.find((bead) => bead.id === id);
    return wanted ? (rankBeads(wanted.hex, ticked)[0]?.bead ?? null) : null;
  };

  return pattern.rows.map((slots, row) =>
    slots.map((colorId, col) => {
      const override = pattern.overrides[`${row},${col}`];
      if (override === null) return null;
      if (override !== undefined) return tickedById.get(override) ?? closestTicked(override);
      return colorId === null ? null : (beadByColor.get(colorId) ?? null);
    }),
  );
}

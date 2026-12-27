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
  /** Bead used on the pattern, always a ticked one. null = no bead, or none to suggest. */
  bead: PaletteBead | null;
  /** null without a bead. */
  distance: number | null;
  /**
   * - "suggested": closest ticked round bead;
   * - "chosen": picked by hand, never replaced automatically;
   * - "unavailable": picked by hand but no longer ticked, so the suggestion stands in.
   */
  status: "suggested" | "chosen" | "unavailable";
  /** Approved by the user. Never true when the approved bead is unavailable. */
  checked: boolean;
  /** The unavailable choice, unless the bead was deleted. */
  unavailableBead: PaletteBead | null;
  /** True when another color uses the same bead, which can hide an outline or a shadow. */
  shared: boolean;
  /** Closest round bead. null when none is ticked. */
  suggestion: PaletteBead | null;
  /** Closest round bead that no color uses, when this one is shared. */
  alternative: PaletteBead | null;
  /** Ticked beads of every shape, closest first. */
  ranking: RankedBead[];
}

export type MatchQuality = "close" | "similar" | "far";

/* Distances, see `toMatchable`, set by eye. */

/** Smallest visible difference. */
const VISIBLE_DISTANCE = 0.02;
const CLOSE_DISTANCE = 0.05;
const SIMILAR_DISTANCE = 0.15;

/**
 * A grey should not become a purple of the same lightness: hue and saturation count more
 * than in `toPerceptual`. Set by eye on pixel art palettes.
 */
const HUE_WEIGHT = 1.5;
/** Real beads are neither pure black nor pure white: beyond these, all look the same. */
const DARKEST_LIGHTNESS = 0.2;
const LIGHTEST_LIGHTNESS = 0.95;

export function matchQuality(distance: number): MatchQuality {
  if (distance <= CLOSE_DISTANCE) return "close";
  return distance <= SIMILAR_DISTANCE ? "similar" : "far";
}

/** Beads from closest to furthest. At equal distance, palette order wins. */
export function rankBeads(hex: string, beads: readonly PaletteBead[]): RankedBead[] {
  return createRanker(beads)(hex);
}

function toMatchable(hex: string): ReturnType<typeof toPerceptual> {
  const [lightness, a, b] = toPerceptual(hex);
  const visibleLightness = Math.min(Math.max(lightness, DARKEST_LIGHTNESS), LIGHTEST_LIGHTNESS);
  return [visibleLightness, a * HUE_WEIGHT, b * HUE_WEIGHT];
}

/** Converts the beads only once, for patterns with many colors. */
function createRanker(beads: readonly PaletteBead[]): (hex: string) => RankedBead[] {
  const candidates = beads.map((bead) => ({ bead, position: toMatchable(bead.hex) }));
  return (hex) => {
    const target = toMatchable(hex);
    return candidates
      .map(({ bead, position }) => ({ bead, distance: perceptualDistance(target, position) }))
      .toSorted((a, b) => a.distance - b.distance);
  };
}

const isRound = ({ bead }: RankedBead) => bead.shape === "round";

/**
 * Bead to use without a choice from the user. Only round ones: mixing shapes is a decision.
 * When the difference is invisible, opaque beads win over the other finishes.
 */
function suggestBead(ranking: readonly RankedBead[]): RankedBead | null {
  const closest = ranking.find(isRound);
  if (!closest) return null;
  const opaque = ranking.find((ranked) => isRound(ranked) && ranked.bead.finish === "opaque");
  const isAsClose = opaque && opaque.distance - closest.distance < VISIBLE_DISTANCE;
  return isAsClose ? opaque : closest;
}

/** One line per source color, in the same order. */
export function matchColors(pattern: Pattern, palette: readonly PaletteBead[]): ColorMatch[] {
  const rank = createRanker(palette.filter(({ ticked }) => ticked));
  const checkedColors = new Set(pattern.checkedColors);
  const lines = pattern.sourceColors.map((color) => {
    const ranking = rank(color.hex);
    const suggestion = suggestBead(ranking);
    const choice = pattern.colorMapping[color.id];
    return { color, ranking, suggestion, ...pickBead(choice, suggestion, ranking, palette) };
  });

  const uses = new Map<string, number>();
  for (const { used } of lines) {
    if (used) uses.set(used.bead.id, (uses.get(used.bead.id) ?? 0) + 1);
  }
  return lines.map(({ used, ...line }) => {
    const shared = used !== null && uses.get(used.bead.id)! > 1;
    return {
      ...line,
      suggestion: line.suggestion?.bead ?? null,
      checked: line.status === "chosen" && checkedColors.has(line.color.id),
      bead: used?.bead ?? null,
      distance: used?.distance ?? null,
      shared,
      alternative: shared
        ? (line.ranking.find((ranked) => isRound(ranked) && !uses.has(ranked.bead.id))?.bead ??
          null)
        : null,
    };
  });
}

/** `choice` is undefined without a manual choice, null for "no bead". */
function pickBead(
  choice: string | null | undefined,
  suggestion: RankedBead | null,
  ranking: readonly RankedBead[],
  palette: readonly PaletteBead[],
): Pick<ColorMatch, "status" | "unavailableBead"> & { used: RankedBead | null } {
  if (choice === undefined) return { status: "suggested", unavailableBead: null, used: suggestion };
  if (choice === null) return { status: "chosen", unavailableBead: null, used: null };

  const chosen = ranking.find(({ bead }) => bead.id === choice);
  if (chosen) return { status: "chosen", unavailableBead: null, used: chosen };
  const unavailableBead = palette.find(({ id }) => id === choice) ?? null;
  return { status: "unavailable", unavailableBead, used: suggestion };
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
  const standIn = (id: string) => {
    const wanted = palette.find((bead) => bead.id === id);
    return wanted ? (suggestBead(rankBeads(wanted.hex, ticked))?.bead ?? null) : null;
  };

  return pattern.rows.map((slots, row) =>
    slots.map((colorId, col) => {
      const override = pattern.overrides[`${row},${col}`];
      if (override === null) return null;
      if (override !== undefined) return tickedById.get(override) ?? standIn(override);
      return colorId === null ? null : (beadByColor.get(colorId) ?? null);
    }),
  );
}

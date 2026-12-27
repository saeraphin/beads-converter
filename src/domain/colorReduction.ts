import { countColors } from "./cellGrid";
import { perceptualDistance, toPerceptual } from "./color";
import type { Drawing } from "./drawing";
import type { Triplet } from "./oklabMatrices";

/** Groups barely move after that. */
const MAX_ROUNDS = 12;
/** Perceived distance under which a new group would not be noticed. */
const MIN_GROUP_DISTANCE = 0.03;

/** Share of its group from which a color is a plain area, not one shade among others. */
const PLAIN_SHARE = 0.25;

interface WeightedColor {
  hex: string;
  count: number;
  position: Triplet;
}

/**
 * Keeps at most `maxColors`, by grouping the colors that look alike (k-means).
 * Each group takes one of its own colors, so that plain areas keep theirs.
 * Nothing is random: the same drawing always gives the same colors.
 */
export function reduceColors(drawing: Drawing, maxColors: number): Drawing {
  const colors = countColors(drawing.flat()).flatMap(({ color, count }) =>
    color ? [{ hex: color, count, position: toPerceptual(color) }] : [],
  );
  if (colors.length === 0) return drawing;

  let groups = groupByCenter(colors, pickCenters(colors, maxColors));
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const next = groupByCenter(colors, groups.map(averagePosition));
    const isStable =
      next.length === groups.length &&
      next.every((group, index) => group.length === groups[index]!.length);
    groups = next;
    if (isStable) break;
  }

  const replacements = new Map(
    groups.flatMap((group) => {
      const representative = representativeOf(group);
      return group.map(({ hex }) => [hex, representative.hex] as const);
    }),
  );
  return drawing.map((row) => row.map((color) => color && (replacements.get(color) ?? null)));
}

/** The most frequent color, then each time the one that the others represent worst. */
function pickCenters(colors: readonly WeightedColor[], count: number): Triplet[] {
  const centers = [colors[0]!.position];
  const distances = colors.map(({ position }) => perceptualDistance(position, centers[0]!));
  while (centers.length < Math.min(count, colors.length)) {
    let worst = 0;
    let highestError = 0;
    distances.forEach((distance, index) => {
      const error = distance < MIN_GROUP_DISTANCE ? 0 : distance ** 2 * colors[index]!.count;
      if (error > highestError) [worst, highestError] = [index, error];
    });
    if (highestError === 0) break;
    const center = colors[worst]!.position;
    centers.push(center);
    colors.forEach(({ position }, index) => {
      distances[index] = Math.min(distances[index]!, perceptualDistance(position, center));
    });
  }
  return centers;
}

/** Without the empty groups. */
function groupByCenter(colors: readonly WeightedColor[], centers: readonly Triplet[]) {
  const groups: WeightedColor[][] = centers.map(() => []);
  for (const color of colors) {
    let closest = 0;
    let shortest = Infinity;
    centers.forEach((center, index) => {
      const distance = perceptualDistance(color.position, center);
      if (distance < shortest) [closest, shortest] = [index, distance];
    });
    groups[closest]!.push(color);
  }
  return groups.filter((group) => group.length > 0);
}

function averagePosition(group: readonly WeightedColor[]): Triplet {
  let [total, lightness, a, b] = [0, 0, 0, 0];
  for (const { count, position } of group) {
    total += count;
    lightness += position[0] * count;
    a += position[1] * count;
    b += position[2] * count;
  }
  return [lightness / total, a / total, b / total];
}

/** Its plain color, or else the shade closest to the average. */
function representativeOf(group: readonly WeightedColor[]): WeightedColor {
  const total = group.reduce((sum, { count }) => sum + count, 0);
  const mostFrequent = group.reduce((best, color) => (color.count > best.count ? color : best));
  if (mostFrequent.count >= total * PLAIN_SHARE) return mostFrequent;
  const position = averagePosition(group);
  return group.reduce((best, color) =>
    perceptualDistance(color.position, position) < perceptualDistance(best.position, position)
      ? color
      : best,
  );
}

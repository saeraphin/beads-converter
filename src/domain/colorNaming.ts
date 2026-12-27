import { perceptualDistance, toPerceptual } from "./color";
import type { Triplet } from "./oklabMatrices";

export type ColorFamily =
  | "white"
  | "black"
  | "gray"
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "blue"
  | "purple"
  | "pink"
  | "brown"
  | "beige"
  | "turquoise";

export type ColorShade = "light" | "plain" | "dark";

export interface ColorName {
  family: ColorFamily;
  shade: ColorShade;
}

/** Colors that people call by the same name. */
export interface SurveyedColors {
  /** Typical color of each shade. White and black only have one. */
  shades: Partial<Record<ColorShade, string>> & { plain: string };
  /** Hex codes without "#", separated by spaces. */
  colors: string;
}

/**
 * The survey has few neutral colors, so a silver gray would become "light blue".
 * Below this distance from gray, colors have no visible hue. Limits set by eye.
 */
const NEUTRAL_CHROMA = 0.02;
const WHITE_MIN_LIGHTNESS = 0.96;
const BLACK_MAX_LIGHTNESS = 0.15;

function neutralFamily([lightness, a, b]: Triplet): ColorFamily | null {
  if (Math.hypot(a, b) > NEUTRAL_CHROMA) return null;
  if (lightness >= WHITE_MIN_LIGHTNESS) return "white";
  return lightness <= BLACK_MAX_LIGHTNESS ? "black" : "gray";
}

interface Sample<Name> {
  name: Name;
  position: Triplet;
}

function closestName<Name>(samples: readonly Sample<Name>[], target: Triplet): Name {
  let [closest] = samples;
  if (!closest) throw new Error("No color to compare with");
  let distance = Infinity;
  for (const sample of samples) {
    const current = perceptualDistance(sample.position, target);
    if (current < distance) [closest, distance] = [sample, current];
  }
  return closest.name;
}

/** Names colors as the people of a survey would. */
export function createColorNamer(
  survey: Readonly<Record<ColorFamily, SurveyedColors>>,
): (hex: string) => ColorName {
  const families = Object.entries(survey) as [ColorFamily, SurveyedColors][];
  const samples = families.flatMap(([family, { colors }]) =>
    colors
      .trim()
      .split(/\s+/)
      .map((code) => ({ name: family, position: toPerceptual(`#${code}`) })),
  );
  const shades = new Map(
    families.map(([family, surveyed]) => [
      family,
      (Object.entries(surveyed.shades) as [ColorShade, string][]).map(([name, hex]) => ({
        name,
        position: toPerceptual(hex),
      })),
    ]),
  );

  return (hex) => {
    const target = toPerceptual(hex);
    const family = neutralFamily(target) ?? closestName(samples, target);
    return { family, shade: closestName(shades.get(family)!, target) };
  };
}

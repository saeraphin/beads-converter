import type { BeadColor, BeadFinish, BeadShape } from "../domain/types";

/** Where a color value comes from. "checked": compared with a real bead. */
export const COLOR_SOURCES = ["checked", "adjusted", "legend", "photo"] as const;
export type ColorSource = (typeof COLOR_SOURCES)[number];

type BeadRow = [
  reference: string,
  nameKey: string,
  hex: string,
  finish: BeadFinish,
  source: ColorSource,
];

/*
 * The beads sold in refills, read on 2026-12-27 on the maker's product pages:
 * https://www.aquabeadsart.com/fr-fr/products/
 *
 * After a change, run `npm run docs` to update BEADS.md.
 *
 * - References are the maker's: shape, then number. The same number can be another
 *   color in another shape. Sets sold with a theme may contain other references.
 * - The maker publishes no color values. Those of most opaque beads were measured on the
 *   flat colors of the printed legend, the others on photos.
 * - White, black, red 1-1, yellow 1-3 and blue 1-6 are set by hand instead, purer than
 *   measured: drawings use pure colors, and the measured blue was the same as neon 1-46.
 * - Names are ours, in src/i18n/locales, under `beads`.
 *
 * At equal distance, the first bead of the list wins.
 */
const beads: readonly BeadRow[] = [
  ["1-1", "red", "#E8000B", "opaque", "adjusted"],
  ["1-2", "orange", "#F3AA05", "opaque", "legend"],
  ["1-3", "yellow", "#FFDD00", "opaque", "adjusted"],
  ["1-4", "pink", "#E789B0", "opaque", "legend"],
  ["1-5", "purple", "#6F5FA7", "opaque", "legend"],
  ["1-6", "blue", "#0066CC", "opaque", "adjusted"],
  ["1-7", "light_blue", "#36BEF0", "opaque", "legend"],
  ["1-8", "light_green", "#ACCB0D", "opaque", "legend"],
  ["1-9", "green", "#04A042", "opaque", "legend"],
  ["1-10", "brown", "#AC4728", "opaque", "legend"],
  ["1-11", "light_brown", "#AD7B2D", "opaque", "legend"],
  ["1-12", "light_orange", "#EFAD7E", "opaque", "legend"],
  ["1-13", "cream", "#F5E88F", "opaque", "legend"],
  ["1-14", "white", "#FFFFFF", "opaque", "adjusted"],
  ["1-15", "grey", "#9E9C9F", "opaque", "legend"],
  ["1-16", "black", "#000000", "opaque", "adjusted"],
  ["1-17", "light_pink", "#EEBCCE", "opaque", "legend"],
  ["1-18", "lavender", "#B8BCDF", "opaque", "legend"],
  ["1-19", "sky_blue", "#AFDBD9", "opaque", "legend"],
  ["1-20", "lime", "#DEDD22", "opaque", "legend"],
  ["1-21", "red", "#AE2C31", "shiny", "photo"],
  ["1-22", "yellow", "#DEAE26", "shiny", "photo"],
  ["1-23", "purple", "#4A3A7E", "shiny", "photo"],
  ["1-24", "blue", "#1F4484", "shiny", "photo"],
  ["1-25", "light_blue", "#2BA1C3", "shiny", "photo"],
  ["1-26", "green", "#2E975E", "shiny", "photo"],
  ["1-28", "white", "#E9EDEB", "shiny", "photo"],
  ["1-29", "black", "#3D414C", "shiny", "photo"],
  ["1-30", "gold", "#E2A619", "shiny", "photo"],
  ["1-34", "ochre", "#C9934F", "watercolor", "photo"],
  ["1-35", "peach", "#F69F83", "watercolor", "photo"],
  ["1-36", "blue_pink", "#A6BDE1", "watercolor", "photo"],
  ["1-37", "blue", "#69B2C2", "watercolor", "photo"],
  ["1-38", "pale_green", "#B9D0B1", "watercolor", "photo"],
  ["1-39", "green", "#45987B", "watercolor", "photo"],
  ["1-41", "red", "#E83950", "neon", "photo"],
  ["1-42", "orange", "#ED6721", "neon", "photo"],
  ["1-43", "yellow", "#E3D505", "neon", "photo"],
  ["1-44", "pink", "#E72E61", "neon", "photo"],
  ["1-45", "purple", "#432F83", "neon", "photo"],
  ["1-46", "blue", "#0275BA", "neon", "photo"],
  ["1-47", "green", "#1B953B", "neon", "photo"],
  ["1-48", "clear", "#D7E1E2", "transparent", "photo"],
  ["1-49", "dark_brown", "#50322E", "opaque", "photo"],
  ["2-1", "red", "#E82A16", "transparent", "photo"],
  ["2-2", "orange", "#F39909", "transparent", "photo"],
  ["2-3", "yellow", "#E6D808", "transparent", "photo"],
  ["2-4", "pink", "#EB6A87", "transparent", "photo"],
  ["2-5", "purple", "#5B63A4", "transparent", "photo"],
  ["2-6", "blue", "#0998C3", "transparent", "photo"],
  ["2-7", "green", "#0AA794", "transparent", "photo"],
  ["2-8", "brown", "#440E05", "transparent", "photo"],
  ["3-21", "red", "#C04345", "shiny", "photo"],
  ["3-23", "purple", "#504576", "shiny", "photo"],
  ["3-24", "blue", "#3E5988", "shiny", "photo"],
  ["3-25", "light_blue", "#33A1B3", "shiny", "photo"],
  ["3-26", "green", "#1F8252", "shiny", "photo"],
  ["3-29", "black", "#404348", "shiny", "photo"],
  ["3-30", "gold", "#C99A41", "shiny", "photo"],
  ["3-31", "silver", "#868E95", "shiny", "photo"],
  ["3-32", "copper", "#A6583A", "shiny", "photo"],
  ["3-33", "burgundy", "#A85361", "watercolor", "photo"],
  ["3-41", "red", "#EA503E", "neon", "photo"],
  ["3-45", "purple", "#5963AB", "neon", "photo"],
  ["3-48", "clear", "#D3E3E5", "transparent", "photo"],
  ["4-1", "red", "#E70012", "opaque", "legend"],
  ["4-2", "orange", "#E8960E", "opaque", "legend"],
  ["4-3", "yellow", "#FEE003", "opaque", "legend"],
  ["4-7", "light_blue", "#37BEF0", "opaque", "legend"],
  ["4-11", "light_brown", "#B8843E", "opaque", "legend"],
  ["4-13", "cream", "#FFFCC7", "opaque", "legend"],
  ["4-14", "white", "#FFFFFF", "opaque", "adjusted"],
  ["4-17", "light_pink", "#EE87B4", "opaque", "legend"],
  ["4-18", "lavender", "#AFC0DC", "opaque", "legend"],
  ["4-19", "sky_blue", "#B4D5CD", "opaque", "legend"],
  ["4-20", "lime", "#DADB27", "opaque", "legend"],
  ["4-21", "red", "#D6342C", "transparent", "photo"],
  ["4-22", "orange", "#F08838", "transparent", "photo"],
  ["4-23", "yellow", "#ECCF1F", "transparent", "photo"],
  ["4-24", "pink", "#E86F74", "transparent", "photo"],
  ["4-25", "purple", "#544789", "transparent", "photo"],
  ["4-26", "blue", "#196EA3", "transparent", "photo"],
  ["4-27", "green", "#37A34D", "transparent", "photo"],
  ["4-28", "brown", "#6C4937", "transparent", "photo"],
  ["4-29", "red", "#CB4747", "shiny", "photo"],
  ["4-30", "yellow", "#E2B237", "shiny", "photo"],
  ["4-31", "purple", "#7869A4", "shiny", "photo"],
  ["4-33", "light_blue", "#54A7C3", "shiny", "photo"],
  ["4-34", "green", "#448053", "shiny", "photo"],
  ["4-35", "brown", "#7B5649", "shiny", "photo"],
  ["4-36", "white", "#D0D1CD", "shiny", "photo"],
  ["4-38", "gold", "#DDA044", "shiny", "photo"],
  ["4-44", "blue_purple", "#909EBA", "watercolor", "photo"],
  ["4-45", "blue", "#72BFD5", "watercolor", "photo"],
  ["4-48", "orange_brown", "#CF885D", "watercolor", "photo"],
  ["4-50", "orange", "#F4A015", "neon", "photo"],
  ["4-51", "yellow", "#C1CF28", "neon", "photo"],
];

/** First digit of the references. */
const SHAPES: Record<string, BeadShape> = { 1: "round", 2: "jewel", 3: "polygon", 4: "star" };

export const defaultPalette: readonly BeadColor[] = beads.map(([id, nameKey, hex, finish]) => ({
  id,
  nameKey,
  hex,
  shape: SHAPES[id.charAt(0)]!,
  finish,
}));

/** By reference. */
export const colorSources: ReadonlyMap<string, ColorSource> = new Map(
  beads.map(([id, , , , source]) => [id, source]),
);

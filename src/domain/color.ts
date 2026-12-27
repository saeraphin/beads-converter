import {
  LINEAR_RGB_TO_LMS,
  LMS_TO_OKLAB,
  OKLAB_TOE,
  type Matrix,
  type Triplet,
} from "./oklabMatrices";

/*
 * WCAG 2 contrast. Constants come from the specification:
 * https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
 */
const LUMINANCE_WEIGHTS = { red: 0.2126, green: 0.7152, blue: 0.0722 };
const CONTRAST_FLARE = 0.05;
const BLACK_LUMINANCE = 0;
const WHITE_LUMINANCE = 1;

/** sRGB transfer function: linear near black, then a power curve. */
const SRGB = { linearLimit: 0.04045, linearSlope: 12.92, offset: 0.055, gamma: 2.4 };
export const MAX_CHANNEL = 255;

const HEX_RADIX = 16;
const HEX_COLOR = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

/** Decodes one sRGB channel (0 to 255) into linear light (0 to 1). */
export function srgbToLinear(channel: number): number {
  const value = channel / MAX_CHANNEL;
  return value <= SRGB.linearLimit
    ? value / SRGB.linearSlope
    : ((value + SRGB.offset) / (1 + SRGB.offset)) ** SRGB.gamma;
}

/** Encodes linear light (0 to 1) into one sRGB channel (0 to 255, rounded). */
export function linearToSrgb(light: number): number {
  const value =
    light <= SRGB.linearLimit / SRGB.linearSlope
      ? light * SRGB.linearSlope
      : (1 + SRGB.offset) * light ** (1 / SRGB.gamma) - SRGB.offset;
  return Math.round(value * MAX_CHANNEL);
}

export interface Rgb {
  red: number;
  green: number;
  blue: number;
}

export function isHexColor(value: string): boolean {
  return HEX_COLOR.test(value);
}

/** Splits a #RRGGBB color into channels from 0 to 255. */
export function parseHex(hex: string): Rgb {
  const match = HEX_COLOR.exec(hex);
  if (!match) throw new Error(`Invalid color: ${hex}`);
  const [red, green, blue] = match.slice(1).map((part) => parseInt(part, HEX_RADIX)) as [
    number,
    number,
    number,
  ];
  return { red, green, blue };
}

/** Lowercase #rrggbb. */
export function toHex({ red, green, blue }: Rgb): string {
  return `#${[red, green, blue].map((channel) => channel.toString(HEX_RADIX).padStart(2, "0")).join("")}`;
}

/** Relative luminance of a #RRGGBB color, from 0 (black) to 1 (white). */
export function relativeLuminance(hex: string): number {
  const { red, green, blue } = parseHex(hex);
  return toLuma({ red: srgbToLinear(red), green: srgbToLinear(green), blue: srgbToLinear(blue) });
}

/** Gray that looks as light as a color, in the scale of its channels. */
export function toLuma({ red, green, blue }: Rgb): number {
  return (
    LUMINANCE_WEIGHTS.red * red + LUMINANCE_WEIGHTS.green * green + LUMINANCE_WEIGHTS.blue * blue
  );
}

function contrastRatio(luminanceA: number, luminanceB: number): number {
  const lighter = Math.max(luminanceA, luminanceB);
  const darker = Math.min(luminanceA, luminanceB);
  return (lighter + CONTRAST_FLARE) / (darker + CONTRAST_FLARE);
}

/** Text tone that contrasts most with a #RRGGBB background. */
export function readableTextTone(background: string): "black" | "white" {
  const luminance = relativeLuminance(background);
  return contrastRatio(luminance, BLACK_LUMINANCE) >= contrastRatio(luminance, WHITE_LUMINANCE)
    ? "black"
    : "white";
}

export function oppositeTone(tone: "black" | "white"): "black" | "white" {
  return tone === "black" ? "white" : "black";
}

function multiply(matrix: Matrix, [a, b, c]: Triplet): Triplet {
  const row = ([x, y, z]: Triplet) => x * a + y * b + z * c;
  return [row(matrix[0]), row(matrix[1]), row(matrix[2])];
}

/** Coordinates whose distances match perceived differences: OKLab with corrected lightness. */
export function toPerceptual(hex: string): Triplet {
  const { red, green, blue } = parseHex(hex);
  const [long, medium, short] = multiply(LINEAR_RGB_TO_LMS, [
    srgbToLinear(red),
    srgbToLinear(green),
    srgbToLinear(blue),
  ]);
  const [lightness, a, b] = multiply(LMS_TO_OKLAB, [
    Math.cbrt(long),
    Math.cbrt(medium),
    Math.cbrt(short),
  ]);
  return [correctLightness(lightness), a, b];
}

/** OKLab alone puts dark colors that look the same far apart. */
function correctLightness(lightness: number): number {
  const { k1, k2 } = OKLAB_TOE;
  const k3 = (1 + k1) / (1 + k2);
  const shifted = k3 * lightness - k1;
  return (shifted + Math.sqrt(shifted ** 2 + 2 * 2 * k2 * k3 * lightness)) / 2;
}

export function perceptualDistance(a: Triplet, b: Triplet): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Perceived difference between two colors: 0 = identical, 1 = black to white. */
export function colorDistance(hexA: string, hexB: string): number {
  return perceptualDistance(toPerceptual(hexA), toPerceptual(hexB));
}

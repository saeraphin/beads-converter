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
const MAX_CHANNEL = 255;

const HEX_COLOR = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

/** Decodes one sRGB channel (0 to 255) into linear light (0 to 1). */
export function srgbToLinear(channel: number): number {
  const value = channel / MAX_CHANNEL;
  return value <= SRGB.linearLimit
    ? value / SRGB.linearSlope
    : ((value + SRGB.offset) / (1 + SRGB.offset)) ** SRGB.gamma;
}

/** Splits a #RRGGBB color into channels from 0 to 255. */
export function parseHex(hex: string): { red: number; green: number; blue: number } {
  const match = HEX_COLOR.exec(hex);
  if (!match) throw new Error(`Invalid color: ${hex}`);
  const [red, green, blue] = match.slice(1).map((part) => parseInt(part, 16)) as [
    number,
    number,
    number,
  ];
  return { red, green, blue };
}

/** Relative luminance of a #RRGGBB color, from 0 (black) to 1 (white). */
export function relativeLuminance(hex: string): number {
  const { red, green, blue } = parseHex(hex);
  return (
    LUMINANCE_WEIGHTS.red * srgbToLinear(red) +
    LUMINANCE_WEIGHTS.green * srgbToLinear(green) +
    LUMINANCE_WEIGHTS.blue * srgbToLinear(blue)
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

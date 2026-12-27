import { linearToSrgb, srgbToLinear } from "./color";
import { BYTES_PER_PIXEL, type PixelImage } from "./pixelImage";

/** An image, then the same one at half its size, a quarter, and so on. */
export type ImageLevels = readonly PixelImage[];

/** No smaller level is needed: whole images are never shown on so few beads. */
const MIN_LEVEL_SIDE = 64;
const OPAQUE = 255;

const CHANNEL_VALUES = OPAQUE + 1;
/** `srgbToLinear` of each channel value. */
export const LINEAR_VALUES = Float32Array.from({ length: CHANNEL_VALUES }, (_value, channel) =>
  srgbToLinear(channel),
);

export function createLevels(image: PixelImage): ImageLevels {
  const levels = [image];
  let last = image;
  while (Math.min(last.width, last.height) >= MIN_LEVEL_SIDE * 2) {
    last = halve(last);
    levels.push(last);
  }
  return levels;
}

/** Averages blocks of 2 × 2 pixels, in linear light. Outside the image is transparent. */
function halve({ width, height, data }: PixelImage): PixelImage {
  const halfWidth = Math.ceil(width / 2);
  const halfHeight = Math.ceil(height / 2);
  const half = new Uint8ClampedArray(halfWidth * halfHeight * BYTES_PER_PIXEL);
  for (let y = 0; y < halfHeight; y++) {
    for (let x = 0; x < halfWidth; x++) {
      const block = { left: x * 2, top: y * 2, right: x * 2 + 2, bottom: y * 2 + 2 };
      const { red, green, blue, coverage } = averageArea({ width, height, data }, block);
      const start = (y * halfWidth + x) * BYTES_PER_PIXEL;
      half[start] = red;
      half[start + 1] = green;
      half[start + 2] = blue;
      half[start + BYTES_PER_PIXEL - 1] = Math.round(coverage * OPAQUE);
    }
  }
  return { width: halfWidth, height: halfHeight, data: half };
}

/** In pixels. Edges can fall inside a pixel, which then counts in part. */
export interface PixelArea {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface AreaColor {
  red: number;
  green: number;
  blue: number;
  /** Opaque share of the area, from 0 to 1. */
  coverage: number;
}

/** Average color of an area, in linear light: averaging sRGB values gives colors too dark. */
export function averageArea(
  { width, height, data }: PixelImage,
  { left, top, right, bottom }: PixelArea,
): AreaColor {
  let [red, green, blue, opacity] = [0, 0, 0, 0];
  const lastX = Math.min(width, Math.ceil(right));
  const lastY = Math.min(height, Math.ceil(bottom));
  for (let y = Math.max(0, Math.floor(top)); y < lastY; y++) {
    const partY = Math.min(bottom, y + 1) - Math.max(top, y);
    for (let x = Math.max(0, Math.floor(left)); x < lastX; x++) {
      const start = (y * width + x) * BYTES_PER_PIXEL;
      const partX = Math.min(right, x + 1) - Math.max(left, x);
      const weight = (partX * partY * data[start + BYTES_PER_PIXEL - 1]!) / OPAQUE;
      red += LINEAR_VALUES[data[start]!]! * weight;
      green += LINEAR_VALUES[data[start + 1]!]! * weight;
      blue += LINEAR_VALUES[data[start + 2]!]! * weight;
      opacity += weight;
    }
  }
  const channel = (sum: number) => (opacity > 0 ? linearToSrgb(sum / opacity) : 0);
  return {
    red: channel(red),
    green: channel(green),
    blue: channel(blue),
    coverage: opacity / ((right - left) * (bottom - top)),
  };
}

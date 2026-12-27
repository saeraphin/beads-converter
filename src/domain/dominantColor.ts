import { linearToSrgb } from "./color";
import { LINEAR_VALUES, type AreaColor, type PixelArea } from "./imageLevels";
import { BYTES_PER_PIXEL, type PixelImage } from "./pixelImage";

/** Pixels read along each side of an area. */
const SAMPLES_PER_SIDE = 8;
const MAX_SAMPLES = SAMPLES_PER_SIDE ** 2;
/**
 * Distance between sRGB colors (channels from 0 to 255) under which two pixels belong to the same
 * plain area. Perceptual distances give nearly the same result here, and take several times longer.
 */
const GROUP_DISTANCE = 24;
const MAX_SQUARED_DISTANCE = GROUP_DISTANCE ** 2;

/*
 * Values of the samples of one area. This runs for each bead while the image follows the
 * finger: these arrays are reused, because creating an object per sample is several times slower.
 */
const reds = new Uint8Array(MAX_SAMPLES);
const greens = new Uint8Array(MAX_SAMPLES);
const blues = new Uint8Array(MAX_SAMPLES);
const densities = new Float64Array(MAX_SAMPLES);

/**
 * Main color of an area: where two colors meet, the one that covers most of it, and never a
 * mix of both as with an average. Shades of this color are averaged, in linear light.
 */
export function dominantColor(image: PixelImage, area: PixelArea): AreaColor {
  const count = readSamples(image, area);
  const coverage = count / MAX_SAMPLES;
  if (count === 0) return { red: 0, green: 0, blue: 0, coverage };

  const center = findDensest(count);
  let [red, green, blue, size] = [0, 0, 0, 0];
  for (let index = 0; index < count; index++) {
    if (closeness(index, center) === 0) continue;
    red += LINEAR_VALUES[reds[index]!]!;
    green += LINEAR_VALUES[greens[index]!]!;
    blue += LINEAR_VALUES[blues[index]!]!;
    size++;
  }
  return {
    red: linearToSrgb(red / size),
    green: linearToSrgb(green / size),
    blue: linearToSrgb(blue / size),
    coverage,
  };
}

/** Reads the opaque pixels among points evenly spread over the area, and returns their number. */
function readSamples({ width, height, data }: PixelImage, area: PixelArea): number {
  const stepX = (area.right - area.left) / SAMPLES_PER_SIDE;
  const stepY = (area.bottom - area.top) / SAMPLES_PER_SIDE;
  let count = 0;
  for (let row = 0; row < SAMPLES_PER_SIDE; row++) {
    const y = Math.floor(area.top + (row + 1 / 2) * stepY);
    if (y < 0 || y >= height) continue;
    for (let column = 0; column < SAMPLES_PER_SIDE; column++) {
      const x = Math.floor(area.left + (column + 1 / 2) * stepX);
      if (x < 0 || x >= width) continue;
      const offset = (y * width + x) * BYTES_PER_PIXEL;
      if (data[offset + BYTES_PER_PIXEL - 1]! < LINEAR_VALUES.length / 2) continue;
      reds[count] = data[offset]!;
      greens[count] = data[offset + 1]!;
      blues[count] = data[offset + 2]!;
      count++;
    }
  }
  return count;
}

/** The sample with the most samples close to it. */
function findDensest(count: number): number {
  densities.fill(0);
  for (let index = 0; index < count; index++) {
    for (let other = index + 1; other < count; other++) {
      const value = closeness(index, other);
      densities[index]! += value;
      densities[other]! += value;
    }
  }
  let densest = 0;
  for (let index = 1; index < count; index++) {
    if (densities[index]! > densities[densest]!) densest = index;
  }
  return densest;
}

/** 1 = same color, 0 = another group. */
function closeness(index: number, other: number): number {
  const red = reds[index]! - reds[other]!;
  const green = greens[index]! - greens[other]!;
  const blue = blues[index]! - blues[other]!;
  const squared = red * red + green * green + blue * blue;
  return squared < MAX_SQUARED_DISTANCE ? 1 - squared / MAX_SQUARED_DISTANCE : 0;
}

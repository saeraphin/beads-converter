/** Decoded image, independent from the browser's own types. */
export interface PixelImage {
  width: number;
  height: number;
  /** RGBA, 4 bytes per pixel, row by row. */
  data: Uint8ClampedArray;
}

export const BYTES_PER_PIXEL = 4;
/** Below this alpha, a pixel counts as transparent. */
const OPAQUE_ALPHA = 128;

export interface Pixel {
  red: number;
  green: number;
  blue: number;
  opaque: boolean;
}

export function pixelAt(image: PixelImage, x: number, y: number): Pixel {
  const start = (y * image.width + x) * BYTES_PER_PIXEL;
  const channel = (index: number) => image.data[start + index] ?? 0;
  return {
    red: channel(0),
    green: channel(1),
    blue: channel(2),
    opaque: channel(BYTES_PER_PIXEL - 1) >= OPAQUE_ALPHA,
  };
}

import type { PixelImage } from "../domain/pixelImage";

/** Copy of an image that can be drawn at any size. */
export function toCanvas({ width, height, data }: PixelImage): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(data), width), 0, 0);
  return canvas;
}

import type { PixelImage } from "../domain/pixelImage";

/** Copy of an image at the size where it is shown: a large one is slow to draw. */
export function toScaledCanvas(
  image: PixelImage,
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) {
    // Enlarged pixels stay sharp
    context.imageSmoothingEnabled = width < image.width;
    context.drawImage(toCanvas(image), 0, 0, width, height);
  }
  return canvas;
}

/** Copy of an image that can be drawn at any size. */
export function toCanvas({ width, height, data }: PixelImage): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(data), width), 0, 0);
  return canvas;
}

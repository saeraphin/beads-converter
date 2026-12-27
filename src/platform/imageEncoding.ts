import { imageFormats } from "../data/imageFormats";
import type { PixelImage } from "../domain/pixelImage";
import { decodeImage } from "./imageDecoding";

const LOSSLESS_QUALITY = 1;
/** Too high to see a difference, on photos that are only read by averages. */
const PHOTO_QUALITY = 0.9;

/** PNG file. Synchronous, so that a page being closed can still save. */
export function encodePng(image: PixelImage): Uint8Array<ArrayBuffer> {
  const [, base64 = ""] = drawOnCanvas(image).toDataURL("image/png").split(",");
  return Uint8Array.from(atob(base64), (character) => character.codePointAt(0)!);
}

/**
 * Smaller file with exactly the same pixels, or the file itself.
 * Lossy files are kept as they are: they only grow without loss, and any other
 * loss would change the colors. Browsers that cannot write WebP keep the file too.
 */
export async function compressLossless(file: Blob, image: PixelImage): Promise<Blob> {
  if (imageFormats[file.type]?.lossy !== false) return file;
  const webp = await new Promise<Blob | null>((resolve) =>
    drawOnCanvas(image).toBlob(resolve, "image/webp", LOSSLESS_QUALITY),
  );
  if (webp?.type !== "image/webp" || webp.size >= file.size) return file;
  const decoded = await decodeImage(webp);
  return decoded.image && hasSamePixels(decoded.image, image) ? webp : file;
}

/**
 * File of a photo that was reduced, or null when the browser refuses.
 * JPEG has no transparency, so other formats become PNG.
 */
export async function encodePhoto(file: Blob, image: PixelImage): Promise<File | null> {
  const type = file.type === "image/jpeg" ? file.type : "image/png";
  const blob = await new Promise<Blob | null>((resolve) =>
    drawOnCanvas(image).toBlob(resolve, type, PHOTO_QUALITY),
  );
  return blob && new File([blob], file instanceof File ? file.name : "", { type: blob.type });
}

function drawOnCanvas({ width, height, data }: PixelImage): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot draw images");
  context.putImageData(new ImageData(new Uint8ClampedArray(data), width), 0, 0);
  return canvas;
}

function hasSamePixels(a: PixelImage, b: PixelImage): boolean {
  return (
    a.width === b.width &&
    a.height === b.height &&
    a.data.every((value, index) => value === b.data[index])
  );
}

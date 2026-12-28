import { imageFormats, MAX_IMAGE_PIXELS, MAX_PHOTO_SIDE } from "../data/imageFormats";
import type { ImageKind } from "../domain/creation";
import type { PixelImage } from "../domain/pixelImage";
import { isLosslessWebp } from "../domain/webp";

export type ImageError = "unsupported" | "unreadable" | "tooLarge";

export type DecodedImage =
  | { image: PixelImage; lossy: boolean; resized?: boolean; error?: undefined }
  | { image?: undefined; error: ImageError };

/**
 * Reads the pixels of an image file (first frame of a GIF). Pixel art is never resized and keeps
 * the exact values of the file. Photos get at most `MAX_PHOTO_SIDE`, in the usual color space.
 */
export async function decodeImage(file: Blob, kind: ImageKind = "pixelArt"): Promise<DecodedImage> {
  if (!imageFormats[file.type]) return { error: "unsupported" };

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, {
      colorSpaceConversion: kind === "photo" ? "default" : "none",
      premultiplyAlpha: "none",
    });
  } catch {
    return { error: "unreadable" };
  }

  try {
    const scale =
      kind === "photo" ? Math.min(1, MAX_PHOTO_SIDE / Math.max(bitmap.width, bitmap.height)) : 1;
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    if (width * height > MAX_IMAGE_PIXELS) return { error: "tooLarge" };
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return { error: "unreadable" };
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    const { data } = context.getImageData(0, 0, width, height);
    return { image: { width, height, data }, lossy: await isLossy(file), resized: scale < 1 };
  } finally {
    bitmap.close();
  }
}

/** The app itself saves images as WebP without loss, see `compressLossless`. */
async function isLossy(file: Blob): Promise<boolean> {
  if (file.type !== "image/webp") return imageFormats[file.type]?.lossy ?? false;
  return !isLosslessWebp(new Uint8Array(await file.arrayBuffer()));
}

/** True when the browser can open the image, without reading its pixels. */
export async function canDecode(file: Blob): Promise<boolean> {
  if (!imageFormats[file.type]) return false;
  try {
    (await createImageBitmap(file)).close();
    return true;
  } catch {
    return false;
  }
}

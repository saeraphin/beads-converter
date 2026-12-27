import { imageFormats, MAX_IMAGE_MEGAPIXELS } from "../data/imageFormats";
import type { PixelImage } from "../domain/pixelImage";

const PIXELS_PER_MEGAPIXEL = 1_000_000;

export type ImageError = "unsupported" | "unreadable" | "tooLarge";

export type DecodedImage =
  | { image: PixelImage; lossy: boolean; error?: undefined }
  | { image?: undefined; error: ImageError };

/** Reads the pixels of an image file (first frame of a GIF). Never resizes. */
export async function decodeImage(file: Blob): Promise<DecodedImage> {
  const format = imageFormats[file.type];
  if (!format) return { error: "unsupported" };

  let bitmap: ImageBitmap;
  try {
    // Keep the values stored in the file, so that colors stay exact
    bitmap = await createImageBitmap(file, {
      colorSpaceConversion: "none",
      premultiplyAlpha: "none",
    });
  } catch {
    return { error: "unreadable" };
  }

  try {
    const { width, height } = bitmap;
    if (width * height > MAX_IMAGE_MEGAPIXELS * PIXELS_PER_MEGAPIXEL) return { error: "tooLarge" };
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return { error: "unreadable" };
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, width, height);
    return { image: { width, height, data }, lossy: format.lossy };
  } finally {
    bitmap.close();
  }
}

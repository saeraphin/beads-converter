/** Accepted files. Lossy formats blur colors, so near-identical ones get merged. */
export const imageFormats: Readonly<Record<string, { lossy: boolean }>> = {
  "image/png": { lossy: false },
  "image/gif": { lossy: false },
  "image/jpeg": { lossy: true },
  // Except files made without loss, see `isLosslessWebp`
  "image/webp": { lossy: true },
};

/** Longer photos are reduced: that is over 20 pixels per bead on the largest patterns. */
export const MAX_PHOTO_SIDE = 2048;

/** Largest image to open or save. iOS cannot draw bigger ones. */
export const MAX_IMAGE_MEGAPIXELS = 16;
const PIXELS_PER_MEGAPIXEL = 1_000_000;
export const MAX_IMAGE_PIXELS = MAX_IMAGE_MEGAPIXELS * PIXELS_PER_MEGAPIXEL;

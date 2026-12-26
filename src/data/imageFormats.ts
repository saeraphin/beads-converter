/** Accepted files. Lossy formats blur colors, so near-identical ones get merged. */
export const imageFormats: Readonly<Record<string, { lossy: boolean }>> = {
  "image/png": { lossy: false },
  "image/gif": { lossy: false },
  "image/jpeg": { lossy: true },
  "image/webp": { lossy: true },
};

/** Largest accepted image. iOS cannot draw bigger ones. */
export const MAX_IMAGE_MEGAPIXELS = 16;

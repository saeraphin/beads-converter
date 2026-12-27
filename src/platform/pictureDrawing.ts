import { beadPath } from "../domain/beadShapes";
import { readableTextTone } from "../domain/color";
import type { Picture } from "../domain/picture";

/** PNG file of a pattern, on a white background. */
export async function drawPicture(picture: Picture): Promise<Blob> {
  const { width, height, beadRadius, symbolSize, facetOpacity, beads } = picture;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot draw images");

  context.fillStyle = "white";
  context.fillRect(0, 0, width, height);
  context.font = `bold ${symbolSize}px monospace`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (const { x, y, hex, shape, symbol } of beads) {
    const { outline, facets } = beadPath(shape, beadRadius);
    const path = new Path2D(outline);
    const tone = readableTextTone(hex);
    context.save();
    context.translate(x, y);
    context.fillStyle = hex;
    // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type -- a canvas, not an array
    context.fill(path);
    // Keeps white beads visible on the white background
    context.strokeStyle = "gray";
    context.stroke(path);
    if (facets) {
      context.globalAlpha = facetOpacity;
      context.strokeStyle = tone;
      context.stroke(new Path2D(facets));
      context.globalAlpha = 1;
    }
    if (symbol) {
      context.fillStyle = tone;
      context.fillText(symbol, 0, 0);
    }
    context.restore();
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("This browser cannot save images");
  return blob;
}

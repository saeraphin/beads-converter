import { readableTextTone } from "../domain/color";
import type { Picture } from "../domain/picture";

const FULL_TURN = 2 * Math.PI;

/** PNG file of a pattern, on a white background. */
export async function drawPicture(picture: Picture): Promise<Blob> {
  const { width, height, beadRadius, symbolSize, beads } = picture;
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
  // Keeps white beads visible on the white background
  context.strokeStyle = "gray";
  for (const { x, y, color, symbol } of beads) {
    context.beginPath();
    context.arc(x, y, beadRadius, 0, FULL_TURN);
    context.fillStyle = color;
    context.fill();
    context.stroke();
    if (!symbol) continue;
    context.fillStyle = readableTextTone(color);
    context.fillText(symbol, x, y);
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("This browser cannot save images");
  return blob;
}

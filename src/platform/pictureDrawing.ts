import { FACET_OPACITY, SYMBOL_OUTLINE_OPACITY, SYMBOL_OUTLINE_RATIO } from "../data/beadDrawing";
import { FINISH_GRADIENTS, finishDrawing, type Gradient } from "../domain/beadFinishes";
import { beadPath } from "../domain/beadShapes";
import { oppositeTone, readableTextTone } from "../domain/color";
import type { Picture, PictureBead } from "../domain/picture";

type Context = CanvasRenderingContext2D;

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
  context.lineJoin = "round";
  for (const bead of beads) {
    context.save();
    context.translate(bead.x, bead.y);
    drawBead(context, bead, beadRadius);
    if (bead.symbol) drawSymbol(context, bead, bead.symbol, symbolSize);
    context.restore();
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("This browser cannot save images");
  return blob;
}

/** Same drawing as `BeadMark`, centered on the origin. */
function drawBead(context: Context, { hex, shape, finish }: PictureBead, radius: number) {
  const { scale, glow, gradient, marks } = finishDrawing(finish);
  const { outline, facets } = beadPath(shape, radius * scale);
  const path = new Path2D(outline);

  context.strokeStyle = hex;
  for (const { width, opacity } of glow) {
    context.lineWidth = width * radius;
    context.globalAlpha = opacity;
    context.stroke(path);
  }
  context.lineWidth = 1;
  context.globalAlpha = 1;

  context.fillStyle = hex;
  fillPath(context, path);
  // Keeps white beads visible on the white background
  context.strokeStyle = glow.length > 0 ? "white" : "gray";
  context.stroke(path);

  if (gradient || marks.length > 0) {
    context.save();
    context.scale(radius, radius);
    const bead = new Path2D(beadPath(shape, 1).outline);
    if (gradient) {
      context.fillStyle = createGradient(context, FINISH_GRADIENTS[gradient]);
      fillPath(context, bead);
    }
    context.clip(bead);
    for (const mark of marks) {
      context.globalAlpha = mark.opacity;
      context.fillStyle = mark.tone;
      fillPath(context, new Path2D(mark.path));
    }
    context.restore();
  }

  if (facets) {
    context.globalAlpha = FACET_OPACITY;
    context.strokeStyle = readableTextTone(hex);
    context.stroke(new Path2D(facets));
    context.globalAlpha = 1;
  }
}

function drawSymbol(context: Context, { hex, finish }: PictureBead, symbol: string, size: number) {
  const tone = readableTextTone(hex);
  if (finish !== "opaque") {
    context.lineWidth = size * SYMBOL_OUTLINE_RATIO;
    context.globalAlpha = SYMBOL_OUTLINE_OPACITY;
    context.strokeStyle = oppositeTone(tone);
    context.strokeText(symbol, 0, 0);
    context.globalAlpha = 1;
  }
  context.fillStyle = tone;
  context.fillText(symbol, 0, 0);
}

function fillPath(context: Context, path: Path2D) {
  context.fill(path);
}

function createGradient(context: Context, { kind, stops }: Gradient): CanvasGradient {
  const gradient =
    kind === "linear"
      ? context.createLinearGradient(-1, -1, 1, 1)
      : context.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const { at, tone, opacity } of stops) {
    const channel = tone === "white" ? "100%" : "0%";
    gradient.addColorStop(at, `rgb(${channel} ${channel} ${channel} / ${opacity})`);
  }
  return gradient;
}

import { Box } from "@mantine/core";
import { useEffect, useRef } from "react";
import type { CellPosition } from "../domain/cellGrid";
import { cellStarts } from "../domain/cellSampling";
import type { Grid } from "../domain/gridDetection";
import type { PixelImage } from "../domain/pixelImage";
import { sizes } from "../theme/tokens";
import classes from "./GridPreview.module.css";

/** Resolution of the canvas, on its long side. CSS sets the displayed size. */
const CANVAS_LONG_SIDE = 1200;
/** Lines closer than this, in canvas pixels, would hide the image. */
const MIN_LINE_SPACING = 6;
/** A light line inside a darker one stays visible on any color. */
const DARK_LINE_WIDTH = 3;
const LIGHT_LINE_WIDTH = 1;
const LOST_OPACITY = 0.7;

interface GridPreviewProps {
  image: PixelImage;
  grid: Grid;
  /** Cells without a bead, crossed out. */
  lostCells: CellPosition[];
  label: string;
}

/** Imported image with its grid drawn over it. */
export function GridPreview({ image, grid, lostCells, label }: GridPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scale = CANVAS_LONG_SIDE / Math.max(image.width, image.height);
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const styles = getComputedStyle(canvas);
    const cssColor = (name: string) => styles.getPropertyValue(name);

    context.clearRect(0, 0, width, height);
    context.imageSmoothingEnabled = scale < 1;
    context.drawImage(toCanvas(image), 0, 0, width, height);

    const columns = cellStarts(image.width, grid.cellSize, grid.offsetX);
    const rows = cellStarts(image.height, grid.cellSize, grid.offsetY);
    const cellSize = grid.cellSize * scale;

    const strokeVisibly = (path: Path2D) => {
      context.strokeStyle = cssColor("--line-dark");
      context.lineWidth = DARK_LINE_WIDTH;
      context.stroke(path);
      context.strokeStyle = cssColor("--line-light");
      context.lineWidth = LIGHT_LINE_WIDTH;
      context.stroke(path);
    };
    const showLines = cellSize >= MIN_LINE_SPACING;

    if (showLines) {
      const lines = new Path2D();
      for (const column of columns) lines.rect(column * scale, 0, 0, height);
      for (const row of rows) lines.rect(0, row * scale, width, 0);
      strokeVisibly(lines);
    }

    const crosses = new Path2D();
    context.fillStyle = cssColor("--lost");
    context.globalAlpha = LOST_OPACITY;
    for (const { row, column } of lostCells) {
      const [left, top] = [columns[column]! * scale, rows[row]! * scale];
      context.fillRect(left, top, cellSize, cellSize);
      crosses.moveTo(left, top);
      crosses.lineTo(left + cellSize, top + cellSize);
      crosses.moveTo(left + cellSize, top);
      crosses.lineTo(left, top + cellSize);
    }
    context.globalAlpha = 1;
    if (showLines) strokeVisibly(crosses);
  }, [image, grid, lostCells, scale, width, height]);

  return (
    <Box
      component="canvas"
      mah={sizes.imagePreview}
      ref={canvasRef}
      role="img"
      aria-label={label}
      width={width}
      height={height}
      className={classes.canvas}
    />
  );
}

function toCanvas({ width, height, data }: PixelImage): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(data), width), 0, 0);
  return canvas;
}

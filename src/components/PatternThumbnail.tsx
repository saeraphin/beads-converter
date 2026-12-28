import { Box, Center } from "@mantine/core";
import { useIntersection } from "@mantine/hooks";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  PREVIEW_GAP_MM,
  PREVIEW_MARGIN_MM,
  PREVIEW_MAX_PIXELS,
  PREVIEW_OUTLINE_OPACITY,
  PREVIEW_OUTLINE_RATIO,
  PREVIEW_PIXEL_RATIO,
  PREVIEW_PIXELS_PER_MM,
  SYMBOL_SIZE_MM,
} from "../data/beadDrawing";
import { findBoard } from "../data/boards";
import type { PaletteBead } from "../domain/beadPalette";
import { beadPath } from "../domain/beadShapes";
import { layoutPicture, previewCells, type Picture } from "../domain/picture";
import { BEAD_SHAPES, type Pattern } from "../domain/types";
import { sizes } from "../theme/tokens";
import classes from "./PatternThumbnail.module.css";

/** Part of the screen, above and below, where previews are drawn before they show. */
const DRAWN_AHEAD = "50%";

/** Without symbols nor finishes: beads are too small to show them. */
function drawBeads(canvas: HTMLCanvasElement, { beadRadius, beads }: Picture) {
  const context = canvas.getContext("2d");
  if (!context) return;
  // The same canvas is used again when the pattern or the beads change
  context.resetTransform();
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = getComputedStyle(canvas).color;
  context.lineWidth = PREVIEW_OUTLINE_RATIO;
  const outlines = new Map(
    BEAD_SHAPES.map((shape) => [shape, new Path2D(beadPath(shape, 1).outline)]),
  );
  for (const { x, y, hex, shape } of beads) {
    const outline = outlines.get(shape)!;
    context.setTransform(beadRadius, 0, 0, beadRadius, x, y);
    context.fillStyle = hex;
    fillPath(context, outline);
    context.globalAlpha = PREVIEW_OUTLINE_OPACITY;
    context.stroke(outline);
    context.globalAlpha = 1;
  }
}

function fillPath(context: CanvasRenderingContext2D, path: Path2D) {
  context.fill(path);
}

interface PatternThumbnailProps {
  pattern: Pattern;
  palette: readonly PaletteBead[];
}

/** Small preview in beads, cropped to the drawing. Much lighter than `BoardSvg` in a list. */
export function PatternThumbnail({ pattern, palette }: PatternThumbnailProps) {
  const { ref, entry } = useIntersection({ rootMargin: DRAWN_AHEAD });
  const [wasNear, setWasNear] = useState(false);
  if (entry?.isIntersecting && !wasNear) setWasNear(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const picture = useMemo(() => {
    const board = findBoard(pattern.boardId);
    if (!board || !wasNear) return null;
    return layoutPicture(board, previewCells(pattern, palette), {
      pixelsPerMm: PREVIEW_PIXELS_PER_MM * PREVIEW_PIXEL_RATIO,
      maxPixels: PREVIEW_MAX_PIXELS,
      marginMm: PREVIEW_MARGIN_MM,
      beadGapMm: PREVIEW_GAP_MM,
      symbolSizeMm: SYMBOL_SIZE_MM,
    });
  }, [pattern, palette, wasNear]);

  useEffect(() => {
    if (picture && canvasRef.current) drawBeads(canvasRef.current, picture);
  }, [picture]);

  return (
    <Center ref={ref} w={sizes.thumbnail} maw="100%" h={sizes.thumbnail} mx="auto">
      {picture && (
        <Box
          component="canvas"
          ref={canvasRef}
          aria-hidden
          width={picture.width}
          height={picture.height}
          w={picture.width / PREVIEW_PIXEL_RATIO}
          h={picture.height / PREVIEW_PIXEL_RATIO}
          className={classes.canvas}
        />
      )}
    </Center>
  );
}

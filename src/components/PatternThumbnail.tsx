import { Box } from "@mantine/core";
import { useEffect, useMemo, useRef } from "react";
import { findBoard } from "../data/boards";
import { patternToImage } from "../domain/patternImage";
import type { Pattern } from "../domain/types";
import { sizes } from "../theme/tokens";
import classes from "./PatternThumbnail.module.css";

/** Small preview in pure colors, one pixel per slot. Much lighter than `BoardSvg` in a list. */
export function PatternThumbnail({ pattern }: { pattern: Pattern }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const image = useMemo(() => {
    const board = findBoard(pattern.boardId);
    return board && patternToImage(pattern, board);
  }, [pattern]);

  useEffect(() => {
    if (!image) return;
    const data = new ImageData(new Uint8ClampedArray(image.data), image.width);
    canvasRef.current?.getContext("2d")?.putImageData(data, 0, 0);
  }, [image]);

  return (
    <Box
      component="canvas"
      ref={canvasRef}
      aria-hidden
      width={image?.width}
      height={image?.height}
      w={sizes.thumbnail}
      h={sizes.thumbnail}
      className={classes.canvas}
    />
  );
}

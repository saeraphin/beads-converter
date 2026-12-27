import { Box, Text } from "@mantine/core";
import { useEffect, useId, useMemo, useRef, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { moveFrame, placeImage, type Frame, type FramedImage, type Point } from "../domain/framing";
import type { PixelImage } from "../domain/pixelImage";
import type { BoardCount } from "../domain/placement";
import classes from "./PhotoFrame.module.css";
import { toCanvas } from "./pixelCanvas";
import { useFrameGestures } from "./useFrameGestures";

/** Resolution of the canvas, on its long side. */
const CANVAS_LONG_SIDE = 1200;
/** In canvas pixels. A light line inside a darker one stays visible on any image. */
const DARK_LINE_WIDTH = 5;
const LIGHT_LINE_WIDTH = 2;
/** One bead. */
const KEY_STEP_MM = 5;

const ARROWS: Partial<Record<string, Point>> = {
  ArrowLeft: { x: -KEY_STEP_MM, y: 0 },
  ArrowRight: { x: KEY_STEP_MM, y: 0 },
  ArrowUp: { x: 0, y: -KEY_STEP_MM },
  ArrowDown: { x: 0, y: KEY_STEP_MM },
};

interface PhotoFrameProps {
  image: PixelImage;
  framed: FramedImage;
  frame: Frame;
  boards: BoardCount;
  onChange: (frame: Frame) => void;
}

/** The boards as a window on the image, which moves and zooms behind it. */
export function PhotoFrame({ image, framed, frame, boards, onChange }: PhotoFrameProps) {
  const { t } = useTranslation();
  const helpId = useId();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const picture = useMemo(() => toCanvas(image), [image]);
  const frameRef = useRef<HTMLDivElement>(null);
  const gestures = useFrameGestures(frameRef, { framed, frame, onChange });

  const { area } = framed;
  const scale = CANVAS_LONG_SIDE / Math.max(area.width, area.height);
  const width = Math.round(area.width * scale);
  const height = Math.round(area.height * scale);
  const { boardsX, boardsY } = boards;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const { left, top, mmPerPixel } = placeImage(framed, frame);
    context.clearRect(0, 0, width, height);
    context.imageSmoothingQuality = "high";
    context.drawImage(
      picture,
      left * scale,
      top * scale,
      picture.width * mmPerPixel * scale,
      picture.height * mmPerPixel * scale,
    );

    const joints = new Path2D();
    for (let index = 1; index < boardsX; index++) {
      joints.rect((width * index) / boardsX, 0, 0, height);
    }
    for (let index = 1; index < boardsY; index++) {
      joints.rect(0, (height * index) / boardsY, width, 0);
    }
    const styles = getComputedStyle(canvas);
    context.strokeStyle = styles.getPropertyValue("--line-dark");
    context.lineWidth = DARK_LINE_WIDTH;
    context.stroke(joints);
    context.strokeStyle = styles.getPropertyValue("--line-light");
    context.lineWidth = LIGHT_LINE_WIDTH;
    context.stroke(joints);
  }, [picture, framed, frame, scale, width, height, boardsX, boardsY]);

  const pressKey = (event: KeyboardEvent) => {
    const step = ARROWS[event.key];
    if (!step || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    onChange(moveFrame(framed, frame, step));
  };

  return (
    <div>
      <Box
        ref={frameRef}
        role="application"
        tabIndex={0}
        aria-label={t("photo.frame")}
        aria-describedby={helpId}
        className={classes.frame}
        onKeyDown={pressKey}
        {...gestures}
      >
        <canvas ref={canvasRef} width={width} height={height} className={classes.canvas} />
      </Box>
      <Text id={helpId} size="sm" c="dimmed" mt="xs">
        {t("photo.frameHelp")}
      </Text>
    </div>
  );
}

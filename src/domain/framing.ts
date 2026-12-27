import type { Pinch } from "./zoom";

/*
 * Places an image under a frame that has the shape of the boards.
 * Positions are in millimetres on the boards, from their top left corner.
 */

export interface Size {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Frame {
  /** Point of the image shown in the middle of the boards, as shares of its size. */
  centerX: number;
  centerY: number;
  /** 1 = the image just fills the boards. */
  zoom: number;
}

export interface FramedImage {
  /** In pixels. */
  image: Size;
  /** Boards, in millimetres. */
  area: Size;
}

const MAX_FRAME_ZOOM = 8;
/** The whole image can still get smaller than the boards, down to this share of them. */
const MIN_COVERED_SHARE = 0.5;

const middleOf = (area: Size): Point => ({ x: area.width / 2, y: area.height / 2 });

/** Millimetres per pixel at zoom 1. */
function fillScale({ image, area }: FramedImage): number {
  return Math.max(area.width / image.width, area.height / image.height);
}

/** Zoom at which the whole image is visible. */
export function wholeImageZoom({ image, area }: FramedImage): number {
  return (
    Math.min(area.width / image.width, area.height / image.height) / fillScale({ image, area })
  );
}

export function zoomRange(framed: FramedImage): { min: number; max: number } {
  return { min: wholeImageZoom(framed) * MIN_COVERED_SHARE, max: MAX_FRAME_ZOOM };
}

/** Where the image lands. */
export function placeImage(
  framed: FramedImage,
  { centerX, centerY, zoom }: Frame,
): { left: number; top: number; mmPerPixel: number } {
  const mmPerPixel = fillScale(framed) * zoom;
  const middle = middleOf(framed.area);
  return {
    left: middle.x - centerX * framed.image.width * mmPerPixel,
    top: middle.y - centerY * framed.image.height * mmPerPixel,
    mmPerPixel,
  };
}

/** Along each axis, the image covers the boards or stays inside them. */
export function limitFrame(framed: FramedImage, frame: Frame): Frame {
  const { min, max } = zoomRange(framed);
  const zoom = clamp(frame.zoom, min, max);
  const mmPerPixel = fillScale(framed) * zoom;
  const limitCenter = (center: number, boards: number, pixels: number) => {
    const half = boards / 2 / (pixels * mmPerPixel);
    return clamp(center, Math.min(half, 1 - half), Math.max(half, 1 - half));
  };
  return {
    centerX: limitCenter(frame.centerX, framed.area.width, framed.image.width),
    centerY: limitCenter(frame.centerY, framed.area.height, framed.image.height),
    zoom,
  };
}

/** Changes the zoom, and brings the point of the image seen at `from` to `to`. */
function transform(
  framed: FramedImage,
  frame: Frame,
  { zoom, from, to }: { zoom: number; from: Point; to: Point },
): Frame {
  const { min, max } = zoomRange(framed);
  const nextZoom = clamp(zoom, min, max);
  const { left, top, mmPerPixel } = placeImage(framed, frame);
  const nextMmPerPixel = fillScale(framed) * nextZoom;
  const middle = middleOf(framed.area);
  const pixel = { x: (from.x - left) / mmPerPixel, y: (from.y - top) / mmPerPixel };
  return limitFrame(framed, {
    centerX: (pixel.x + (middle.x - to.x) / nextMmPerPixel) / framed.image.width,
    centerY: (pixel.y + (middle.y - to.y) / nextMmPerPixel) / framed.image.height,
    zoom: nextZoom,
  });
}

export function moveFrame(framed: FramedImage, frame: Frame, { x, y }: Point): Frame {
  return transform(framed, frame, { zoom: frame.zoom, from: { x: 0, y: 0 }, to: { x, y } });
}

/** Keeps the image in place at `point`, by default the middle. */
export function zoomFrame(
  framed: FramedImage,
  frame: Frame,
  zoom: number,
  point = middleOf(framed.area),
): Frame {
  return transform(framed, frame, { zoom, from: point, to: point });
}

/** Keeps the fingers on the same points of the image. With a single finger, distances are 0. */
export function followFingers(
  framed: FramedImage,
  start: { frame: Frame; fingers: Pinch },
  fingers: Pinch,
): Frame {
  const ratio = start.fingers.distance > 0 ? fingers.distance / start.fingers.distance : 1;
  return transform(framed, start.frame, {
    zoom: start.frame.zoom * ratio,
    from: start.fingers.middle,
    to: fingers.middle,
  });
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

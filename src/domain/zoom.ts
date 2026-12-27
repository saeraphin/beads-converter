import { MAX_ZOOM, MIN_ZOOM } from "./editor";

/** Turns the length of a wheel movement, in pixels, into a zoom. Suits trackpads. */
const WHEEL_ZOOM_RATE = 0.01;
/** Mouse wheels move by about 100 px at once: too much for a single step. */
const MAX_WHEEL_STEP_PX = 25;

export function clampZoom(zoom: number): number {
  return Math.min(Math.max(zoom, MIN_ZOOM), MAX_ZOOM);
}

/** Next whole zoom, for the buttons. */
export function stepZoom(zoom: number, direction: 1 | -1): number {
  return clampZoom(direction > 0 ? Math.floor(zoom) + 1 : Math.ceil(zoom) - 1);
}

export function wheelZoom(zoom: number, deltaPx: number): number {
  return clampZoom(zoom * wheelZoomFactor(deltaPx));
}

export function wheelZoomFactor(deltaPx: number): number {
  const step = Math.min(Math.max(deltaPx, -MAX_WHEEL_STEP_PX), MAX_WHEEL_STEP_PX);
  return Math.exp(-step * WHEEL_ZOOM_RATE);
}

/** Two fingers on the screen. Positions are in pixels. */
export interface Pinch {
  distance: number;
  middle: { x: number; y: number };
}

interface Finger {
  clientX: number;
  clientY: number;
}

export function pinchOf(a: Finger, b: Finger): Pinch {
  return {
    distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    middle: { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 },
  };
}

/** Zoom that keeps the fingers on the same beads as when they landed. */
export function pinchZoom(startZoom: number, start: Pinch, current: Pinch): number {
  // Never 0, even when both fingers report the same point
  return clampZoom((startZoom * current.distance) / Math.max(start.distance, 1));
}

/*
 * Scrolling along one axis. Lengths are in pixels; a share is a part of the
 * whole drawing, so it stays the same when the zoom changes.
 */

/** What is shown at a position of the view. */
export function shareAt(scroll: number, position: number, total: number): number {
  return total > 0 ? (scroll + position) / total : 1 / 2;
}

/** Scroll that shows a share of the drawing at a position of the view. */
export function scrollToShare(share: number, position: number, total: number): number {
  return Math.max(0, share * total - position);
}

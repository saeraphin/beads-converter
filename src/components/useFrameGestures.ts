import { useEffect, useEffectEvent, useRef, type PointerEvent, type RefObject } from "react";
import { followFingers, zoomFrame, type Frame, type FramedImage } from "../domain/framing";
import { pinchOf, wheelZoomFactor, type Pinch } from "../domain/zoom";

interface FrameGesturesOptions {
  framed: FramedImage;
  frame: Frame;
  onChange: (frame: Frame) => void;
}

/**
 * Moves an image under its frame with a finger or the mouse, and zooms it with two fingers,
 * or with Ctrl or ⌘ and the wheel, which is also what trackpads send when pinching.
 */
export function useFrameGestures(
  ref: RefObject<HTMLElement | null>,
  { framed, frame, onChange }: FrameGesturesOptions,
) {
  const pointers = useRef(new Map<number, { clientX: number; clientY: number }>());
  /** Frame and fingers when the last finger landed or left. */
  const start = useRef<{ frame: Frame; fingers: Pinch } | null>(null);

  /** On the boards, in millimetres. */
  const readFingers = (element: HTMLElement): Pinch | null => {
    const [first, second = first] = pointers.current.values();
    if (!first || !second) return null;
    const { left, top, width } = element.getBoundingClientRect();
    const mmPerPixel = framed.area.width / width;
    const { distance, middle } = pinchOf(first, second);
    return {
      distance: distance * mmPerPixel,
      middle: { x: (middle.x - left) * mmPerPixel, y: (middle.y - top) * mmPerPixel },
    };
  };

  const restart = (element: HTMLElement) => {
    const fingers = readFingers(element);
    start.current = fingers && { frame, fingers };
  };
  const release = (event: PointerEvent<HTMLElement>) => {
    if (pointers.current.delete(event.pointerId)) restart(event.currentTarget);
  };

  const zoomWithWheel = useEffectEvent((element: HTMLElement, event: WheelEvent) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const { left, top, width } = element.getBoundingClientRect();
    const mmPerPixel = framed.area.width / width;
    const point = {
      x: (event.clientX - left) * mmPerPixel,
      y: (event.clientY - top) * mmPerPixel,
    };
    onChange(zoomFrame(framed, frame, frame.zoom * wheelZoomFactor(event.deltaY), point));
  });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => zoomWithWheel(element, event);
    // React listens to the wheel without the right to stop the browser
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [ref]);

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      pointers.current.set(event.pointerId, event);
      restart(event.currentTarget);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!pointers.current.has(event.pointerId) || !start.current) return;
      pointers.current.set(event.pointerId, event);
      const fingers = readFingers(event.currentTarget);
      if (fingers) onChange(followFingers(framed, start.current, fingers));
    },
    onPointerUp: release,
    onPointerCancel: release,
  };
}

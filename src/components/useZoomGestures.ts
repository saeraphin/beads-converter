import { useEffect, useEffectEvent, useLayoutEffect, useRef, type RefObject } from "react";
import { pinchOf, pinchZoom, scrollToShare, shareAt, wheelZoom, type Pinch } from "../domain/zoom";

interface Point {
  x: number;
  y: number;
}

/** A point of the drawing, and where to show it in the view. */
interface Anchor {
  share: Point;
  position: Point;
}

interface ZoomGesturesOptions {
  zoom: number;
  onZoom: (zoom: number) => void;
  /** Two fingers landed: whatever the first one had started must be dropped. */
  onPinchStart: () => void;
}

const middleOf = (view: HTMLElement): Point => ({
  x: view.clientWidth / 2,
  y: view.clientHeight / 2,
});

function anchorAt(view: HTMLElement, position: Point): Anchor {
  return {
    position,
    share: {
      x: shareAt(view.scrollLeft, position.x, view.scrollWidth),
      y: shareAt(view.scrollTop, position.y, view.scrollHeight),
    },
  };
}

function scrollTo(view: HTMLElement, { share, position }: Anchor) {
  view.scrollLeft = scrollToShare(share.x, position.x, view.scrollWidth);
  view.scrollTop = scrollToShare(share.y, position.y, view.scrollHeight);
}

/**
 * Zooms a scrolling view with two fingers, or with Ctrl or ⌘ and the wheel, which is also
 * what trackpads send when pinching. Any other change of zoom keeps the middle in place.
 */
export function useZoomGestures(
  viewRef: RefObject<HTMLElement | null>,
  { zoom, onZoom, onPinchStart }: ZoomGesturesOptions,
) {
  /** Last known middle, because the browser moves the view when the drawing shrinks. */
  const middle = useRef<Anchor | null>(null);
  /** Set by a gesture, for the zoom that it asks for. */
  const target = useRef<Anchor | null>(null);
  const shownZoom = useRef(zoom);

  useLayoutEffect(() => {
    const view = viewRef.current;
    if (!view || shownZoom.current === zoom) return;
    shownZoom.current = zoom;
    scrollTo(view, target.current ?? middle.current ?? centered(view));
    target.current = null;
  }, [viewRef, zoom]);

  const zoomTo = useEffectEvent((view: HTMLElement, next: number, anchor: Anchor) => {
    if (next === zoom) {
      scrollTo(view, anchor);
      return;
    }
    target.current = anchor;
    onZoom(next);
  });
  const currentZoom = useEffectEvent(() => zoom);
  const startPinch = useEffectEvent(() => onPinchStart());

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const inView = ({ x, y }: Point): Point => {
      const { left, top } = view.getBoundingClientRect();
      return { x: x - left, y: y - top };
    };
    let pinch: { start: Pinch; zoom: number; share: Point } | null = null;

    const touchStart = (event: TouchEvent) => {
      const [first, second, ...others] = event.touches;
      if (!first || !second || others.length > 0) return;
      event.preventDefault();
      startPinch();
      const start = pinchOf(first, second);
      pinch = { start, zoom: currentZoom(), share: anchorAt(view, inView(start.middle)).share };
    };
    const touchMove = (event: TouchEvent) => {
      const [first, second] = event.touches;
      // Not cancelable: the browser is already scrolling
      if (!pinch || !first || !second || !event.cancelable) return;
      event.preventDefault();
      const current = pinchOf(first, second);
      zoomTo(view, pinchZoom(pinch.zoom, pinch.start, current), {
        share: pinch.share,
        position: inView(current.middle),
      });
    };
    const touchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) pinch = null;
    };
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const position = inView({ x: event.clientX, y: event.clientY });
      zoomTo(view, wheelZoom(currentZoom(), event.deltaY), anchorAt(view, position));
    };
    const scroll = () => {
      middle.current = anchorAt(view, middleOf(view));
    };

    // React listens to touches and to the wheel without the right to stop the browser
    const events = new AbortController();
    const active = { passive: false, signal: events.signal };
    view.addEventListener("touchstart", touchStart, active);
    view.addEventListener("touchmove", touchMove, active);
    view.addEventListener("touchend", touchEnd, active);
    view.addEventListener("touchcancel", touchEnd, active);
    view.addEventListener("wheel", wheel, active);
    view.addEventListener("scroll", scroll, { passive: true, signal: events.signal });
    return () => events.abort();
  }, [viewRef]);
}

function centered(view: HTMLElement): Anchor {
  return { share: { x: 1 / 2, y: 1 / 2 }, position: middleOf(view) };
}

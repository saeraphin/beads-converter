/** Part of a scrolled area that is visible, along one axis. */
interface Viewport {
  /** Hidden length before the visible part. */
  scroll: number;
  visible: number;
  total: number;
}

/** What the middle of the view shows, as a share of the total length. */
export function viewCenter({ scroll, visible, total }: Viewport): number {
  return total > 0 ? (scroll + visible / 2) / total : 1 / 2;
}

/** Scroll that brings back a center once the total length has changed. */
export function scrollToCenter(center: number, { visible, total }: Omit<Viewport, "scroll">) {
  return Math.max(0, center * total - visible / 2);
}

import { beadCenter, type SlotPosition } from "../domain/geometry";
import type { Board } from "../domain/types";
import classes from "./SlotCursor.module.css";

/** Ring around the slot reached with the keyboard, scrolled into view. */
export function SlotCursor({ board, slot }: { board: Board; slot: SlotPosition }) {
  const { x, y } = beadCenter(board, slot.row, slot.col);
  const ring = { cx: x, cy: y, r: board.beadDiameterMm / 2 };
  return (
    <g ref={(group) => group?.scrollIntoView({ block: "nearest", inline: "nearest" })}>
      <circle className={classes.halo} {...ring} />
      <circle className={classes.ring} {...ring} />
    </g>
  );
}

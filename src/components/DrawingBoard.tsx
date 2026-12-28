import { AspectRatio, Box, Text, VisuallyHidden } from "@mantine/core";
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { connectedSlots, paintSlots, type Drawing } from "../domain/drawing";
import type { DrawingTool } from "../domain/editor";
import {
  nextSlot,
  sizeMm,
  slotAt,
  slotsBetween,
  type Direction,
  type PointMm,
  type SlotPosition,
} from "../domain/geometry";
import type { BoardCount } from "../domain/placement";
import type { Board } from "../domain/types";
import { BoardSvg } from "./BoardSvg";
import classes from "./DrawingBoard.module.css";
import { SlotCursor } from "./SlotCursor";
import { useColorName } from "./useColorName";
import { useSpaceHeld } from "./useSpaceHeld";
import { useZoomGestures } from "./useZoomGestures";

const ARROWS: Partial<Record<string, Direction>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

/** What the finger or the mouse is doing. Nothing is kept before it is lifted. */
interface Stroke {
  drawing: Drawing;
  last: PointMm;
}

interface DrawingBoardProps {
  board: Board;
  boards: BoardCount;
  drawing: Drawing;
  tool: DrawingTool;
  /** #rrggbb used by the pencil and by the fill. */
  color: string;
  zoom: number;
  /** Called once per stroke, when it ends. */
  onDraw: (drawing: Drawing) => void;
  onPick: (color: string) => void;
  onZoom: (zoom: number) => void;
}

/** The board as a drawing surface. When zoomed, it scrolls inside its own frame. */
export function DrawingBoard({
  board,
  boards,
  drawing,
  tool: chosenTool,
  color,
  zoom,
  onDraw,
  onPick,
  onZoom,
}: DrawingBoardProps) {
  const { t } = useTranslation();
  const nameOf = useColorName();
  const helpId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  /** Dropped if a second finger lands or if the browser interrupts it. */
  const [stroke, showStroke] = useState<Stroke | null>(null);
  /** Same value, always up to date: a finger can lift before its last moves are rendered. */
  const latestStroke = useRef<Stroke | null>(null);
  const setStroke = (next: Stroke | null) => {
    latestStroke.current = next;
    showStroke(next);
  };
  /** Slot reached with the keyboard. null while the mouse or a finger is used. */
  const [cursor, setCursor] = useState<SlotPosition | null>(null);
  const lastCursor = useRef<SlotPosition>({ row: 0, col: 0 });

  useZoomGestures(viewRef, { zoom, onZoom, onPinchStart: () => setStroke(null) });
  const isPanning = useSpaceHeld(() => !stroke && (viewRef.current?.matches(":hover") ?? false));
  const tool = isPanning ? "move" : chosenTool;

  /** The drawing is in millimetres, so the browser converts the position itself. */
  const pointFrom = (event: PointerEvent): PointMm | null => {
    const toScreen = svgRef.current?.getScreenCTM();
    if (!toScreen) return null;
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(toScreen.inverse());
  };
  const paint = (from: Drawing, slots: SlotPosition[]) =>
    paintSlots(from, slots, tool === "eraser" ? null : color);

  /** Tools that act on a single slot. */
  const applyAt = (slot: SlotPosition) => {
    if (tool === "fill") onDraw(paint(drawing, connectedSlots(drawing, slot)));
    const picked = drawing[slot.row]?.[slot.col];
    if (tool === "pick" && picked) onPick(picked);
  };

  const start = (event: PointerEvent) => {
    setCursor(null);
    const point = pointFrom(event);
    if (!event.isPrimary || event.button !== 0 || !point) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    if (tool === "move") return;
    const isBrush = tool === "pencil" || tool === "eraser";
    setStroke({
      drawing: isBrush ? paint(drawing, slotsBetween(board, point, point, boards)) : drawing,
      last: point,
    });
  };

  const move = (event: PointerEvent) => {
    if (!event.isPrimary || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    if (tool === "move") {
      // Fingers already scroll by themselves
      if (event.pointerType === "mouse") {
        viewRef.current?.scrollBy(-event.movementX, -event.movementY);
      }
      return;
    }
    const point = pointFrom(event);
    const current = latestStroke.current;
    if (!point || !current) return;
    const isBrush = tool === "pencil" || tool === "eraser";
    setStroke({
      drawing: isBrush
        ? paint(current.drawing, slotsBetween(board, current.last, point, boards))
        : current.drawing,
      last: point,
    });
  };

  const end = () => {
    const finished = latestStroke.current;
    if (!finished) return;
    setStroke(null);
    onDraw(finished.drawing);
    const slot = slotAt(board, finished.last, boards);
    if (slot) applyAt(slot);
  };

  const showCursor = (slot: SlotPosition) => {
    lastCursor.current = slot;
    setCursor(slot);
  };
  const pressKey = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const direction = ARROWS[event.key];
    if (direction) {
      event.preventDefault();
      showCursor(cursor ? nextSlot(board, cursor, direction, boards) : lastCursor.current);
    } else if (event.key === "Enter" && cursor) {
      event.preventDefault();
      if (tool === "pencil" || tool === "eraser") onDraw(paint(drawing, [cursor]));
      else applyAt(cursor);
    }
  };

  const { width, height } = sizeMm(board, boards.boardsX, boards.boardsY);
  const cursorColor = cursor && drawing[cursor.row]?.[cursor.col];
  return (
    <div>
      <AspectRatio ratio={width / height}>
        <Box ref={viewRef} className={classes.view} data-zoomed={zoom > 1 || undefined}>
          <Box
            className={classes.surface}
            data-tool={tool}
            w={`calc(100% * ${zoom})`}
            role="application"
            tabIndex={0}
            aria-label={t("draw.board")}
            aria-describedby={helpId}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={() => setStroke(null)}
            onKeyDown={pressKey}
            onFocus={(event) => {
              if (event.currentTarget.matches(":focus-visible")) showCursor(lastCursor.current);
            }}
            onBlur={() => setCursor(null)}
          >
            <BoardSvg
              ref={svgRef}
              board={board}
              boardsX={boards.boardsX}
              boardsY={boards.boardsY}
              colors={stroke?.drawing ?? drawing}
              label={t("draw.board")}
            >
              {cursor && <SlotCursor board={board} slot={cursor} />}
            </BoardSvg>
          </Box>
        </Box>
      </AspectRatio>
      <VisuallyHidden role="status">
        {cursor &&
          t("draw.slot", {
            row: cursor.row + 1,
            bead: cursor.col + 1,
            color: cursorColor ? nameOf(cursorColor) : t("draw.emptySlot"),
          })}
      </VisuallyHidden>
      <Text id={helpId} visibleFrom="sm" size="sm" c="dimmed" mt="xs">
        {t("draw.help")}
      </Text>
    </div>
  );
}

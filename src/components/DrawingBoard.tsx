import { AspectRatio, Box } from "@mantine/core";
import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { connectedSlots, paintSlots, type Drawing } from "../domain/drawing";
import type { DrawingTool } from "../domain/editor";
import { sizeMm, slotAt, slotsBetween, type PointMm } from "../domain/geometry";
import type { BoardCount } from "../domain/placement";
import type { Board } from "../domain/types";
import { scrollToCenter, viewCenter } from "../domain/zoom";
import { BoardSvg } from "./BoardSvg";
import classes from "./DrawingBoard.module.css";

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
}

/** The board as a drawing surface. When zoomed, it scrolls inside its own frame. */
export function DrawingBoard({
  board,
  boards,
  drawing,
  tool,
  color,
  zoom,
  onDraw,
  onPick,
}: DrawingBoardProps) {
  const { t } = useTranslation();
  const svgRef = useRef<SVGSVGElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const center = useRef({ x: 1 / 2, y: 1 / 2 });
  /** Shown while drawing, and dropped if the browser interrupts the stroke. */
  const [stroke, setStroke] = useState<Stroke | null>(null);

  /** Zoom that the current scroll position was made for. */
  const scrolledZoom = useRef(zoom);
  useLayoutEffect(() => {
    const view = viewRef.current;
    if (!view || scrolledZoom.current === zoom) return;
    scrolledZoom.current = zoom;
    view.scrollLeft = scrollToCenter(center.current.x, {
      visible: view.clientWidth,
      total: view.scrollWidth,
    });
    view.scrollTop = scrollToCenter(center.current.y, {
      visible: view.clientHeight,
      total: view.scrollHeight,
    });
  }, [zoom]);

  const rememberCenter = (view: HTMLDivElement) => {
    center.current = {
      x: viewCenter({
        scroll: view.scrollLeft,
        visible: view.clientWidth,
        total: view.scrollWidth,
      }),
      y: viewCenter({
        scroll: view.scrollTop,
        visible: view.clientHeight,
        total: view.scrollHeight,
      }),
    };
  };

  /** The drawing is in millimetres, so the browser converts the position itself. */
  const pointFrom = (event: PointerEvent): PointMm | null => {
    const toScreen = svgRef.current?.getScreenCTM();
    if (!toScreen) return null;
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(toScreen.inverse());
  };
  const paint = (from: Drawing, start: PointMm, end: PointMm) =>
    paintSlots(from, slotsBetween(board, start, end, boards), tool === "eraser" ? null : color);

  const start = (event: PointerEvent) => {
    const point = pointFrom(event);
    if (!event.isPrimary || event.button !== 0 || !point) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    if (tool === "pencil" || tool === "eraser") {
      setStroke({ drawing: paint(drawing, point, point), last: point });
      return;
    }
    const slot = slotAt(board, point, boards);
    if (!slot) return;
    if (tool === "fill") onDraw(paintSlots(drawing, connectedSlots(drawing, slot), color));
    const picked = drawing[slot.row]?.[slot.col];
    if (tool === "pick" && picked) onPick(picked);
  };

  const move = (event: PointerEvent) => {
    if (!event.isPrimary || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    if (tool === "move") {
      // Fingers already scroll by themselves
      if (event.pointerType === "mouse")
        viewRef.current?.scrollBy(-event.movementX, -event.movementY);
      return;
    }
    const point = pointFrom(event);
    if (!point) return;
    setStroke(
      (current) => current && { drawing: paint(current.drawing, current.last, point), last: point },
    );
  };

  const end = () => {
    if (stroke) onDraw(stroke.drawing);
    setStroke(null);
  };

  const { width, height } = sizeMm(board, boards.boardsX, boards.boardsY);
  return (
    <AspectRatio ratio={width / height}>
      <Box
        ref={viewRef}
        className={classes.view}
        onScroll={(event) => rememberCenter(event.currentTarget)}
      >
        <Box
          className={classes.surface}
          data-tool={tool}
          w={`calc(100% * ${zoom})`}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={() => setStroke(null)}
        >
          <BoardSvg
            ref={svgRef}
            board={board}
            boardsX={boards.boardsX}
            boardsY={boards.boardsY}
            colors={stroke?.drawing ?? drawing}
            label={t("draw.board")}
          />
        </Box>
      </Box>
    </AspectRatio>
  );
}

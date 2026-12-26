import { beadCenter, beadsInRow, isSeamBead, sizeMm } from '../domain/geometry';
import type { Board } from '../domain/types';

// Drawing constants, in mm like the rest of the viewBox
const MARGIN_MM = 3;
const HOLE_INSET_MM = 0.3;
const HOLE_STROKE_MM = 0.25;
const SEAM_DASH_MM = '0.8 0.6';
const FRAME_STROKE_MM = 0.5;

interface BoardSvgProps {
  board: Board;
  boardsX?: number;
  boardsY?: number;
  label: string;
}

/** Empty board. The viewBox is in millimetres, ready for 1:1 printing. */
export function BoardSvg({ board, boardsX = 1, boardsY = 1, label }: BoardSvgProps) {
  const { width, height } = sizeMm(board, boardsX, boardsY);
  const radius = board.beadDiameterMm / 2;
  const slots = [];

  for (let row = 0; row < board.rows * boardsY; row++) {
    for (let col = 0; col < beadsInRow(board, row, boardsX); col++) {
      const { x, y } = beadCenter(board, row, col);
      slots.push(
        <circle
          key={`${row},${col}`}
          cx={x}
          cy={y}
          r={radius - HOLE_INSET_MM}
          strokeDasharray={isSeamBead(board, row, col, boardsX) ? SEAM_DASH_MM : undefined}
        />,
      );
    }
  }

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={[
        -radius - MARGIN_MM,
        -radius - MARGIN_MM,
        width + 2 * MARGIN_MM,
        height + 2 * MARGIN_MM,
      ].join(' ')}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <rect
        x={-radius - MARGIN_MM + FRAME_STROKE_MM / 2}
        y={-radius - MARGIN_MM + FRAME_STROKE_MM / 2}
        width={width + 2 * MARGIN_MM - FRAME_STROKE_MM}
        height={height + 2 * MARGIN_MM - FRAME_STROKE_MM}
        rx={MARGIN_MM}
        fill="var(--mantine-color-default)"
        stroke="var(--mantine-color-default-border)"
        strokeWidth={FRAME_STROKE_MM}
      />
      <g fill="var(--mantine-color-default-hover)" stroke="var(--mantine-color-dimmed)" strokeWidth={HOLE_STROKE_MM}>
        {slots}
      </g>
    </svg>
  );
}

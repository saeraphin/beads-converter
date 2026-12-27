import { FACET_OPACITY, SYMBOL_SIZE_MM } from "../data/beadDrawing";
import { beadPath } from "../domain/beadShapes";
import { readableTextTone } from "../domain/color";
import type { BeadShape } from "../domain/types";
import classes from "./BeadMark.module.css";

interface BeadMarkProps {
  hex: string;
  shape: BeadShape;
  symbol?: string;
  /** Center and radius, in millimetres. */
  x: number;
  y: number;
  radius: number;
  className?: string;
}

/** One bead with its color, shape and symbol, inside a drawing in millimetres. */
export function BeadMark({ hex, shape, symbol, x, y, radius, className = "" }: BeadMarkProps) {
  const tone = readableTextTone(hex);
  const { outline, facets } = beadPath(shape, radius);
  const outlineClass = `${classes.outline} ${className}`;
  const position = `translate(${x} ${y})`;
  return (
    <>
      {shape === "round" ? (
        <circle className={outlineClass} fill={hex} cx={x} cy={y} r={radius} />
      ) : (
        <path className={outlineClass} fill={hex} d={outline} transform={position} />
      )}
      {facets && (
        <path
          className={classes.facets}
          stroke={tone}
          strokeOpacity={FACET_OPACITY}
          d={facets}
          transform={position}
        />
      )}
      {symbol && (
        <text className={classes.symbol} fontSize={SYMBOL_SIZE_MM} fill={tone} x={x} y={y}>
          {symbol}
        </text>
      )}
    </>
  );
}

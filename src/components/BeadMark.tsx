import {
  FACET_OPACITY,
  SYMBOL_OUTLINE_OPACITY,
  SYMBOL_OUTLINE_RATIO,
  SYMBOL_SIZE_MM,
} from "../data/beadDrawing";
import { finishDrawing } from "../domain/beadFinishes";
import { beadPath } from "../domain/beadShapes";
import { oppositeTone, readableTextTone } from "../domain/color";
import type { BeadFinish, BeadShape } from "../domain/types";
import classes from "./BeadMark.module.css";
import { clipId, gradientId } from "./finishIds";

interface BeadMarkProps {
  hex: string;
  shape: BeadShape;
  /** Without it, the bead is drawn as an opaque one. */
  finish?: BeadFinish;
  symbol?: string;
  /** Center and radius, in millimetres. */
  x: number;
  y: number;
  radius: number;
  className?: string;
}

/** One bead with its color, shape, finish and symbol, inside a drawing in millimetres. */
export function BeadMark({
  hex,
  shape,
  finish = "opaque",
  symbol,
  x,
  y,
  radius,
  className = "",
}: BeadMarkProps) {
  const tone = readableTextTone(hex);
  const { scale, glow, gradient, marks } = finishDrawing(finish);
  const { outline, facets } = beadPath(shape, radius * scale);
  const outlineClass = [classes.outline, glow.length > 0 && classes.glowing, className]
    .filter(Boolean)
    .join(" ");
  const position = `translate(${x} ${y})`;
  return (
    <>
      {glow.map(({ width, opacity }) => (
        <path
          key={width}
          className={classes.glow}
          stroke={hex}
          strokeWidth={width * radius}
          strokeOpacity={opacity}
          d={outline}
          transform={position}
        />
      ))}
      {shape === "round" ? (
        <circle className={outlineClass} fill={hex} cx={x} cy={y} r={radius * scale} />
      ) : (
        <path className={outlineClass} fill={hex} d={outline} transform={position} />
      )}
      {(gradient || marks.length > 0) && (
        <g transform={`${position} scale(${radius})`}>
          {gradient && (
            <path fill={`url(#${gradientId(gradient)})`} d={beadPath(shape, 1).outline} />
          )}
          {marks.length > 0 && (
            <g clipPath={`url(#${clipId(shape)})`}>
              {marks.map((mark) => (
                <path key={mark.path} fill={mark.tone} fillOpacity={mark.opacity} d={mark.path} />
              ))}
            </g>
          )}
        </g>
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
        <text
          className={classes.symbol}
          fontSize={SYMBOL_SIZE_MM}
          fill={tone}
          // Keeps the symbol readable over reflections
          {...(finish !== "opaque" && {
            stroke: oppositeTone(tone),
            strokeWidth: SYMBOL_SIZE_MM * SYMBOL_OUTLINE_RATIO,
            strokeOpacity: SYMBOL_OUTLINE_OPACITY,
          })}
          x={x}
          y={y}
        >
          {symbol}
        </text>
      )}
    </>
  );
}

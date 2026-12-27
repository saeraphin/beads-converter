import { Box } from "@mantine/core";
import { FINISH_GRADIENTS, GRADIENT_NAMES } from "../domain/beadFinishes";
import { beadPath } from "../domain/beadShapes";
import { BEAD_SHAPES } from "../domain/types";
import { clipId, gradientId } from "./finishIds";

/** In bead radii, around the center of the bead: see `Gradient`. */
const DIAGONAL = { x1: -1, y1: -1, x2: 1, y2: 1 };
const DISC = { cx: 0, cy: 0, r: 1 };

/** Gradients and shapes that beads refer to. Once per page, however many beads there are. */
export function FinishDefs() {
  return (
    // Not hidden with CSS: browsers then ignore the definitions
    <Box component="svg" pos="absolute" w={0} h={0} aria-hidden>
      <defs>
        {GRADIENT_NAMES.map((name) => {
          const { kind, stops } = FINISH_GRADIENTS[name];
          const children = stops.map(({ at, tone, opacity }) => (
            <stop key={at} offset={at} stopColor={tone} stopOpacity={opacity} />
          ));
          const common = { id: gradientId(name), gradientUnits: "userSpaceOnUse" };
          return kind === "linear" ? (
            <linearGradient {...common} key={name} {...DIAGONAL}>
              {children}
            </linearGradient>
          ) : (
            <radialGradient {...common} key={name} {...DISC}>
              {children}
            </radialGradient>
          );
        })}
        {BEAD_SHAPES.map((shape) => (
          <clipPath key={shape} id={clipId(shape)}>
            <path d={beadPath(shape, 1).outline} />
          </clipPath>
        ))}
      </defs>
    </Box>
  );
}

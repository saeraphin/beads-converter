export const DRAWING_TOOLS = ["move", "pencil", "eraser", "pick", "fill"] as const;
export type DrawingTool = (typeof DRAWING_TOOLS)[number];

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

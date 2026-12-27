import { Box } from "@mantine/core";

export const FLOATING_AREA_ID = "floating-area";

/** Place for a floating button, just above the navigation of phones. */
export function FloatingArea() {
  return (
    <Box id={FLOATING_AREA_ID} hiddenFrom="sm" pos="absolute" bottom="100%" right={0} p="md" />
  );
}

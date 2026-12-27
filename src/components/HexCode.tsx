import { Text } from "@mantine/core";

/** Code of a color, as a note under its name. */
export function HexCode({ hex, hidden }: { hex: string; hidden?: boolean }) {
  return (
    <Text span display="block" size="xs" c="dimmed" ff="monospace" aria-hidden={hidden}>
      {hex.toLowerCase()}
    </Text>
  );
}

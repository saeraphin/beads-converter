import { Box, Group, SimpleGrid, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { readableTextColor } from '../domain/color';
import type { BeadColor } from '../domain/types';
import { beadName } from '../i18n';

export function PaletteList({ colors }: { colors: readonly BeadColor[] }) {
  const { t } = useTranslation();
  return (
    <SimpleGrid component="ul" cols={{ base: 2, sm: 3, md: 4 }} spacing="sm" p={0} m={0}>
      {colors.map((color) => (
        <Group key={color.id} component="li" gap="sm" wrap="nowrap" style={{ listStyle: 'none' }}>
          <Box
            w={44}
            h={44}
            style={{
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              borderRadius: '50%',
              border: '1px solid var(--mantine-color-default-border)',
              background: color.hex,
              color: readableTextColor(color.hex),
              fontWeight: 700,
            }}
          >
            {color.symbol}
          </Box>
          <div>
            <Text size="sm" fw={500}>
              {beadName(t, color)}
            </Text>
            <Text size="xs" c="dimmed" ff="monospace">
              {color.hex}
            </Text>
          </div>
        </Group>
      ))}
    </SimpleGrid>
  );
}

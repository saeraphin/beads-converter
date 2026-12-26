import { Group, SimpleGrid, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { BeadColor } from '../domain/types';
import { beadName } from '../i18n';
import { BeadSwatch } from './BeadSwatch';
import classes from './PaletteList.module.css';

const COLUMNS = { base: 2, sm: 3, md: 4 };

export function PaletteList({ colors }: { colors: readonly BeadColor[] }) {
  const { t } = useTranslation();
  return (
    <SimpleGrid component="ul" cols={COLUMNS} spacing="sm" className={classes.list}>
      {colors.map((color) => (
        <Group key={color.id} component="li" gap="sm" wrap="nowrap">
          <BeadSwatch color={color} />
          <div>
            <Text size="sm" fw="medium">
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

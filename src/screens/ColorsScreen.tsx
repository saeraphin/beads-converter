import { Stack, Text, Title } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { PaletteList } from '../components/PaletteList';
import { defaultPalette } from '../data/palette';

export function ColorsScreen() {
  const { t } = useTranslation();
  return (
    <Stack>
      <Title order={1} size="h2">
        {t('colors.title')}
      </Title>
      <Text>
        {t('colors.count', { count: defaultPalette.length })}. {t('colors.approximate')}
      </Text>
      <PaletteList colors={defaultPalette} />
    </Stack>
  );
}

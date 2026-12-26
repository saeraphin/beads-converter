import { Stack, Text, Title } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { NoPattern } from '../components/NoPattern';
import { usePatternStore } from '../store/patternStore';

export function AdjustScreen() {
  const { t } = useTranslation();
  const hasPattern = usePatternStore((state) => state.pattern !== null);
  if (!hasPattern) return <NoPattern />;

  return (
    <Stack>
      <Title order={1} size="h2">
        {t('adjust.title')}
      </Title>
      <Text>{t('adjust.placeholder')}</Text>
    </Stack>
  );
}

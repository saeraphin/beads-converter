import { Stack, Text, Title } from '@mantine/core';
import { useTranslation } from 'react-i18next';

export function CreationsScreen() {
  const { t } = useTranslation();
  return (
    <Stack>
      <Title order={1} size="h2">
        {t('creations.title')}
      </Title>
      <Text>{t('creations.empty')}</Text>
      <Text c="dimmed">{t('creations.placeholder')}</Text>
    </Stack>
  );
}

import { Affix, Button, Group, Paper, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function UpdatePrompt() {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <Affix position={{ bottom: 84, left: 16, right: 16 }}>
      <Paper withBorder shadow="md" p="md" maw={420} mx="auto" role="status">
        <Text fw={600}>{t('update.title')}</Text>
        <Text size="sm">{t('update.text')}</Text>
        <Group mt="sm" justify="flex-end">
          <Button variant="subtle" onClick={() => setNeedRefresh(false)}>
            {t('update.later')}
          </Button>
          <Button onClick={() => void updateServiceWorker(true)}>{t('update.reload')}</Button>
        </Group>
      </Paper>
    </Affix>
  );
}

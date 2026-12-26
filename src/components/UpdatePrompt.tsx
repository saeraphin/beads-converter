import { Affix, Button, Container, Group, Paper, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useRegisterSW } from 'virtual:pwa-register/react';

// Same formula as AppShell.Main: footer height plus the phone's home indicator
const ABOVE_FOOTER =
  'calc(var(--app-shell-footer-offset, 0px) + env(safe-area-inset-bottom, 0px))';

export function UpdatePrompt() {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <Affix position={{ bottom: ABOVE_FOOTER, left: 0, right: 0 }} p="md">
      <Container size="xs">
        <Paper shadow="md" role="status">
          <Text fw={600}>{t('update.title')}</Text>
          <Text size="sm">{t('update.text')}</Text>
          <Group mt="sm" justify="flex-end">
            <Button variant="subtle" onClick={() => setNeedRefresh(false)}>
              {t('update.later')}
            </Button>
            <Button onClick={() => void updateServiceWorker(true)}>{t('update.reload')}</Button>
          </Group>
        </Paper>
      </Container>
    </Affix>
  );
}

import { Button, Stack, Text, Title } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { usePatternStore } from '../store/patternStore';

export function HomeScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const startBlank = usePatternStore((state) => state.startBlank);

  return (
    <Stack align="center" ta="center" py="xl" gap="lg">
      <img src="./icon.svg" alt="" width={112} height={112} />
      <Title order={1}>{t('app.name')}</Title>
      <Text size="lg">{t('app.tagline')}</Text>
      <Stack w="100%" maw={340}>
        <Button size="lg" disabled>
          {t('home.import')} ({t('home.comingSoon')})
        </Button>
        <Button
          size="lg"
          onClick={() => {
            startBlank();
            void navigate('/edit');
          }}
        >
          {t('home.blank')}
        </Button>
        <Button component={Link} to="/colors" size="md" variant="subtle">
          {t('home.viewColors')}
        </Button>
      </Stack>
      <Text size="sm" c="dimmed">
        {t('home.privacy')}
      </Text>
    </Stack>
  );
}

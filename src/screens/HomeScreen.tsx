import { Button, Image, rem, Stack, Text, Title } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { usePatternStore } from '../store/patternStore';

const LOGO_SIZE = rem(112);

export function HomeScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const startBlank = usePatternStore((state) => state.startBlank);

  return (
    <Stack align="center" ta="center" py="xl" gap="lg">
      <Image src="./icon.svg" alt="" w={LOGO_SIZE} />
      <Title size="h1">{t('app.name')}</Title>
      <Text size="lg">{t('app.tagline')}</Text>
      <Stack>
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
        <Button component={Link} to="/colors" variant="subtle">
          {t('home.viewColors')}
        </Button>
      </Stack>
      <Text size="sm" c="dimmed">
        {t('home.privacy')}
      </Text>
    </Stack>
  );
}

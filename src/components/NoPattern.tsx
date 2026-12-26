import { Button, Stack, Text, Title } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function NoPattern() {
  const { t } = useTranslation();
  return (
    <Stack align="center" py="xl" ta="center">
      <Title order={1} size="h3">
        {t('noPattern.title')}
      </Title>
      <Text>{t('noPattern.text')}</Text>
      <Button component={Link} to="/" size="md">
        {t('noPattern.action')}
      </Button>
    </Stack>
  );
}

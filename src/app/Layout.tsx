import { AppShell, Box, Button, Container, Group, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';

const mainLinks = [
  { to: '/', key: 'nav.home' },
  { to: '/creations', key: 'nav.creations' },
] as const;

const stepLinks = [
  { to: '/adjust', key: 'nav.adjust' },
  { to: '/colors', key: 'nav.colors' },
  { to: '/edit', key: 'nav.edit' },
] as const;

function NavButtons({ links, grow }: { links: typeof mainLinks | typeof stepLinks; grow?: boolean }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  return (
    <Group gap="xs" grow={grow} wrap="nowrap">
      {links.map(({ to, key }) => {
        const active = pathname === to;
        return (
          <Button
            key={to}
            component={Link}
            to={to}
            variant={active ? 'light' : 'subtle'}
            aria-current={active ? 'page' : undefined}
          >
            {t(key)}
          </Button>
        );
      })}
    </Group>
  );
}

export function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const inSteps = stepLinks.some(({ to }) => to === pathname);

  return (
    <AppShell>
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Text component={Link} to="/" fw={700} size="lg" c="inherit" td="none">
            {t('app.name')}
          </Text>
          <Group component="nav" aria-label={t('nav.main')} visibleFrom="sm">
            <NavButtons links={mainLinks} />
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        <Container>
          {inSteps && (
            <Box component="nav" aria-label={t('nav.steps')} mb="lg">
              <NavButtons links={stepLinks} grow />
            </Box>
          )}
          <Outlet />
          <Text size="xs" c="dimmed" ta="center" mt="xl">
            {t('app.disclaimer')}
          </Text>
        </Container>
      </AppShell.Main>

      {/* No bottom padding: AppShell uses it for the home indicator */}
      <AppShell.Footer hiddenFrom="sm" px="xs" pt="xs">
        <nav aria-label={t('nav.main')}>
          <NavButtons links={mainLinks} grow />
        </nav>
      </AppShell.Footer>
      <ScrollRestoration />
    </AppShell>
  );
}

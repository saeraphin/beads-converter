import { AppShell, Button, Container, Group, Text } from '@mantine/core';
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
            size="md"
            px="md"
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
    <AppShell
      header={{ height: 56 }}
      footer={{ height: { base: 'calc(60px + env(safe-area-inset-bottom))', sm: 0 } }}
      padding="md"
    >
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
        <Container size="md" p={0}>
          {inSteps && (
            <nav aria-label={t('nav.steps')} style={{ marginBottom: 'var(--mantine-spacing-lg)' }}>
              <NavButtons links={stepLinks} grow />
            </nav>
          )}
          <Outlet />
          <Text size="xs" c="dimmed" ta="center" mt="xl">
            {t('app.disclaimer')}
          </Text>
        </Container>
      </AppShell.Main>

      <AppShell.Footer hiddenFrom="sm" p={8}>
        <nav aria-label={t('nav.main')}>
          <NavButtons links={mainLinks} grow />
        </nav>
      </AppShell.Footer>
      <ScrollRestoration />
    </AppShell>
  );
}

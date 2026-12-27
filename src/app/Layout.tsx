import { AppShell, Box, Container, Group, Loader, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Link, Outlet, ScrollRestoration, useLocation } from "react-router";
import { NavLinks, type NavKey } from "../components/NavLinks";
import { SaveStatus } from "../components/SaveStatus";
import { useCreationsStore } from "../store/creationsStore";
import { paths } from "./paths";

const MAIN_NAV: readonly NavKey[] = ["home", "creations"];
const PATTERN_STEPS: readonly NavKey[] = ["adjust", "colors", "edit"];

export function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const inPatternSteps = PATTERN_STEPS.some((step) => paths[step] === pathname);

  const saveStatus = useCreationsStore((state) => state.saveStatus);
  // After a reload, the open pattern comes back from the creations
  const reopening = useCreationsStore((state) => state.status === "loading") && inPatternSteps;

  return (
    <AppShell>
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Text component={Link} to={paths.home} fw="bold" size="lg" c="inherit" td="none">
            {t("app.name")}
          </Text>
          <Box component="nav" aria-label={t("nav.main")} visibleFrom="sm">
            <NavLinks items={MAIN_NAV} />
          </Box>
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        <Container>
          {inPatternSteps && (
            <Box component="nav" aria-label={t("nav.steps")} mb="lg">
              <NavLinks items={PATTERN_STEPS} grow />
            </Box>
          )}
          {inPatternSteps && saveStatus && <SaveStatus status={saveStatus} />}
          {reopening ? <Loader aria-label={t("common.loading")} /> : <Outlet />}
          <Text size="xs" c="dimmed" ta="center" mt="xl">
            {t("app.disclaimer")}
          </Text>
        </Container>
      </AppShell.Main>

      {/* No bottom padding: AppShell uses it for the home indicator */}
      <AppShell.Footer hiddenFrom="sm" px="xs" pt="xs">
        <nav aria-label={t("nav.main")}>
          <NavLinks items={MAIN_NAV} grow />
        </nav>
      </AppShell.Footer>
      <ScrollRestoration />
    </AppShell>
  );
}

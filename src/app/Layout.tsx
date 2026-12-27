import { Box, Container, Flex, Loader, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Outlet, ScrollRestoration, useLocation } from "react-router";
import { NavBar } from "../components/NavBar";
import { SaveStatus } from "../components/SaveStatus";
import { UpdatePrompt } from "../components/UpdatePrompt";
import { useCreationsStore } from "../store/creationsStore";
import { safeArea, sizes } from "../theme/tokens";
import { paths } from "./paths";

const PATTERN_PATHS: readonly string[] = [paths.adjust, paths.colors, paths.edit];

export function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const isEditing = PATTERN_PATHS.includes(pathname);

  const flush = useCreationsStore((state) => state.flush);
  const saveStatus = useCreationsStore((state) => state.saveStatus);
  // After a reload, the open pattern comes back from the creations
  const reopening = useCreationsStore((state) => state.status === "loading") && isEditing;

  return (
    // Same change of direction as in NavBar: it comes last on phones, first elsewhere
    <Flex direction={{ base: "column-reverse", sm: "column" }} mih={sizes.page}>
      <NavBar>
        <UpdatePrompt beforeReload={flush} unsaved={saveStatus === "failed"} />
      </NavBar>
      <Box component="main" flex="auto" p="md" pt={{ base: safeArea.topWithPadding, sm: "md" }}>
        <Container>
          {isEditing && saveStatus && <SaveStatus status={saveStatus} />}
          {reopening ? <Loader aria-label={t("common.loading")} /> : <Outlet />}
          <Text size="xs" c="dimmed" ta="center" mt="xl">
            {t("app.disclaimer")}
          </Text>
        </Container>
      </Box>
      <ScrollRestoration />
    </Flex>
  );
}

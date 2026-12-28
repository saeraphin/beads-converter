import { Box, Container, Flex, Loader, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Outlet, ScrollRestoration, useLocation } from "react-router";
import { FinishDefs } from "../components/FinishDefs";
import { NavBar } from "../components/NavBar";
import { SaveStatus } from "../components/SaveStatus";
import { UpdatePrompt } from "../components/UpdatePrompt";
import { checkForUpdates } from "../platform/updateCheck";
import { useCreationsStore } from "../store/creationsStore";
import { usePatternStore } from "../store/patternStore";
import print from "../theme/print.module.css";
import { safeArea, sizes } from "../theme/tokens";
import { paths } from "./paths";

const PATTERN_PATHS: readonly string[] = [paths.adjust, paths.draw, paths.colors, paths.print];

export function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const isEditing = PATTERN_PATHS.includes(pathname);

  const flush = useCreationsStore((state) => state.flush);
  const unsaved = useCreationsStore((state) => state.unsaved > 0);
  const saveStatus = useCreationsStore((state) => state.saveStatus);
  const adjustLocked = usePatternStore((state) => state.source?.edited ?? false);
  // After a reload, the open pattern comes back from the creations
  const reopening = useCreationsStore((state) => state.status === "loading") && isEditing;

  return (
    // Same change of direction as in NavBar: it comes last on phones, first elsewhere
    <Flex
      direction={{ base: "column-reverse", sm: "column" }}
      mih={sizes.page}
      className={print.plain}
    >
      <NavBar adjustLocked={adjustLocked}>
        <UpdatePrompt beforeReload={flush} onRegistered={checkForUpdates} unsaved={unsaved} />
      </NavBar>
      <Box
        component="main"
        className={print.plain}
        flex="auto"
        p="md"
        pt={{ base: safeArea.topWithPadding, sm: "md" }}
      >
        <Container>
          {isEditing && (
            <Box className={print.hidden}>
              <SaveStatus status={saveStatus} />
            </Box>
          )}
          {reopening ? <Loader aria-label={t("common.loading")} /> : <Outlet />}
          <Text className={print.hidden} size="xs" c="dimmed" ta="center" mt="xl">
            {t("app.disclaimer")}
          </Text>
        </Container>
      </Box>
      {/* Not hidden with CSS: browsers would then ignore the definitions */}
      <Box component="svg" pos="absolute" w={0} h={0} aria-hidden>
        <FinishDefs />
      </Box>
      <ScrollRestoration />
    </Flex>
  );
}

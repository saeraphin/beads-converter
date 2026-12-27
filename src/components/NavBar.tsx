import { Box, Container, Divider, Flex } from "@mantine/core";
import {
  IconAdjustmentsHorizontal,
  IconHome,
  IconLibraryPhoto,
  IconPalette,
  IconPencil,
  IconPrinter,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import { paths } from "../app/paths";
import print from "../theme/print.module.css";
import { safeArea } from "../theme/tokens";
import { BeadsIcon } from "./BeadsIcon";
import { FloatingArea } from "./FloatingArea";
import classes from "./NavBar.module.css";
import { NavLinks } from "./NavLinks";

const STEPS = [
  { path: paths.adjust, label: "nav.adjust", icon: IconAdjustmentsHorizontal },
  { path: paths.draw, label: "nav.draw", icon: BeadsIcon },
  { path: paths.colors, label: "nav.colors", icon: IconPalette },
  { path: paths.print, label: "nav.print", icon: IconPrinter },
] as const;

interface NavBarProps {
  /** True when the drawing has edits that new image settings would lose. */
  adjustLocked: boolean;
  /** Message on the page side of the bar. */
  children?: ReactNode;
}

/**
 * Main navigation, with the pattern steps while editing.
 * Sticks to the bottom on phones and to the top elsewhere: only the direction of
 * the columns changes, so its content is written once, from the screen edge inwards.
 */
export function NavBar({ adjustLocked, children }: NavBarProps) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const step = STEPS.find(({ path }) => path === pathname);

  // The Edit tab goes back to the last visited step
  const [lastStep, setLastStep] = useState<string>(paths.draw);
  if (step && step.path !== lastStep) setLastStep(step.path);

  const isPage = (path: string) => (path === pathname ? "page" : false);

  return (
    <Flex
      component="header"
      className={`${classes.bar} ${print.hidden}`}
      direction={{ base: "column-reverse", sm: "column" }}
      pos="sticky"
      top={{ base: "auto", sm: 0 }}
      bottom={{ base: 0, sm: "auto" }}
      pt={{ base: 0, sm: safeArea.top }}
      pb={{ base: safeArea.bottom, sm: 0 }}
    >
      <Box className={classes.below} hiddenFrom="sm" />
      <Container>
        <NavLinks
          label={t("nav.main")}
          items={[
            { to: paths.home, label: t("nav.home"), icon: IconHome, active: isPage(paths.home) },
            {
              to: step?.path ?? lastStep,
              label: t("nav.edit"),
              icon: IconPencil,
              active: step ? "section" : false,
            },
            {
              to: paths.creations,
              label: t("nav.creations"),
              icon: IconLibraryPhoto,
              active: isPage(paths.creations),
            },
          ]}
        />
      </Container>
      <Divider />
      {step && (
        <>
          <Container>
            <NavLinks
              label={t("nav.steps")}
              items={STEPS.map(({ path, label, icon }) => ({
                to: path,
                label: t(label),
                icon,
                active: isPage(path),
                lockedLabel: adjustLocked && path === paths.adjust ? t("nav.locked") : undefined,
              }))}
            />
          </Container>
          <Divider />
        </>
      )}
      {children}
      <FloatingArea />
    </Flex>
  );
}

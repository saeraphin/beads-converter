import { Flex, Group, Text, UnstyledButton } from "@mantine/core";
import { IconLock } from "@tabler/icons-react";
import type { ComponentType } from "react";
import { Link } from "react-router";
import { sizes } from "../theme/tokens";
import classes from "./NavLinks.module.css";

export interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<{ size?: string | number }>;
  /** "section": the current page is one of those behind the link. */
  active: "page" | "section" | false;
  /** Shows a padlock with this text for screen readers. The link still works. */
  lockedLabel?: string;
}

/** Links sharing the full width. Texts go below the icons on phones, beside them elsewhere. */
export function NavLinks({ label, items }: { label: string; items: readonly NavItem[] }) {
  return (
    <Group component="nav" aria-label={label} className={classes.links} gap="xs" grow wrap="nowrap">
      {items.map(({ to, label: text, icon: Icon, active, lockedLabel }) => (
        <UnstyledButton
          key={text}
          component={Link}
          to={to}
          className={classes.link}
          data-active={active || undefined}
          aria-current={active === "section" ? "true" : active || undefined}
        >
          <Flex
            direction={{ base: "column", sm: "row" }}
            align="center"
            justify="center"
            columnGap="xs"
          >
            <Icon size={sizes.navIcon} />
            <Group gap={0} wrap="nowrap">
              <Text fz={{ base: sizes.navText, sm: "sm" }} fw="medium">
                {text}
              </Text>
              {lockedLabel && (
                <IconLock size={sizes.inlineIcon} role="img" aria-label={lockedLabel} />
              )}
            </Group>
          </Flex>
        </UnstyledButton>
      ))}
    </Group>
  );
}

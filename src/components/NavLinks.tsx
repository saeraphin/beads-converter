import { Flex, Group, Text, UnstyledButton } from "@mantine/core";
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
}

/** Links sharing the full width. Texts go below the icons on phones, beside them elsewhere. */
export function NavLinks({ label, items }: { label: string; items: readonly NavItem[] }) {
  return (
    <Group component="nav" aria-label={label} className={classes.links} gap="xs" grow wrap="nowrap">
      {items.map(({ to, label: text, icon: Icon, active }) => (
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
            <Text fz={{ base: "xs", sm: "sm" }} fw="medium">
              {text}
            </Text>
          </Flex>
        </UnstyledButton>
      ))}
    </Group>
  );
}

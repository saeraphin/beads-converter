import { Button, Group } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { paths } from "../app/paths";

export type NavKey = keyof typeof paths;

interface NavLinksProps {
  items: readonly NavKey[];
  /** Share the full width equally between links. */
  grow?: boolean;
}

export function NavLinks({ items, grow }: NavLinksProps) {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  return (
    <Group gap="xs" grow={grow} wrap="nowrap">
      {items.map((item) => {
        const active = pathname === paths[item];
        return (
          <Button
            key={item}
            component={Link}
            to={paths[item]}
            variant={active ? "light" : "subtle"}
            aria-current={active ? "page" : undefined}
          >
            {t(`nav.${item}`)}
          </Button>
        );
      })}
    </Group>
  );
}

import { ActionIcon, Popover, Portal } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPalette } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { readableTextTone } from "../domain/color";
import { sizes } from "../theme/tokens";
import classes from "./ColorMenu.module.css";
import { ColorPalette, type ColorPaletteProps } from "./ColorPalette";
import { FLOATING_AREA_ID } from "./FloatingArea";
import { useColorName } from "./useColorName";

interface FitOptions {
  availableHeight: number;
  elements: { floating: HTMLElement };
}

/** The menu scrolls when the screen is too small for it. */
function fitHeight({ availableHeight, elements }: FitOptions) {
  elements.floating.style.maxHeight = `${availableHeight}px`;
}

/** Floating button in the current color, which opens the palette. For phones. */
export function ColorMenu(props: ColorPaletteProps) {
  const { t } = useTranslation();
  const nameOf = useColorName();
  const [opened, { toggle, close }] = useDisclosure(false);
  const { color } = props;

  return (
    <Portal target={`#${FLOATING_AREA_ID}`}>
      {/* The overlay keeps a tap meant to close the menu from drawing a bead */}
      <Popover
        opened={opened}
        onDismiss={close}
        position="top-end"
        width={sizes.colorMenu}
        shadow="md"
        middlewares={{ shift: true, size: { apply: fitHeight } }}
        trapFocus
        withOverlay
        overlayProps={{ backgroundOpacity: 0 }}
      >
        <Popover.Target>
          <ActionIcon
            size={sizes.floatingButton}
            radius="xl"
            variant="default"
            bg={color}
            c={readableTextTone(color)}
            className={classes.button}
            aria-label={t("draw.openPalette", { name: nameOf(color) })}
            onClick={toggle}
          >
            <IconPalette />
          </ActionIcon>
        </Popover.Target>
        <Popover.Dropdown className={classes.menu}>
          <ColorPalette {...props} onChosen={close} />
        </Popover.Dropdown>
      </Popover>
    </Portal>
  );
}

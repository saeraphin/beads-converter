import { ActionIcon } from "@mantine/core";
import type { Icon } from "@tabler/icons-react";

interface ToolButtonProps {
  label: string;
  icon: Icon;
  disabled: boolean;
  onClick: () => void;
}

/** Icon button of the editor, as tall as a field. */
export function ToolButton({ label, icon: ButtonIcon, disabled, onClick }: ToolButtonProps) {
  return (
    <ActionIcon
      variant="default"
      size="input-md"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <ButtonIcon />
    </ActionIcon>
  );
}

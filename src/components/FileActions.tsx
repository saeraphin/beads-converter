import { Button, Group } from "@mantine/core";

/** A file that the browser can download, or share when `canShare` is true. */
export interface ReadyFile {
  file: File;
  url: string;
  canShare: boolean;
}

interface FileActionsProps {
  file: ReadyFile;
  shareLabel: string;
  downloadLabel: string;
  onShare: () => void;
}

/** Shares a file where possible, mostly on phones, and always offers to download it. */
export function FileActions({ file, shareLabel, downloadLabel, onShare }: FileActionsProps) {
  return (
    <Group>
      {file.canShare && <Button onClick={onShare}>{shareLabel}</Button>}
      <Button
        component="a"
        href={file.url}
        download={file.file.name}
        variant={file.canShare ? "default" : "filled"}
      >
        {downloadLabel}
      </Button>
    </Group>
  );
}

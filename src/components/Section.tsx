import { Stack, Title } from "@mantine/core";
import type { ReactNode } from "react";

/** Titled part of a screen. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack component="section">
      <Title order={2} size="h3">
        {title}
      </Title>
      {children}
    </Stack>
  );
}

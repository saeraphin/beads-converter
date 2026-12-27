import { SimpleGrid, type SimpleGridProps } from "@mantine/core";
import type { ReactNode } from "react";
import classes from "./PlainList.module.css";

interface PlainListProps {
  cols: SimpleGridProps["cols"];
  /** `li` elements. */
  children: ReactNode;
}

/** List without bullets, in columns. */
export function PlainList({ cols, children }: PlainListProps) {
  return (
    <SimpleGrid component="ul" cols={cols} className={classes.list}>
      {children}
    </SimpleGrid>
  );
}

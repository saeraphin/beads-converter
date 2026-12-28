import { Button, type SimpleGridProps } from "@mantine/core";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { PlainList } from "./PlainList";

interface PagedListProps<Item> {
  items: readonly Item[];
  /** Number of items shown at first, then added by the button. */
  pageSize: number;
  cols: SimpleGridProps["cols"];
  /** Returns a `li` element with a key. */
  renderItem: (item: Item) => ReactNode;
}

/** `PlainList` that shows its first items, and more on request. */
export function PagedList<Item>({ items, pageSize, cols, renderItem }: PagedListProps<Item>) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(pageSize);
  const hidden = Math.max(0, items.length - visible);

  return (
    <>
      <PlainList cols={cols}>{items.slice(0, visible).map(renderItem)}</PlainList>
      {hidden > 0 && (
        <Button variant="default" onClick={() => setVisible(visible + pageSize)}>
          {t("common.showMore", { count: hidden })}
        </Button>
      )}
    </>
  );
}

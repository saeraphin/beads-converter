import { expect, it } from "vitest";
import { EMPTY_HISTORY, redo, remember, undo, type History } from "./history";

it("goes back and forth", () => {
  const history = remember(remember(EMPTY_HISTORY as History<string>, "a"), "b");
  const back = undo(history, "c")!;
  expect(back.present).toBe("b");
  const further = undo(back.history, back.present)!;
  expect(further.present).toBe("a");
  expect(undo(further.history, "a")).toBeNull();
  const forth = redo(further.history, further.present)!;
  expect(forth.present).toBe("b");
  expect(redo(forth.history, "b")?.present).toBe("c");
});

it("forgets undone changes after a new one, and the oldest beyond the limit", () => {
  const back = undo(remember(EMPTY_HISTORY as History<number>, 0), 1)!;
  expect(redo(remember(back.history, back.present), 2)).toBeNull();

  let history: History<number> = EMPTY_HISTORY;
  for (let step = 0; step < 150; step++) history = remember(history, step);
  expect(history.past).toHaveLength(100);
  expect(history.past[0]).toBe(50);
});

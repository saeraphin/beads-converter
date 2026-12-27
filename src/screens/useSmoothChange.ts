import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Shows a value that follows the finger at once, and applies it as soon as the finger leaves
 * enough time: the wait is as long as the last change took. Quick changes stay live, and
 * slow ones, on many boards or an old phone, come when the finger pauses.
 */
export function useSmoothChange<Value>(
  applied: Value | undefined,
  apply: (value: Value) => void,
): [Value | undefined, (value: Value) => void] {
  const [draft, setDraft] = useState<{ value: Value } | null>(null);
  const pending = useRef<{ timer: ReturnType<typeof setTimeout>; run: () => void } | null>(null);
  const lastDurationMs = useRef(0);

  const change = useCallback(
    (value: Value) => {
      if (pending.current) clearTimeout(pending.current.timer);
      const run = () => {
        pending.current = null;
        const start = performance.now();
        apply(value);
        lastDurationMs.current = performance.now() - start;
        setDraft(null);
      };
      setDraft({ value });
      pending.current = { timer: setTimeout(run, lastDurationMs.current), run };
    },
    [apply],
  );

  // Leaving the screen does not lose the last change
  useEffect(
    () => () => {
      if (!pending.current) return;
      clearTimeout(pending.current.timer);
      pending.current.run();
    },
    [],
  );

  return [draft ? draft.value : applied, change];
}

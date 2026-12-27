/** Steps that can be undone, to bound the memory in use. */
const MAX_STEPS = 100;

/** Earlier and undone states around the present one, which is kept elsewhere. */
export interface History<State> {
  /** Oldest first. */
  past: readonly State[];
  /** Next to redo first. */
  future: readonly State[];
}

export const EMPTY_HISTORY: History<never> = { past: [], future: [] };

/** Call before a change, with the state that it replaces. */
export function remember<State>(history: History<State>, present: State): History<State> {
  return { past: [...history.past, present].slice(-MAX_STEPS), future: [] };
}

interface Travel<State> {
  history: History<State>;
  present: State;
}

/** null when there is nothing to undo. */
export function undo<State>(history: History<State>, present: State): Travel<State> | null {
  const previous = history.past.at(-1);
  if (previous === undefined) return null;
  return {
    present: previous,
    history: { past: history.past.slice(0, -1), future: [present, ...history.future] },
  };
}

/** null when there is nothing to redo. */
export function redo<State>(history: History<State>, present: State): Travel<State> | null {
  const [next, ...future] = history.future;
  if (next === undefined) return null;
  return { present: next, history: { past: [...history.past, present], future } };
}

import { useEffect, useEffectEvent, useState } from "react";

const TEXT_FIELDS = "input:not([type=radio]), textarea, [contenteditable]";

/** True while Space is held, unless the user is typing. `enabled` is read when it is pressed. */
export function useSpaceHeld(enabled: () => boolean): boolean {
  const [held, setHeld] = useState(false);
  const isEnabled = useEffectEvent(enabled);

  useEffect(() => {
    let active = false;
    const release = () => {
      active = false;
      setHeld(false);
    };
    const press = (event: KeyboardEvent) => {
      const isTyping = event.target instanceof Element && event.target.matches(TEXT_FIELDS);
      if (event.code !== "Space" || isTyping || !(active || isEnabled())) return;
      // Would scroll the page, or press the focused button
      event.preventDefault();
      active = true;
      setHeld(true);
    };
    const lift = (event: KeyboardEvent) => {
      if (event.code !== "Space" || !active) return;
      event.preventDefault();
      release();
    };
    const events = new AbortController();
    const { signal } = events;
    window.addEventListener("keydown", press, { signal });
    window.addEventListener("keyup", lift, { signal });
    window.addEventListener("blur", release, { signal });
    return () => events.abort();
  }, []);

  return held;
}

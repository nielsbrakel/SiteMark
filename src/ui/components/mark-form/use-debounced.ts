import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';

/** How long autosave waits after the last keystroke or slider move (REQ-OPT-006). */
const AUTOSAVE_MS = 500;

export type Debounced = {
  /** Runs the action once no call came for `delayMs`. */
  readonly schedule: () => void;
  /** Runs the action now (e.g. on blur) and drops a scheduled run. */
  readonly flush: () => void;
};

/**
 * Debounces `action` for autosave (REQ-OPT-006). A scheduled run calls the latest `action`, so it
 * sees the state of the render after the last change. Unmounting runs it at once, so a change made
 * just before its editor closes is still saved.
 */
export function useDebounced(action: () => void, delayMs = AUTOSAVE_MS): Debounced {
  const latest = useRef(action);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useLayoutEffect(() => {
    latest.current = action;
  });
  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
  }, []);
  const run = useCallback(() => {
    cancel();
    latest.current();
  }, [cancel]);
  useEffect(
    () => () => {
      if (timer.current !== undefined) run();
    },
    [run],
  );
  return useMemo(
    () => ({
      schedule: () => {
        cancel();
        timer.current = setTimeout(run, delayMs);
      },
      flush: run,
    }),
    [cancel, run, delayMs],
  );
}

// The idle time-out (FR-009, NFR-SEC-A09; decided CHK015 option A).
// The time is measured from the last click, key press or call to the backend. Only the web app ends the session:
// the backend holds no session.
import { useCallback, useEffect, useRef } from "react";

const minuteInMilliseconds = 60_000;

export interface SessionTimeoutOptions {
  timeoutMinutes: number;
  onTimeout: () => void;
}

/** Calls `onTimeout` once after `timeoutMinutes` with no user action. Returns the way to record a call to the backend. */
export function useSessionTimeout({ timeoutMinutes, onTimeout }: SessionTimeoutOptions): { recordBackendCall: () => void } {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The latest callback, so a new function each render does not restart the timer.
  const latestOnTimeout = useRef(onTimeout);
  latestOnTimeout.current = onTimeout;

  const restart = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => latestOnTimeout.current(), timeoutMinutes * minuteInMilliseconds);
  }, [timeoutMinutes]);

  useEffect(() => {
    restart();
    document.addEventListener("click", restart);
    document.addEventListener("keydown", restart);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener("click", restart);
      document.removeEventListener("keydown", restart);
    };
  }, [restart]);

  return { recordBackendCall: restart };
}

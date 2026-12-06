// The Ask pane's open-or-closed state, held in memory above the page area (F-028 FR-001, FR-008, FR-009; NFR-ARC-01; ADR-F028-03).
// Moving to another page does not close the pane or lose its exchanges, because this provider sits above the page.
// Closing, signing out and ending the session reset it: the request in flight is aborted and the exchanges are gone
// (`resetAskPane`, DEC-F028-05). The exchanges and suggestions are held by `useAskSession`, in the pane's own code, so
// this file stays small: it is part of the first page load (F-010 NFR-PERF-02). Nothing is written to browser storage.
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import type { AskClient } from "./api/ask-client";
// Re-exported so a component such as the shell can name the client's type without importing an `api` module.
export type { AskClient } from "./api/ask-client";

export interface AskPane {
  isOpen: boolean;
  /** The client the open pane asks through. */
  client: AskClient;
  /** Opens the pane. `opener` gets focus back when the pane closes. */
  openPane: (opener?: HTMLElement | null) => void;
  /** Closes the pane and clears it. */
  closePane: () => void;
  /** Aborts the request in flight and empties the pane, leaving it as it is (open or closed). Sign-out calls this first. */
  resetAskPane: () => void;
  /** The open pane gives its own reset here, and takes it back when it closes. Only the pane's session calls this. */
  setSessionReset: (reset: (() => void) | undefined) => void;
  /** The control that opened the pane, for returning focus. */
  opener: React.MutableRefObject<HTMLElement | null>;
}

const AskPaneContext = createContext<AskPane | undefined>(undefined);

export function AskPaneProvider({ client, children }: { client: AskClient; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const sessionReset = useRef<(() => void) | undefined>(undefined);

  const setSessionReset = useCallback((reset: (() => void) | undefined) => { sessionReset.current = reset; }, []);

  const openPane = useCallback((from?: HTMLElement | null) => {
    opener.current = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setOpen(true);
  }, []);

  // With the pane never opened there is nothing held, so there is nothing to reset.
  const resetAskPane = useCallback(() => sessionReset.current?.(), []);

  const closePane = useCallback(() => {
    resetAskPane();
    setOpen(false);
  }, [resetAskPane]);

  const value = useMemo<AskPane>(
    () => ({ isOpen, client, openPane, closePane, resetAskPane, setSessionReset, opener }),
    [isOpen, client, openPane, closePane, resetAskPane, setSessionReset],
  );
  return <AskPaneContext.Provider value={value}>{children}</AskPaneContext.Provider>;
}

/** The pane's state. Throws outside a provider, so a screen cannot silently have none. */
export function useAskPane(): AskPane {
  const pane = useContext(AskPaneContext);
  if (!pane) throw new Error("useAskPane needs an AskPaneProvider above it.");
  return pane;
}

/** The pane's state, or undefined where there is none (the header in a test with no pane keeps its reserved place). */
export function useOptionalAskPane(): AskPane | undefined {
  return useContext(AskPaneContext);
}

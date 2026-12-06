// The Ask pane's state, held in memory above the page area (F-028 FR-001, FR-008, FR-009; NFR-ARC-01; ADR-F028-03).
// The pane is open or closed, and while it is open it holds the exchanges. Moving to another page does not close it
// or lose its exchanges, because this provider sits above the page. Closing, signing out and ending the session
// reset it: the request in flight is aborted and the exchanges are gone (`resetAskPane`, DEC-F028-05).
// Nothing is written to any browser storage, address or log.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AskClient } from "./api/ask-client";
// Re-exported so a component such as the shell can name the client's type without importing an `api` module.
export type { AskClient } from "./api/ask-client";
import { useAskQuestion, type AskQuestionState } from "./hooks/useAskQuestion";

export interface AskPane extends AskQuestionState {
  isOpen: boolean;
  /** The suggested questions; empty until read, and when the setting is unreadable. */
  suggestions: readonly string[];
  /** Opens the pane. `opener` gets focus back when the pane closes. */
  openPane: (opener?: HTMLElement | null) => void;
  /** Closes the pane and clears it. */
  closePane: () => void;
  /** Aborts the request in flight and empties the pane, leaving it as it is (open or closed). Sign-out calls this first. */
  resetAskPane: () => void;
  /** The control that opened the pane, for returning focus. */
  opener: React.MutableRefObject<HTMLElement | null>;
}

const AskPaneContext = createContext<AskPane | undefined>(undefined);

export function AskPaneProvider({ client, children }: { client: AskClient; children: ReactNode }) {
  const questions = useAskQuestion(client);
  const [isOpen, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<readonly string[]>([]);
  const opener = useRef<HTMLElement | null>(null);
  const loadingSuggestions = useRef<AbortController | undefined>(undefined);
  const { reset } = questions;

  // The suggestions are read each time the pane opens, as the signed-in user, and never kept after it closes.
  useEffect(() => {
    if (!isOpen) return undefined;
    const controller = new AbortController();
    loadingSuggestions.current = controller;
    client.getSuggestedQuestions(controller.signal).then(
      (found) => { if (!controller.signal.aborted) setSuggestions(found); },
      () => undefined, // A cancel or a failure leaves the list empty: the person can still ask.
    );
    return () => controller.abort();
  }, [isOpen, client]);

  const openPane = useCallback((from?: HTMLElement | null) => {
    opener.current = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setOpen(true);
  }, []);

  const resetAskPane = useCallback(() => {
    reset();
    setSuggestions([]);
  }, [reset]);

  const closePane = useCallback(() => {
    resetAskPane();
    setOpen(false);
  }, [resetAskPane]);

  const value = useMemo<AskPane>(
    () => ({ ...questions, isOpen, suggestions, openPane, closePane, resetAskPane, opener }),
    [questions, isOpen, suggestions, openPane, closePane, resetAskPane],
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

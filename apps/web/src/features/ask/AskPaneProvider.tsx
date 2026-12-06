// The Ask pane's open-or-closed state, held in memory above the page area (F-028 FR-001, FR-008, FR-009; NFR-ARC-01; ADR-F028-03).
// Moving to another page does not close the pane or lose its exchanges, because this provider sits above the page.
// Closing, signing out and ending the session reset it: the request in flight is aborted and the exchanges are gone
// (`resetAskPane`, DEC-F028-05). The exchanges and suggestions are held by `useAskSession`, in the pane's own code, so
// this file stays small: it is part of the first page load (F-010 NFR-PERF-02). Nothing is written to browser storage.
import { createContext, useContext, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import type { BffClient } from "../../shared/api/bff-client";

/** The shared backend client with its `send`, which the pane's Ask client is built over when the pane first opens. */
export type AskBff = BffClient & Required<Pick<BffClient, "send">>;

export interface AskPane {
  isOpen: boolean;
  /** The backend client the open pane asks through (only the pane's code turns it into an Ask client). */
  bff: AskBff;
  /** Opens the pane. `opener` is the control that gets focus back when the pane closes (the Ask button names itself). */
  openPane: (opener: HTMLElement | null) => void;
  /** Closes the pane and clears it. */
  closePane: () => void;
  /** Aborts the request in flight and empties the pane, leaving it as it is (open or closed). Sign-out calls this first. */
  resetAskPane: () => void;
  /** The open pane puts its own reset here, and takes it back when it closes. Only the pane's session writes to this. */
  sessionReset: MutableRefObject<(() => void) | undefined>;
  /** The control that opened the pane, for returning focus. */
  opener: MutableRefObject<HTMLElement | null>;
}

const AskPaneContext = createContext<AskPane | undefined>(undefined);

export function AskPaneProvider({ bff, children }: { bff: AskBff; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const sessionReset = useRef<(() => void) | undefined>(undefined);

  // Plain functions, not memoised, to keep this first-load file small. The pane's effects depend only on the two refs,
  // which never change; with the pane never opened there is nothing held, so nothing to reset.
  const resetAskPane = () => sessionReset.current?.();
  const value: AskPane = {
    isOpen, bff, opener, sessionReset, resetAskPane,
    openPane: (from) => { opener.current = from; setOpen(true); },
    closePane: () => { resetAskPane(); setOpen(false); },
  };
  return <AskPaneContext.Provider value={value}>{children}</AskPaneContext.Provider>;
}

/** The pane's state, or undefined where there is none (the header in a test with no pane keeps its reserved place). */
export function useOptionalAskPane(): AskPane | undefined {
  return useContext(AskPaneContext);
}

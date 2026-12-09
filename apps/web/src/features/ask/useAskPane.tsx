// The pane's own way to read its state (F-028). It is a separate file from the provider so that it stays out of the first
// page load: the header's button reads the state with `useOptionalAskPane`, and only the pane, which loads when it is
// first opened, needs this version that refuses to run without a provider (F-010 NFR-PERF-02).
import { useOptionalAskPane, type AskPane } from "./AskPaneProvider";

/** The pane's state. Throws outside a provider, so a screen cannot silently have none. */
export function useAskPane(): AskPane {
  const pane = useOptionalAskPane();
  if (!pane) throw new Error("useAskPane needs an AskPaneProvider above it.");
  return pane;
}

// What the open Ask pane holds: the exchanges, the question in flight and the suggested questions (F-028 FR-001, FR-008,
// FR-009; NFR-ARC-01). It lives in the pane's own code, which the browser loads only when the pane is first opened, so
// the first page load does not carry it (F-010 NFR-PERF-02). The provider keeps only open or closed.
//
// The pane is on screen only while it is open, so closing it ends this hook and everything it held is gone. For sign-out,
// which must empty the pane without waiting for it to close, the hook hands the provider its `reset`.
import { useEffect, useMemo, useState } from "react";
import { createAskClient } from "../api/ask-client";
import { useAskPane } from "../useAskPane";
import { useAskQuestion, type AskQuestionState } from "./useAskQuestion";

export interface AskSession extends AskQuestionState {
  /** The suggested questions; empty until read, and when the setting is unreadable. */
  suggestions: readonly string[];
}

export function useAskSession(): AskSession {
  const { bff, isOpen, sessionReset } = useAskPane();
  // The Ask client is made here, in the pane's own code, so the first page load carries none of it (F-010 NFR-PERF-02).
  const client = useMemo(() => createAskClient(bff), [bff]);
  const questions = useAskQuestion(client);
  const [suggestions, setSuggestions] = useState<readonly string[]>([]);
  const { reset } = questions;

  // Sign-out reaches the open pane through the provider: abort the request in flight, empty the pane and its suggestions.
  useEffect(() => {
    sessionReset.current = () => { reset(); setSuggestions([]); };
    return () => { sessionReset.current = undefined; };
  }, [reset, sessionReset]);

  // The suggestions are read each time the pane opens, as the signed-in user, and never kept after it closes.
  useEffect(() => {
    if (!isOpen) return undefined;
    const controller = new AbortController();
    client.getSuggestedQuestions(controller.signal).then(
      (found) => { if (!controller.signal.aborted) setSuggestions(found); },
      () => undefined, // A cancel or a failure leaves the list empty: the person can still ask.
    );
    return () => controller.abort();
  }, [isOpen, client]);

  return { ...questions, suggestions };
}

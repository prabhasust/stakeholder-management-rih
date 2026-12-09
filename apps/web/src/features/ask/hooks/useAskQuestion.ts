// Asking one question at a time and keeping the exchanges in memory only (F-028 FR-002, FR-008, FR-009; NFR-ARC-01).
// Nothing here writes to localStorage, sessionStorage, IndexedDB, a cookie, the address or a log. The exchanges live in
// this component's state, so a reload, a sign-out or `reset` leaves nothing behind (DEC-F028-05).
//
// A reply that arrives after `reset` belongs to a session that has ended: it is dropped, and the request in flight
// is aborted so the browser does not even finish it (T-MEM-02).
import { useCallback, useEffect, useRef, useState } from "react";
import type { AskClient } from "../api/ask-client";
import { QUESTION_LIMIT } from "../ask-limits";
import type { MessageId } from "../ask-messages";
import { paneReplyOf, type PaneReply } from "../pane-reply";

export interface Exchange {
  id: number;
  question: string;
  /** Undefined while the question is being answered. */
  reply?: PaneReply;
  /** The id the request carried; the reply's `requestId` equals it. Kept so a person can quote it. */
  requestId?: string;
}

export interface AskQuestionState {
  exchanges: readonly Exchange[];
  working: boolean;
  /** The pane's own check of the question box, shown beside it. Cleared by the next valid ask. */
  inputMessage?: MessageId;
  /** Asks one question. Returns true when it was sent. */
  ask: (rawQuestion: string) => Promise<boolean>;
  /** Aborts the request in flight, empties the exchanges and ends this session. */
  reset: () => void;
  clearInputMessage: () => void;
}

export function useAskQuestion(client: AskClient): AskQuestionState {
  const [exchanges, setExchanges] = useState<readonly Exchange[]>([]);
  const [inputMessage, setInputMessage] = useState<MessageId | undefined>();
  const [working, setWorking] = useState(false);
  // The session number rises on every reset; a reply made for an older one is dropped.
  const session = useRef(0);
  const nextId = useRef(1);
  const inFlight = useRef<AbortController | undefined>(undefined);

  const reset = useCallback(() => {
    inFlight.current?.abort();
    inFlight.current = undefined;
    session.current += 1;
    setExchanges([]);
    setWorking(false);
    setInputMessage(undefined);
  }, []);

  // Leaving the screen ends the session too, so nothing arrives into a page that is gone.
  useEffect(() => reset, [reset]);

  const ask = useCallback(async (rawQuestion: string): Promise<boolean> => {
    const question = rawQuestion.trim();
    if (inFlight.current) { setInputMessage("MSG-ONE-AT-A-TIME"); return false; }
    if (question === "") { setInputMessage("MSG-QUESTION-EMPTY"); return false; }
    if (question.length > QUESTION_LIMIT) { setInputMessage("MSG-QUESTION-LENGTH"); return false; }

    const mine = session.current;
    const id = nextId.current++;
    const controller = new AbortController();
    inFlight.current = controller;
    setInputMessage(undefined);
    setWorking(true);
    setExchanges((earlier) => [...earlier, { id, question }]);
    try {
      const result = await client.askQuestion(question, controller.signal);
      if (session.current !== mine) return true;
      const reply = paneReplyOf(result);
      setExchanges((earlier) => earlier.map((exchange) => (exchange.id === id ? { ...exchange, reply, requestId: result.requestId } : exchange)));
    } catch (error) {
      // A cancel (reset or close) is not a failure; anything else is shown as a hub that could not finish.
      if (session.current !== mine || (error instanceof DOMException && error.name === "AbortError")) return true;
      setExchanges((earlier) => earlier.map((exchange) => (exchange.id === id ? { ...exchange, reply: { kind: "message", messageId: "MSG-HUB-UNAVAILABLE" } } : exchange)));
    } finally {
      if (session.current === mine) {
        inFlight.current = undefined;
        setWorking(false);
      }
    }
    return true;
  }, [client]);

  return { exchanges, working, inputMessage, ask, reset, clearInputMessage: () => setInputMessage(undefined) };
}

// F-035 T065 (FR-019, FR-025, NFR-UX-10; contracts/activity-screens-ui.md UI-03 item 6, UI-07 M-06): the Noted control of a feed item. A
// click asks the backend and changes the control only after the backend says it is saved. If the save fails the control returns to
// its earlier state and says why (M-06), so a mark is never shown as made when it was not. It is offered only when the item says the
// caller `mayNote` it (never on the caller's own change).
import { useEffect, useRef, useState } from "react";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import { NotedToggle } from "../../shared/feed/NotedToggle";
import type { FeedItem, MarkResult } from "./activity-client";
import { useActivityClient } from "./activity-session";

interface NotedActionProps {
  item: FeedItem;
  /** Told when the saved state changes, so "Noted by" and the item agree. */
  onSaved?: (result: MarkResult) => void;
}

export function NotedAction({ item, onSaved }: NotedActionProps) {
  const client = useActivityClient();
  const [noted, setNoted] = useState(item.myMark !== null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<ProblemKind | undefined>();
  const alive = useRef(true);
  // Set again on each run: React's development double run of an effect would otherwise leave it false for good.
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  async function toggle() {
    setBusy(true);
    setProblem(undefined);
    try {
      const saved = noted ? await client.removeNotedMark(item.itemKind, item.id) : await client.markNoted(item.itemKind, item.id);
      if (!alive.current) return;
      setNoted(saved.noted);
      onSaved?.(saved);
    } catch (failure) {
      // The earlier state stays; only the message is new.
      if (alive.current) setProblem(failure instanceof RecordsProblem ? failure.kind : "unavailable");
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  return (
    <>
      <NotedToggle noted={noted} busy={busy} onToggle={() => { void toggle(); }} />
      {problem !== undefined && <span role="alert" data-testid="noted-problem">{problemMessage(problem, "save").lines.join(" ")}</span>}
    </>
  );
}

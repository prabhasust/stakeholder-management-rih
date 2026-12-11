// The restore list (F-016 UI-05; FR-035, G2 condition 1): the removed interactions of one kind, for the holder of that kind's
// right, each with "Restore". The backend limits the list to the scope and level the user holds; a user who does not hold the
// right is refused, and is told who can do it (M-18). An empty list says there is nothing to restore (M-19). When the
// door says its list is not complete, the page says so and never "nothing to restore".
// A restore is one user action: one Idempotency-Key for each row, which a retry of the same click reuses.
import { useEffect, useRef, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { VISUALLY_HIDDEN } from "../../shared/components/visually-hidden";
import { formatDate } from "../../shared/format/date-time";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind, type WriteAction } from "../../shared/records/records-client";
import { ListExport } from "../migration/ListExport";
import type { Removal, RemovedInteraction } from "./interaction-client";
import { interactionSaveMessage, REMOVAL_WORDS } from "./interaction-messages";
import { useInteractionClient } from "./interaction-session";
import "../../shared/theme-components/theme-components.css";
import "./interactions.css";

type ListState =
  | { status: "loading" }
  | { status: "ready"; items: RemovedInteraction[]; nextCursor?: string; isComplete: boolean }
  | { status: "failed"; kind: ProblemKind };

/** @param removal which kind's list this is: soft-deleted (the S&E Lead's right) or archived (the Data Steward's) */
export function RemovedInteractionsPage({ removal }: { removal: Removal }) {
  const client = useInteractionClient();
  const [state, setState] = useState<ListState>({ status: "loading" });
  const [restoreLines, setRestoreLines] = useState<readonly string[]>([]);
  const [busyId, setBusyId] = useState<string | undefined>(undefined);
  const actions = useRef(new Map<string, WriteAction>());
  const [reads, setReads] = useState(0);

  useEffect(() => {
    let current = true;
    setState({ status: "loading" });
    client.listRemovedInteractions(removal, undefined).then(
      (page) => { if (current) setState({ status: "ready", items: page.items, nextCursor: page.nextCursor, isComplete: page.complete !== false }); },
      (failure: unknown) => { if (current) setState({ status: "failed", kind: failure instanceof RecordsProblem ? failure.kind : "unavailable" }); },
    );
    return () => { current = false; };
  }, [client, removal, reads]);

  async function showMore(cursor: string) {
    try {
      const page = await client.listRemovedInteractions(removal, cursor);
      setState((shown) => (shown.status === "ready"
        ? { status: "ready", items: [...shown.items, ...page.items], nextCursor: page.nextCursor, isComplete: shown.isComplete && page.complete !== false }
        : shown));
    } catch (failure) {
      setState({ status: "failed", kind: failure instanceof RecordsProblem ? failure.kind : "unavailable" });
    }
  }

  async function restore(item: RemovedInteraction) {
    const action = actions.current.get(item.id) ?? client.newWriteAction();
    actions.current.set(item.id, action);
    setBusyId(item.id);
    setRestoreLines([]);
    try {
      await client.restoreInteraction(action, item.id);
      actions.current.delete(item.id);
      setState((shown) => (shown.status === "ready" ? { ...shown, items: shown.items.filter((candidate) => candidate.id !== item.id) } : shown));
    } catch (failure) {
      if (!(failure instanceof RecordsProblem)) throw failure;
      setRestoreLines(failure.kind === "not_allowed" ? [REMOVAL_WORDS.notAllowed(REMOVAL_WORDS.roleWordOf[removal])] : interactionSaveMessage(failure).lines);
    } finally {
      setBusyId(undefined);
    }
  }

  // The shell's page title (`h1`) already shows these words, so this heading is for screen readers moving by heading.
  // The size is the theme's, so the browser's own heading size is on the page nowhere, hidden or not.
  const title = <h2 style={{ ...VISUALLY_HIDDEN, fontSize: "var(--component-type-heading-size)" }}>{REMOVAL_WORDS.listTitleOf[removal]}</h2>;
  if (state.status === "loading") return <div>{title}<LoadingState /></div>;
  if (state.status === "failed") {
    if (state.kind === "not_allowed") return <div>{title}<div role="alert"><p>{REMOVAL_WORDS.notAllowed(REMOVAL_WORDS.roleWordOf[removal])}</p></div></div>;
    return <div>{title}<ErrorState message={problemMessage(state.kind, "read").lines.join(" ")} onTryAgain={() => setReads((count) => count + 1)} /></div>;
  }
  return (
    <div className="theme-card">
      {title}
      {/* F-033 CR-F033-04 B: the removed interactions of this kind (archived or soft-deleted), when the user may export them. */}
      <ListExport listId="removed-interactions" query={{ filters: { removal } }} />
      {restoreLines.length > 0 && <div role="alert">{restoreLines.map((line) => <p key={line}>{line}</p>)}</div>}
      {!state.isComplete && <p>{REMOVAL_WORDS.notAllShown}</p>}
      {state.items.length === 0 ? (
        state.isComplete && <p data-testid="empty-state">{REMOVAL_WORDS.nothingToRestore}</p>
      ) : (
        <ul data-testid="removed-interactions" className="interaction-list">
          {state.items.map((item) => (
            <li key={item.id} className="interaction-removed-row">
              <strong className="interaction-removed-title">{item.subject}</strong>
              <span>{formatDate(item.occurredAt)}</span>
              <span>{item.type.retired ? `${item.type.name} (retired)` : item.type.name}</span>
              <span className="interaction-removed-when">Removed on {formatDate(item.removedOn)}</span>
              <SecondaryButton label={REMOVAL_WORDS.restore} onClick={() => void restore(item)} disabled={busyId === item.id} />
            </li>
          ))}
        </ul>
      )}
      {state.nextCursor !== undefined && <SecondaryButton label="Show more" onClick={() => void showMore(state.nextCursor!)} />}
    </div>
  );
}

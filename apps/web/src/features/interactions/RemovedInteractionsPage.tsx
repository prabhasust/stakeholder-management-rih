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
import { RoleLens } from "../../shared/role-lens/RoleLens";
import { RoleLensBusy } from "../../shared/role-lens/RoleLensBusy";
import { RoleLensEmpty } from "../../shared/role-lens/RoleLensEmpty";
import { RoleLensSummary } from "../../shared/role-lens/RoleLensSummary";
import { isBusyProblem, lensQueryOf } from "../../shared/role-lens/role-lens-client";
import { useOptionalRoleLens } from "../../shared/role-lens/role-lens-session";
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
  // F-015: the session's role lens narrows this list too (FR-004); a new choice reads the list again from its start.
  const roleLens = useOptionalRoleLens();
  const lensKey = JSON.stringify(roleLens === undefined ? {} : lensQueryOf(roleLens.choice));
  const lensSet = lensKey !== "{}";
  const lens = lensSet ? (JSON.parse(lensKey) as { internalRole?: string; externalRole?: string }) : undefined;

  useEffect(() => {
    let current = true;
    setState({ status: "loading" });
    // The third argument is given only with a lens, so a read at "All contexts" is the read it always was.
    (lens === undefined ? client.listRemovedInteractions(removal, undefined) : client.listRemovedInteractions(removal, undefined, lens)).then(
      (page) => { if (current) setState({ status: "ready", items: page.items, nextCursor: page.nextCursor, isComplete: page.complete !== false }); },
      (failure: unknown) => { if (current) setState({ status: "failed", kind: failure instanceof RecordsProblem ? failure.kind : "unavailable" }); },
    );
    return () => { current = false; };
  // `lens` is rebuilt each render; `lensKey` stands for it.
  }, [client, removal, reads, lensKey]);

  async function showMore(cursor: string) {
    try {
      const page = lens === undefined ? await client.listRemovedInteractions(removal, cursor) : await client.listRemovedInteractions(removal, cursor, lens);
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
  const lensControls = roleLens === undefined ? null : <><RoleLens /><RoleLensSummary /></>;
  if (state.status === "loading") return <div>{title}{lensControls}<LoadingState /></div>;
  if (state.status === "failed") {
    if (state.kind === "not_allowed") return <div>{title}<div role="alert"><p>{REMOVAL_WORDS.notAllowed(REMOVAL_WORDS.roleWordOf[removal])}</p></div></div>;
    // The hub could not filter: W-10 and Try again, the choice kept (NFR-UX-09).
    if (lensSet && isBusyProblem(new RecordsProblem(state.kind))) return <div>{title}{lensControls}<RoleLensBusy onTryAgain={() => setReads((count) => count + 1)} /></div>;
    return <div>{title}<ErrorState message={problemMessage(state.kind, "read").lines.join(" ")} onTryAgain={() => setReads((count) => count + 1)} /></div>;
  }
  return (
    <div className="theme-card">
      {title}
      {/* F-033 CR-F033-04 B: the removed interactions of this kind (archived or soft-deleted), when the user may export them. */}
      <ListExport listId="removed-interactions" query={{ filters: { removal } }} />
      {lensControls}
      {restoreLines.length > 0 && <div role="alert">{restoreLines.map((line) => <p key={line}>{line}</p>)}</div>}
      {!state.isComplete && <p>{REMOVAL_WORDS.notAllShown}</p>}
      {state.items.length === 0 ? (
        state.isComplete && (lensSet && state.nextCursor === undefined ? <RoleLensEmpty /> : <p data-testid="empty-state">{REMOVAL_WORDS.nothingToRestore}</p>)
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

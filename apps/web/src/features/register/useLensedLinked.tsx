// The linked lists of a person or organisation page under the session's role lens (F-015 FR-004, FR-006, FR-008; contracts/
// role-lens-ui.md section 4). At "All contexts" the page's own lists are used and nothing is asked. With a role chosen the
// page asks `listLinkedRecords` and shows that reply's lists and counts instead; the header, details, owners and Roles seen
// are not touched. A failure that is "the hub is busy" shows W-10 and Try again with the choice kept.
import { useEffect, useState, type ReactNode } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { problemMessage, type ProblemKind } from "../../shared/records/problem-messages";
import { RoleLensBusy } from "../../shared/role-lens/RoleLensBusy";
import { RoleLensEmpty } from "../../shared/role-lens/RoleLensEmpty";
import { isBusyProblem, lensQueryOf } from "../../shared/role-lens/role-lens-client";
import { useOptionalRoleLens } from "../../shared/role-lens/role-lens-session";
import { W07_PERSON_PAGE, W12_WITH_ROLE } from "../../shared/role-lens/role-lens-words";
import { RecordsProblem } from "../../shared/records/records-client";
import type { CountTile } from "../../shared/records/CountTiles";
import type { LinkedLists } from "./register-client";
import { useRegisterClient } from "./register-session";

export type LensedState =
  /** No role chosen: the page's own lists. */
  | { kind: "all"; linked: LinkedLists; rollUpComplete: boolean }
  | { kind: "loading"; linked: LinkedLists; rollUpComplete: boolean }
  | { kind: "busy"; linked: LinkedLists; rollUpComplete: boolean; tryAgain: () => void }
  | { kind: "failed"; linked: LinkedLists; rollUpComplete: boolean; problem: ProblemKind; tryAgain: () => void }
  | { kind: "ready"; linked: LinkedLists; rollUpComplete: boolean };

const NO_RECORDS: LinkedLists = { commitments: [], issues: [], risks: [], documents: [] };

type Asked = { status: "loading" } | { status: "busy" } | { status: "failed"; kind: ProblemKind } | { status: "ready"; linked: LinkedLists; rollUpComplete: boolean };

/** The lists the page shows: its own at All contexts, the role's once the door has answered. */
export function useLensedLinked(kind: "people" | "organisations", id: string, whole: LinkedLists, wholeRollUp: boolean): LensedState {
  const client = useRegisterClient();
  const roleLens = useOptionalRoleLens();
  const query = roleLens === undefined ? {} : lensQueryOf(roleLens.choice);
  const key = JSON.stringify(query);
  const [asked, setAsked] = useState<Asked>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (key === "{}") return;
    let current = true;
    setAsked({ status: "loading" });
    client.listLinkedRecords(kind, id, JSON.parse(key) as { internalRole?: string; externalRole?: string }).then(
      (view) => { if (current) setAsked({ status: "ready", linked: view.linked, rollUpComplete: view.rollUpComplete }); },
      (problem: unknown) => {
        if (!current) return;
        // "The hub is busy" (503, 429, no answer) has its own words (W-10); any other failure says what a page read says.
        if (isBusyProblem(problem)) setAsked({ status: "busy" });
        else setAsked({ status: "failed", kind: problem instanceof RecordsProblem ? problem.kind : "unavailable" });
      },
    );
    return () => { current = false; };
  }, [client, kind, id, key, attempt]);

  if (key === "{}") return { kind: "all", linked: whole, rollUpComplete: wholeRollUp };
  if (asked.status === "loading") return { kind: "loading", linked: NO_RECORDS, rollUpComplete: wholeRollUp };
  const tryAgain = () => setAttempt((count) => count + 1);
  if (asked.status === "busy") return { kind: "busy", linked: NO_RECORDS, rollUpComplete: wholeRollUp, tryAgain };
  if (asked.status === "failed") return { kind: "failed", linked: NO_RECORDS, rollUpComplete: wholeRollUp, problem: asked.kind, tryAgain };
  return { kind: "ready", linked: asked.linked, rollUpComplete: asked.rollUpComplete };
}

const isEmpty = (linked: LinkedLists): boolean => linked.commitments.length + linked.issues.length + linked.risks.length + linked.documents.length === 0;

/**
 * What takes the place of the linked lists while a role is chosen and they cannot be shown: loading, busy (W-10) or nothing
 * (W-08). Null when the lists can be shown. On a person page the lists carry W-07 above them.
 */
export function LensedStates({ lensed, person }: { lensed: LensedState; person?: boolean }): ReactNode {
  if (lensed.kind === "all") return null;
  if (lensed.kind === "loading") return <LoadingState />;
  if (lensed.kind === "busy") return <RoleLensBusy onTryAgain={lensed.tryAgain} />;
  if (lensed.kind === "failed") {
    const message = problemMessage(lensed.problem, "read");
    return <ErrorState message={message.lines.join(" ")} onTryAgain={message.action === "try_again" ? lensed.tryAgain : undefined} />;
  }
  if (isEmpty(lensed.linked) && lensed.linked.more !== true) return <RoleLensEmpty />;
  return person ? <p data-testid="role-lens-person-note">{W07_PERSON_PAGE}</p> : null;
}

/** True when the lists are not the ones to show yet: the page's lists wait for the reply. */
export const lensedListsHidden = (lensed: LensedState): boolean =>
  lensed.kind === "loading" || lensed.kind === "busy" || lensed.kind === "failed" || (lensed.kind === "ready" && isEmpty(lensed.linked) && lensed.linked.more !== true);

/** The counts of the page's tiles, with W-12's words when a role is chosen. A list that was cut gives no tile (as the page does). */
export function lensedTiles(lensed: LensedState, tiles: (linked: LinkedLists) => CountTile[]): CountTile[] {
  if (lensed.kind === "loading" || lensed.kind === "busy" || lensed.kind === "failed") return [];
  const own = tiles(lensed.linked);
  if (lensed.kind === "all") return own;
  return own.map((tile) => (tile.unit === "days" ? tile : { ...tile, note: W12_WITH_ROLE }));
}

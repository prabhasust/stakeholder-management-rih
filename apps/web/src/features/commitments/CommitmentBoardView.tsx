// The commitments board (F-021 FR-019, FR-020, FR-021; UI-02 S-2, UI-05): four columns of cards, each at most 25, with "Show all
// <n> in the table" for the rest. A card moves by "Move to…" (the keyboard's way) or by dragging it to another column. The
// Overdue column is never a target. A move to Done asks for the closure note first. The cards are offered a move only when the
// user's own rights let them edit a business record; the commitment's page then says which targets it allows (`actions.moveTargets`),
// and the status door decides again, so a move the hub refuses changes nothing and says so.
// Owner, 15 Dec 2026: a card shows the title, the owner with their initials, then the due date and its marks on one line,
// with a small "Move to…" under them, as on Home's rows.
import { useCallback, useEffect, useState } from "react";
import { Avatar } from "../../shared/components/Avatar";
import { InAppLink } from "../../shared/components/InAppLink";
import { StatusPill } from "../../shared/components/StatusPill";
import { RecordsProblem } from "../../shared/records/records-client";
import { Board } from "../../shared/records/Board";
import { useRecordsSession } from "../../shared/records/records-context";
import { EmptyState } from "../../shared/shell/EmptyState";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import type { BoardColumnName, CommitmentFilters, CommitmentRow } from "./commitment-client";
import { dueMarkOf, statusShown } from "./commitment-display";
import { commitmentPathOf } from "./commitment-paths";
import { COMMITMENT_WORDS, commitmentSaveMessage, commitmentSuccessWords } from "./commitment-messages";
import { useCommitmentClient } from "./commitment-session";
import { CloseDialog } from "./CloseDialog";
import { DueCell } from "./CommitmentTable";
import "./commitments.css";

const COLUMN_TITLES: Record<BoardColumnName, string> = { open: "Open", "in-progress": "In progress", overdue: "Overdue", done: "Done" };
type Target = "open" | "in-progress" | "done";
const TARGET_WORDS: Record<Target, string> = { open: "Open", "in-progress": "In progress", done: "Done" };
const isTarget = (column: string): column is Target => column === "open" || column === "in-progress" || column === "done";

/** Whether the user's own rights let them edit a business record. If that cannot be asked, no card offers a move (fail closed). */
function useMayEdit(): boolean {
  const { client } = useRecordsSession();
  const [mayEdit, setMayEdit] = useState(false);
  useEffect(() => {
    let current = true;
    client.getMyAccess().then(
      (access) => { if (current) setMayEdit(access.actions.business?.includes("edit") === true); },
      () => {},
    );
    return () => { current = false; };
  }, [client]);
  return mayEdit;
}

function CardBody({ commitment }: { commitment: CommitmentRow }) {
  const status = statusShown(commitment.status);
  return (
    <>
      <InAppLink path={commitmentPathOf(commitment.id)} className="commitment-card-title">{commitment.title}</InAppLink>
      <span className="commitment-card-owner"><Avatar name={commitment.owner.displayName} besideName />{commitment.owner.displayName}</span>
      <span className="commitment-card-facts">
        <DueCell dueDate={commitment.dueDate} dueState={commitment.dueState} />
        {/* An overdue card keeps its own status beside the Overdue mark, so "In progress" is not lost in the Overdue column. */}
        {dueMarkOf(commitment.dueState) !== null && <StatusPill tone={status.tone} word={status.word} />}
      </span>
    </>
  );
}

interface MoveMenuProps {
  commitment: CommitmentRow;
  /** The targets the page allows, read when the menu is opened; undefined until then. */
  targets: readonly Target[] | undefined;
  onOpen: () => void;
  onChoose: (target: Target) => void;
  onCancel: () => void;
  open: boolean;
}

function MoveMenu({ commitment, targets, onOpen, onChoose, onCancel, open }: MoveMenuProps) {
  return (
    <div className="commitment-move">
      <button type="button" className="button-secondary commitment-move-button" aria-haspopup="menu" aria-expanded={open} onClick={open ? onCancel : onOpen}>
        <span className="visually-hidden">{`Move ${commitment.title} `}</span>Move to…
      </button>
      {open && (
        <ul role="menu" className="panel-list">
          {targets === undefined && <li role="none">Checking what you can do…</li>}
          {targets?.length === 0 && <li role="none">You can't move this commitment.</li>}
          {targets?.map((target) => (
            <li key={target} role="none"><button type="button" role="menuitem" onClick={() => onChoose(target)}>{TARGET_WORDS[target]}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CommitmentBoardView({ filters, onShowAll }: { filters: CommitmentFilters; onShowAll: (column: BoardColumnName) => void }) {
  const client = useCommitmentClient();
  const mayEdit = useMayEdit();
  const [reloads, setReloads] = useState(0);
  const key = `commitment-board:${JSON.stringify(filters)}:${reloads}`;
  const read = useRegisterRead(key, () => client.getCommitmentBoard({
    owner: filters.owner, dueState: filters.dueState, madeBy: filters.madeBy, dueFrom: filters.dueFrom, dueTo: filters.dueTo, role: filters.role, q: filters.q,
  }));
  const [menu, setMenu] = useState<{ id: string; targets: readonly Target[] | undefined }>();
  const [closing, setClosing] = useState<{ id: string; version: string }>();
  const [outcome, setOutcome] = useState<string>();
  const [saving, setSaving] = useState(false);
  const reload = useCallback(() => setReloads((count) => count + 1), []);

  /** Reads the commitment's page: its version for If-Match, and the targets it allows. */
  const pageOf = useCallback(async (id: string) => client.getCommitment(id), [client]);

  async function openMenu(commitment: CommitmentRow) {
    setOutcome(undefined);
    setMenu({ id: commitment.id, targets: undefined });
    try {
      const page = await pageOf(commitment.id);
      setMenu({ id: commitment.id, targets: page.actions.moveTargets.filter(isTarget) });
    } catch {
      setMenu({ id: commitment.id, targets: [] });
    }
  }

  /** Moves a card. To Done asks for the note first; the others are sent at once, with the version just read. */
  async function move(id: string, target: Target) {
    setMenu(undefined);
    setOutcome(undefined);
    setSaving(true);
    try {
      const page = await pageOf(id);
      if (!page.actions.moveTargets.includes(target)) {
        setOutcome("You can't move this commitment there. Nothing was changed.");
        return;
      }
      if (target === "done") {
        setClosing({ id, version: page.version });
        return;
      }
      await client.sendWrite(crypto.randomUUID(), { method: "PUT", path: `/${id}/status`, body: { status: target }, ifMatch: page.version });
      setOutcome(commitmentSuccessWords({ outcome: "moved", column: target }));
      reload();
    } catch (problem) {
      const failure = problem instanceof RecordsProblem ? { kind: problem.kind, field: problem.field } : { kind: "unavailable" as const };
      setOutcome(commitmentSaveMessage(failure, "changeCommitmentStatus").lines.join(" "));
      // A commitment someone else changed shows in its current column.
      reload();
    } finally {
      setSaving(false);
    }
  }

  return (
    <ReadStateView state={read.state} tryAgain={read.tryAgain}>
      {(board) => {
        const total = board.columns.reduce((sum, column) => sum + column.total, 0);
        if (total === 0) return <EmptyState text="No commitments match these filters" action={null} />;
        return (
          <>
            {!board.complete && <p role="status">{COMMITMENT_WORDS.mayNotBeComplete}</p>}
            {outcome !== undefined && <p role="status" data-testid="board-outcome">{outcome}</p>}
            <Board
              columns={board.columns.map((column) => ({ id: column.column, title: COLUMN_TITLES[column.column], total: column.total, cards: column.rows }))}
              cardId={(card) => card.id}
              renderCard={(card) => <CardBody commitment={card} />}
              onShowAll={(column) => onShowAll(column as BoardColumnName)}
              canDrag={() => mayEdit && !saving}
              onDropCard={(id, _from, to) => { if (isTarget(to)) void move(id, to); }}
              cardControls={(card) => mayEdit && (
                <MoveMenu commitment={card} open={menu?.id === card.id} targets={menu?.id === card.id ? menu.targets : undefined}
                  onOpen={() => { void openMenu(card); }} onCancel={() => setMenu(undefined)} onChoose={(target) => { void move(card.id, target); }} />
              )}
            />
            {closing !== undefined && (
              <CloseDialog commitment={closing}
                onDone={() => { setClosing(undefined); setOutcome(commitmentSuccessWords({ outcome: "closed" })); reload(); }}
                onClose={() => setClosing(undefined)}
                onReload={() => { setClosing(undefined); reload(); }} />
            )}
          </>
        );
      }}
    </ReadStateView>
  );
}

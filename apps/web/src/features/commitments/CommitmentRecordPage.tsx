// A commitment's page (F-021 FR-023 to FR-025, FR-030; UI-02 S-3; design-system.md 12.1): the back link, the header card of four
// facts with one main action, then two columns of cards. It draws only what the backend sent: a masked field says "Hidden", a
// person the viewer may not open is not drawn, and a button shows only when `actions` allows it. Each door decides again.
import { useCallback, useState } from "react";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { MaskedValue } from "../../shared/components/MaskedValue";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { StatusPill } from "../../shared/components/StatusPill";
import { formatDateTime } from "../../shared/format/date-time";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { RecordActions } from "../../shared/records/RecordHeader";
import { registeredTabsOf } from "../../shared/records/record-page-slots";
import { RecordTabs } from "../../shared/records/RecordPage";
import { RegisteredHeaderActions } from "../../shared/records/RegisteredHeaderActions";
import { WorkRecordHighlights, type HighlightFact } from "../../shared/records/WorkRecordHighlights";
import { Card } from "../../shared/theme-components/Card";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import type { CommitmentRecordView } from "./commitment-client";
import { dueDateWords, dueMarkOf, removalShown, statusShown } from "./commitment-display";
import { commitmentSuccessWords } from "./commitment-messages";
import { COMMITMENTS_PATH, editCommitmentPathOf } from "./commitment-paths";
import { sendInWords } from "./commitment-send";
import { useCommitmentClient } from "./commitment-session";
import { CancelDialog } from "./CancelDialog";
import { CloseDialog } from "./CloseDialog";
import { CommitmentHistory } from "./CommitmentHistory";
import { CommitmentPeople } from "./CommitmentPeople";
import { OwnerDialog } from "./OwnerDialog";
import { RemoveDialog } from "./RemoveDialog";
import { recordPageSlotsOf } from "../../shared/records/record-page-slots";
import { navigate } from "../../shared/shell/routing";
import "../register/register.css";
import "./commitments.css";

type Dialog = "close" | "cancel" | "owner" | "soft-deleted" | "archived";
const MADE_BY = { client: "Client", stakeholder: "Stakeholder" } as const;

/** The "Made to" fact (UI-03): the person named and how many more, or "Hidden" with the lock when the viewer may open none. */
function madeToFact(madeTo: CommitmentRecordView["madeTo"]): HighlightFact {
  if (madeTo.state === "hidden") return { label: "Made to", hidden: true };
  if (madeTo.state === "none") return { label: "Made to", content: "None recorded" };
  const person = madeTo.person!;
  return { label: "Made to", content: madeTo.more! > 0 ? `${person.displayName} and ${madeTo.more} more` : person.displayName };
}

function Notes({ commitment }: { commitment: CommitmentRecordView }) {
  const masked = (field: "description" | "closureNote") => commitment.maskedFields.includes(field);
  return (
    <dl className="commitment-details">
      <dt>Title</dt><dd>{commitment.title}</dd>
      <dt>Made by</dt><dd>{MADE_BY[commitment.madeBy]}</dd>
      <dt>Description</dt><dd>{masked("description") ? <MaskedValue /> : commitment.description ?? "None yet."}</dd>
      <dt>Due date</dt><dd>{dueDateWords(commitment.dueDate)}</dd>
      <dt>Status</dt><dd>{statusShown(commitment.status).word}</dd>
      {(commitment.status === "done" || commitment.status === "cancelled") && (
        <>
          <dt>{commitment.status === "done" ? "Closure note" : "Reason for cancelling"}</dt>
          <dd>{masked("closureNote") ? <MaskedValue /> : commitment.closureNote ?? "None yet."}</dd>
          {commitment.closed !== null && <><dt>Closed by</dt><dd>{`${commitment.closed.by.displayName}, ${formatDateTime(commitment.closed.on)}`}</dd></>}
        </>
      )}
    </dl>
  );
}

interface ContentProps {
  commitment: CommitmentRecordView;
  outcome: string | undefined;
  onSaved: (commitment: CommitmentRecordView, words?: string) => void;
  onReload: (words?: string) => void;
}

function CommitmentContent({ commitment, outcome, onSaved, onReload }: ContentProps) {
  const client = useCommitmentClient();
  const [dialog, setDialog] = useState<Dialog>();
  const [problem, setProblem] = useState<string>();
  const [chosenTab, setChosenTab] = useState("details");
  const close = useCallback(() => setDialog(undefined), []);
  const may = commitment.actions;
  const status = statusShown(commitment.status);
  const dueMark = dueMarkOf(commitment.dueState);
  const closed = commitment.status === "done" || commitment.status === "cancelled";

  /** Changes that need no dialog: the version just shown goes as If-Match, and the page answers as it now stands. */
  async function change(write: { method: "POST" | "PUT"; path: string; body?: unknown }, door: "changeCommitmentStatus" | "restoreCommitment", words: string) {
    setProblem(undefined);
    const sent = await sendInWords(client, { ...write, ifMatch: commitment.version }, door);
    if (sent.ok) onSaved(sent.reply as CommitmentRecordView, words);
    else if (sent.action === "reload") onReload(sent.lines.join(" "));
    else setProblem(sent.lines.join(" "));
  }
  const setStatus = (to: "open" | "in-progress", words: string) => change({ method: "PUT", path: `/${commitment.id}/status`, body: { status: to } }, "changeCommitmentStatus", words);

  const offered = (allowed: boolean, label: string, run: () => void) => (allowed ? [{ label, run }] : []);
  const actions = [
    ...offered(may.mayChangeStatus && !closed && commitment.removal === null, "Mark as done", () => setDialog("close")),
    ...offered(may.mayChangeStatus && closed, "Reopen", () => { void setStatus("open", commitmentSuccessWords({ outcome: "reopened" })); }),
    ...offered(may.mayEdit, "Edit", () => navigate(editCommitmentPathOf(commitment.id))),
    ...offered(may.mayChangeStatus && commitment.status === "open", "Start", () => { void setStatus("in-progress", "Moved to In progress."); }),
    ...offered(may.mayChangeStatus && !closed, "Cancel commitment", () => setDialog("cancel")),
    ...offered(may.maySoftDelete, "Soft delete", () => setDialog("soft-deleted")),
    ...offered(may.mayArchive, "Archive", () => setDialog("archived")),
    ...offered(may.mayRestore, "Restore", () => { void change({ method: "POST", path: `/${commitment.id}/restore` }, "restoreCommitment", commitmentSuccessWords({ outcome: "restored" })); }),
  ];
  const [primary, ...more] = actions;
  const done = (reply: unknown, words: string) => { close(); onSaved(reply as CommitmentRecordView, words); };
  const shared = { commitment, onClose: close, onReload: () => { close(); onReload(); } };

  const facts: [HighlightFact, HighlightFact, HighlightFact, HighlightFact] = [
    { label: "Due date", content: <span>{dueDateWords(commitment.dueDate)}{dueMark !== null && <> <StatusPill tone={dueMark.tone} word={dueMark.word} /></>}</span> },
    { label: "Status", content: <StatusPill tone={status.tone} word={status.word} /> },
    { label: "Owner", content: commitment.owner.displayName },
    madeToFact(commitment.madeTo),
  ];

  const extraTabs = registeredTabsOf("commitment", commitment);
  const details = (
    <>
      <Card title="Details" testId="commitment-details-card"><Notes commitment={commitment} /></Card>
      <CommitmentHistory commitment={commitment} />
    </>
  );
  return (
    <article data-testid="commitment-page" className="register-record">
      <p><InAppLink path={COMMITMENTS_PATH}>Back to commitments</InAppLink></p>
      {outcome !== undefined && <p role="status" data-testid="commitment-outcome">{outcome}</p>}
      {problem !== undefined && <p role="alert" data-testid="commitment-problem">{problem}</p>}
      {commitment.removal !== null && (
        <p role="status" data-testid="commitment-removed-banner">
          <Icon name={removalShown(commitment.removal).icon} />
          {` This commitment was ${commitment.removal === "archived" ? "archived" : "soft deleted"}.`}
        </p>
      )}
      <WorkRecordHighlights
        title={commitment.title} kind="commitment" sensitivity={commitment.sensitivity} facts={facts}
        actions={(
          <>
            <RecordActions primaryAction={primary} moreActions={more} />
            {/* F-035: Mention a colleague, added by that feature through the registry, after the page's own. */}
            <RegisteredHeaderActions table="commitment" record={commitment} />
          </>
        )}
      />
      <div className="register-columns">
        <div className="register-column-main">
          {/* With no tab registered the page is as it was; with one, the page's own content is the "Details" tab (CR-F035-04 C). */}
          {extraTabs.length === 0 ? details : <RecordTabs tabs={[{ id: "details", label: "Details", content: details }, ...extraTabs]} chosen={chosenTab} onChoose={setChosenTab} />}
        </div>
        <div className="register-column-side">
          <CommitmentPeople commitment={commitment} onSaved={onSaved} onReload={onReload} onChangeOwner={() => setDialog("owner")} />
          <Card title="Source interaction" testId="commitment-source-card">
            {commitment.source === null
              ? <p>None recorded.</p>
              : <InAppLink path={`/interactions/${commitment.source.id}`}>{commitment.source.subject}</InAppLink>}
          </Card>
        </div>
      </div>
      {/* F-024 (CR-F024-04 B): the Documents tab, below the related lists. */}
      {recordPageSlotsOf("commitment").documentsTab?.(commitment)}
      {dialog === "close" && <CloseDialog {...shared} onDone={(reply) => done(reply, commitmentSuccessWords({ outcome: "closed" }))} />}
      {dialog === "cancel" && <CancelDialog {...shared} onDone={(reply) => done(reply, commitmentSuccessWords({ outcome: "cancelled" }))} />}
      {dialog === "owner" && <OwnerDialog {...shared} onDone={(reply) => done(reply, "Owner changed.")} />}
      {(dialog === "soft-deleted" || dialog === "archived") && (
        <RemoveDialog {...shared} kind={dialog} onDone={(reply) => done(reply, dialog === "archived" ? "Archived." : "Soft deleted.")} />
      )}
    </article>
  );
}

export function CommitmentRecordPage({ id }: { id: string }) {
  const client = useCommitmentClient();
  const { state, tryAgain } = useRegisterRead(`commitment:${id}`, () => client.getCommitment(id));
  // A change answers with the page as it now stands, which is shown without reading again.
  const [saved, setSaved] = useState<CommitmentRecordView>();
  const [outcome, setOutcome] = useState<string>();
  const onSaved = (commitment: CommitmentRecordView, words?: string) => { setSaved(commitment); setOutcome(words); };
  const onReload = (words?: string) => { setSaved(undefined); setOutcome(words); tryAgain(); };
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return (
    <ReadStateView state={state} tryAgain={tryAgain}>
      {(read) => <CommitmentContent commitment={saved?.id === id ? saved : read} outcome={outcome} onSaved={onSaved} onReload={onReload} />}
    </ReadStateView>
  );
}

// An issue's page (F-022 FR-004, FR-006, UI-02): title, type, status, owner and sensitivity badge in the header card (no
// priority and no review date, A-05), then the state of play, the description and the three linked lists. It draws only what the
// backend sent, and offers only the actions the reply allows. The people who could not be linked after a create are listed with
// the message and a Try again button.
import { useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { MaskedValue } from "../../shared/components/MaskedValue";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { RecordActions, TitleRow } from "../../shared/records/RecordHeader";
import { recordPageSlotsOf } from "../../shared/records/record-page-slots";
import { formatDate } from "../../shared/format/date-time";
import { Card } from "../../shared/theme-components/Card";
import { HeaderCard } from "../../shared/theme-components/HeaderCard";
import { ApprovedMark } from "../message-library/ApprovedMark";
import { ISSUE_WORDS, libraryProblemMessage, notLinkedWords } from "../message-library/library-messages";
import { useLibraryWrite } from "../message-library/useLibraryWrite";
import { ReadStateView } from "../register/ReadStateView";
import { recordPathOf } from "../register/register-paths";
import { useRegisterRead } from "../register/useRegisterRead";
import { navigate } from "../../shared/shell/routing";
import { IssueStatusMark } from "./IssueStatusMark";
import { LinkDialog } from "./LinkDialog";
import { editIssuePathOf, ISSUES_PATH } from "./issue-paths";
import { issueTypeWords } from "./issue-words";
import type { IssueView } from "./issues-types";
import { useIssuesClient } from "./issues-session";
import "../register/register.css";

function Positions({ issue }: { issue: IssueView }) {
  return (
    <Card title={`Positions (${issue.positions.length})`} testId="issue-positions">
      {issue.positions.length === 0 ? <p>No positions are linked.</p> : (
        <ul className="line-list">
          {issue.positions.map((position) => (
            <li key={position.id} data-position-id={position.id}>
              <InAppLink path={`/positions/${position.id}`}>{position.title}</InAppLink>
              {position.proposed && <span className="chip">{ISSUE_WORDS.proposed}</span>}
              {position.approvedWording === null
                ? !position.proposed && <p className="line-list-note">{ISSUE_WORDS.noApprovedVersion}</p>
                // The wording is the current approved version's, so the approved mark goes with it and with nothing else.
                : <><ApprovedMark /><p className="line-list-note">{position.approvedWording}</p></>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function NotLinked({ issue, onSaved }: { issue: IssueView; onSaved: (issue: IssueView) => void }) {
  const client = useIssuesClient();
  const write = useLibraryWrite();
  const mayUpdate = issue.allowedActions.includes("link");
  if (issue.notLinked === undefined || issue.notLinked.length === 0) return null;
  const message = write.problem && libraryProblemMessage(write.problem);
  async function retry() {
    let latest: IssueView | undefined;
    for (const left of issue.notLinked ?? []) {
      latest = await write.send(`link:${issue.id}:${left.person}:${left.role}`, (key) => client.linkToIssue(key, issue.id, { person: left.person, role: left.role })) ?? latest;
    }
    if (latest !== undefined) onSaved({ ...latest, notLinked: undefined });
  }
  return (
    <div role="status" data-testid="issue-not-linked">
      <p>{notLinkedWords(mayUpdate)}</p>
      {mayUpdate && <button type="button" className="button-secondary" disabled={write.saving} onClick={() => { void retry(); }}>Try again</button>}
      {message && <div role="alert">{message.lines.map((line) => <p key={line}>{line}</p>)}</div>}
    </div>
  );
}

/** Exported so the page's slots can be tested without a read of the issue. */
export function IssueContent({ issue, onSaved }: { issue: IssueView; onSaved: (issue: IssueView) => void }) {
  const client = useIssuesClient();
  const write = useLibraryWrite();
  const [linking, setLinking] = useState(false);
  const allowed = (action: IssueView["allowedActions"][number]) => issue.allowedActions.includes(action);

  async function setStatus(status: "open" | "closed") {
    const saved = await write.send(`status:${issue.id}:${status}`, (key) => client.updateIssue(key, issue.id, issue.version, { status }));
    if (saved !== undefined) onSaved(saved);
  }
  const main = allowed("close") ? { label: "Close issue", run: () => { void setStatus("closed"); } }
    : allowed("reopen") ? { label: "Reopen issue", run: () => { void setStatus("open"); } } : undefined;
  const more = [
    ...(allowed("edit") ? [{ label: "Edit", run: () => navigate(editIssuePathOf(issue.id)) }] : []),
    ...(allowed("link") ? [{ label: "Link a person", run: () => setLinking(true) }] : []),
    ...(allowed("new-position") ? [{ label: "New position", run: () => navigate(`/positions/new?issue=${issue.id}`) }] : []),
  ];
  const problem = write.problem && libraryProblemMessage(write.problem);
  return (
    <article data-testid="issue-page" className="register-record band-cards page-stack">
      <TitleRow listName="Issues" listPath={ISSUES_PATH} name={issue.title} typeLabel="Issue" />
      <HeaderCard
        name={issue.title} typeWord="Issue" icon="issues"
        facts={[
          { label: "Type", content: <span data-testid="issue-type-chip">{issueTypeWords(issue.issueType)}</span> },
          { label: "Status", content: <IssueStatusMark status={issue.status} /> },
          { label: "Owner", content: <span data-testid="issue-owner">{issue.owner.displayName}</span> },
          { label: "Sensitivity", content: <span data-testid="sensitivity-badge"><SensitivityBadge level={issue.sensitivity} /></span> },
        ]}
        actions={<RecordActions primaryAction={main} moreActions={more} />}
      />
      {problem && <div role="alert" data-testid="save-problem">{problem.lines.map((line) => <p key={line}>{line}</p>)}</div>}
      <NotLinked issue={issue} onSaved={onSaved} />
      <div className="register-columns">
        <div className="register-column-main">
          <Card title="State of play" testId="issue-state-of-play">
            {issue.stateOfPlay === null ? <MaskedValue /> : <p>{issue.stateOfPlay}</p>}
          </Card>
          <Card title="Description" testId="issue-description">
            {issue.description === undefined || issue.description === null ? <p>None yet.</p> : <p>{issue.description}</p>}
          </Card>
          <Positions issue={issue} />
        </div>
        <div className="register-column-side">
          <Card title={`People (${issue.people.length})`} testId="issue-people">
            {issue.people.length === 0 ? <p>No people are linked.</p> : (
              <ul className="line-list">
                {issue.people.map((link) => (
                  <li key={link.person}>
                    <InAppLink path={recordPathOf("person", link.person)}>{link.displayName}</InAppLink>
                    <p className="line-list-note">
                      {link.role.name}{link.role.retired ? " (no longer in use)" : ""}{link.organisation === null ? "" : ` · ${link.organisation.name}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title={`Interactions (${issue.interactions.length})`} testId="issue-interactions">
            {issue.interactions.length === 0 ? <p>No interactions are linked.</p> : (
              <ul className="line-list">
                {issue.interactions.map((interaction) => (
                  <li key={interaction.id}>
                    <InAppLink path={`/interactions/${interaction.id}`}>{interaction.title ?? "Hidden"}</InAppLink>
                    {interaction.date !== null && <p className="line-list-note">{formatDate(interaction.date)}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {/* Sections other features register for issue pages (F-045 CR-F045-04), after the fixed cards; none registered, none drawn. */}
          {recordPageSlotsOf("srih_issue").summarySections?.({ id: issue.id })}
          {recordPageSlotsOf("srih_issue").linkedSections?.({ id: issue.id })}
        </div>
      </div>
      {linking && <LinkDialog issue={issue} onClose={() => setLinking(false)} onSaved={(saved) => { setLinking(false); onSaved(saved); }} />}
    </article>
  );
}

export function IssuePage({ id }: { id: string }) {
  const client = useIssuesClient();
  const { state, tryAgain } = useRegisterRead(`issue:${id}`, () => client.getIssue(id));
  // A change answers with the page as it now stands, which is shown without reading again.
  const [saved, setSaved] = useState<IssueView | undefined>(undefined);
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return (
    <ReadStateView state={state} tryAgain={tryAgain}>
      {(read) => <IssueContent issue={saved?.id === id ? saved : read} onSaved={setSaved} />}
    </ReadStateView>
  );
}

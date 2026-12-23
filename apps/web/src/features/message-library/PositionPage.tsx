// A position's page (F-022 FR-012, FR-014, FR-019, UI-04): the approved wording with the approved mark, its number and approval date, and the
// history of every approved version newest first; for the audience of an open version, that version labelled "Draft — not approved" or
// "In review — not approved" and never with the lock; a retired position in words with an icon and history only. It draws only what the
// backend sent, and offers only the actions the reply allows (the version editor and the decision dialog, T049).
import { useState } from "react";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { formatDate } from "../../shared/format/date-time";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { TitleRow } from "../../shared/records/RecordHeader";
import { Card } from "../../shared/theme-components/Card";
import { HeaderCard } from "../../shared/theme-components/HeaderCard";
import { issuePathOf } from "../issues/issue-paths";
import { ReadStateView } from "../register/ReadStateView";
import { recordPathOf } from "../register/register-paths";
import { useRegisterRead } from "../register/useRegisterRead";
import { ApprovedMark } from "./ApprovedMark";
import { POSITIONS_PATH } from "./library-paths";
import { useLibraryClient } from "./library-session";
import type { ApprovedVersionView, PositionView } from "./library-types";
import { typeWordsOf } from "./LibraryPage";
import { NotApprovedLabel } from "./NotApprovedLabel";
import { PositionActions } from "./PositionActions";
import { PositionStatusMark } from "./PositionStatusMark";
import "../register/register.css";

function ApprovedVersion({ version, position }: { version: ApprovedVersionView; position: PositionView }) {
  return (
    <div data-version-id={version.id} className="card-stack">
      <p className="record-cell-group">
        <ApprovedMark />
        <span>
          Version {version.number}, approved {formatDate(version.approvedOn)} by {version.approvedBy.displayName}
          {!version.current && position.viewerStatus !== "retired" && <span data-testid="not-current"> · Not current</span>}
        </span>
      </p>
      <p>{version.wording}</p>
    </div>
  );
}

function OpenVersion({ position }: { position: PositionView }) {
  const draft = position.openDraft!;
  return (
    <Card title={`Version ${draft.number}`} testId="open-version-section">
      <div className="card-stack">
        <p className="record-cell-group">
          <NotApprovedLabel status={draft.status} />
          <span>Authors: {draft.authors.map((author) => author.displayName).join(", ")}</span>
        </p>
        {/* The return comment is the owner's and the authors' only; the reply holds it for nobody else. */}
        {draft.returnComment != null && (
          <p data-testid="return-comment">
            {draft.returnKind === "owner-return" ? "Returned by the owner" : `Returned by ${draft.returnedBy?.displayName ?? "the approver"}`}: {draft.returnComment}
          </p>
        )}
        <p>{draft.wording}</p>
      </div>
    </Card>
  );
}

/** The date the position is next reviewed, with "Review overdue" beside it in words and an icon once that day has passed. */
function NextReview({ position }: { position: PositionView }) {
  return (
    <span className="record-cell-group">
      {position.nextReviewDate == null ? "Not set" : formatDate(position.nextReviewDate)}
      {position.reviewOverdue && <span className="chip status-pill-overdue" data-testid="review-overdue"><Icon name="overdue" /><span>Review overdue</span></span>}
    </span>
  );
}

function PositionContent({ position, onChanged }: { position: PositionView; onChanged: (position: PositionView) => void }) {
  const retired = position.viewerStatus === "retired";
  return (
    <article data-testid="position-page" className="register-record band-cards page-stack">
      <TitleRow listName="Message library" listPath={POSITIONS_PATH} name={position.title} typeLabel="Position" />
      <HeaderCard
        name={position.title} typeWord={typeWordsOf(position.positionType)} icon="positions"
        marks={<span data-testid="sensitivity-badge"><SensitivityBadge level={position.sensitivity} /></span>}
        facts={[
          { label: "Status", content: <PositionStatusMark status={position.viewerStatus} /> },
          { label: "Owner", content: position.owner.displayName },
          { label: "Next review", content: <NextReview position={position} /> },
          { label: "Issue", content: position.issue == null ? "None" : <InAppLink path={issuePathOf(position.issue.id)}>{position.issue.title}</InAppLink> },
        ]}
        actions={<PositionActions position={position} onChanged={onChanged} />}
      />
      <div className="register-columns">
        <div className="register-column-main">
          {/* A retired position has no current wording: its approved versions are history only. */}
          {!retired && (
            <Card title="Approved wording" testId="approved-section">
              {position.currentApproved == null ? <p>No approved version yet</p> : <ApprovedVersion version={position.currentApproved} position={position} />}
            </Card>
          )}
          {position.openDraft !== undefined && <OpenVersion position={position} />}
          <Card title="History" testId="version-history">
            {position.history.length === 0 ? <p>No approved versions yet.</p> : (
              <div className="line-blocks">{position.history.map((version) => <ApprovedVersion key={version.id} version={version} position={position} />)}</div>
            )}
          </Card>
        </div>
        <div className="register-column-side">
          <Card title={`People (${position.people.length})`} testId="position-people">
            {position.people.length === 0 ? <p>No people are linked.</p> : (
              <ul className="line-list">
                {position.people.map((link) => (
                  <li key={`${link.person}:${link.role.id}`}>
                    <InAppLink path={recordPathOf("person", link.person)}>{link.displayName}</InAppLink>
                    <p className="line-list-note">{link.role.name}{link.role.retired ? " (no longer in use)" : ""}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </article>
  );
}

export function PositionPage({ id }: { id: string }) {
  const library = useLibraryClient();
  const { state, tryAgain } = useRegisterRead(`position:${id}`, () => library.getPosition(id));
  // The page a change answered with is the page now; it stands until the position is read again.
  const [changed, setChanged] = useState<{ forId: string; position: PositionView }>();
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  const latest = changed?.forId === id ? changed.position : undefined;
  return (
    <ReadStateView state={state} tryAgain={tryAgain}>
      {(read) => <PositionContent position={latest ?? read} onChanged={(position) => setChanged({ forId: id, position })} />}
    </ReadStateView>
  );
}

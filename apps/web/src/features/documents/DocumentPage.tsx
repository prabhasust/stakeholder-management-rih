// F-024 T053 (UI-02; FR-014, FR-015, FR-023, FR-026): a document's page, from the design-system §12.1 record-page pattern.
// - The header (`WorkRecordHighlights`): the title, the document icon and the word "Document", the sensitivity badge when
//   above General, the one primary action "Open" and a secondary "Download", and exactly four facts.
// - "Stored with" links to the parent; when the user may not open the parent it reads "Not shown" and names nothing.
// - Details, Labels, Linked records and Linked people; each heading counts the entries shown, never more.
// - A file the store no longer has: the page says M-22 in one line, and nothing else on it changes.
// - A document being moved shows only M-19 and a way back (FR-020).
// - T082: "Change details" (UI-04) opens over the page for a user who may change the document.
// - T086: "Edit in Microsoft 365" opens the edit address in a new tab, only when the backend gives one.
// - T093: "Hand over" (UI-06), "Soft delete" or "Archive" (UI-07), each only when the backend allows it, and the History
//   section. A soft-deleted or archived document says M-18 and offers no change.
// - T098: those changes sit in an action bar under the header, which keeps Open, Download and "Edit in Microsoft 365".
// Open and Download fetch the bytes as the user through the hub's content door, which sends them with the safe headers; the
// hub keeps no copy. A title or file name is always text, never markup (FR-006).
import { useEffect, useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { formatDate } from "../../shared/format/date-time";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { WorkRecordHighlights, type HighlightFact } from "../../shared/records/WorkRecordHighlights";
import { Callout } from "../../shared/theme-components/Callout";
import { Card } from "../../shared/theme-components/Card";
import { commitmentPathOf } from "../commitments/commitment-paths";
import { recordPathOf } from "../register/register-paths";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import { riskPathOf } from "../risks/risk-paths";
import { arrivalWordsFor, dropArrivalWords } from "./document-arrival";
import type { DocumentPageView, RecordKind } from "./document-client";
import { ChangeDetailsDialog } from "./ChangeDetailsDialog";
import { DocumentHistory } from "./DocumentHistory";
import { DocumentLabels } from "./DocumentLabels";
import { HandOverDialog } from "./HandOverDialog";
import { EndLinkButton, LinkPersonDialog, LinkRecordDialog } from "./LinkDialogs";
import { REMOVAL_ACTION_WORDS, RemovalDialog, type RemovalKind } from "./RemovalDialog";
import { documentMessage, documentTypeLook } from "./document-messages";
import { documentPagePathOf } from "./document-paths";
import { useDocumentClient } from "./document-session";
import "../register/register.css";
import "./documents.css";

/** The page of a linked record, for the kinds that have one; an issue or a position has no page yet. */
function recordPagePathOf(table: RecordKind, recordId: string): string | undefined {
  switch (table) {
    case "person": case "organisation": return recordPathOf(table, recordId);
    case "interaction": return `/interactions/${recordId}`;
    case "commitment": return commitmentPathOf(recordId);
    case "risk": return riskPathOf(recordId);
    default: return undefined;
  }
}

function RecordName({ table, recordId, title }: { table: RecordKind; recordId: string; title: string }) {
  const path = recordPagePathOf(table, recordId);
  return path === undefined ? <span>{title}</span> : <InAppLink path={path}>{title}</InAppLink>;
}

/** "600 bytes", "12.5 KB" or "1.2 MB". */
export function fileSizeWords(bytes: number): string {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** The four facts of the header, in the order of UI-02. */
function factsOf(view: DocumentPageView): readonly [HighlightFact, HighlightFact, HighlightFact, HighlightFact] {
  const { documentType, documentDate, storedWith, responsiblePerson } = view.highlights;
  return [
    { label: "Document type", content: documentTypeLook(documentType).word },
    { label: "Document date", content: formatDate(documentDate) },
    { label: "Stored with", content: storedWith === null ? "Not shown" : <RecordName {...storedWith} /> },
    { label: "Responsible person", content: responsiblePerson.displayName },
  ];
}

function Details({ view }: { view: DocumentPageView }) {
  const { details } = view;
  const topics = details.topics.flatMap((topic) => (topic === null ? [] : [topic.retired ? `${topic.name} (retired)` : topic.name]));
  return (
    <Card title="Details" testId="document-details">
      <dl className="documents-facts">
        <dt>Title</dt><dd>{details.title}</dd>
        <dt>Document type</dt><dd>{documentTypeLook(details.documentType).word}</dd>
        <dt>Document date</dt><dd>{formatDate(details.documentDate)}</dd>
        <dt>Topics</dt><dd>{topics.length === 0 ? "None" : topics.join(", ")}</dd>
        <dt>File name</dt><dd data-testid="document-file-name">{details.fileName}</dd>
        <dt>Size</dt><dd>{fileSizeWords(details.fileSize)}</dd>
      </dl>
    </Card>
  );
}

/** `reload` reads the page again after a link ends; "End link" shows only when the user may change the document. */
function LinkedRecords({ view, reload }: { view: DocumentPageView; reload: () => void }) {
  return (
    <Card title={`Linked records (${view.linkedRecordsCount})`} testId="document-linked-records">
      {view.linkedRecords.length === 0 ? <p>No records are linked.</p> : (
        <ul className="documents-list">
          {view.linkedRecords.map((link) => (
            <li key={link.linkId ?? `parent-${link.record.recordId}`} className="documents-list-item" data-testid="linked-record">
              <RecordName {...link.record} />
              {link.isParent && <span className="chip documents-keep-together">Stored with</span>}
              {!link.isParent && view.actions.link && link.linkId !== null && (
                <EndLinkButton view={view} path="record-links" linkId={link.linkId} version={link.version ?? ""} name={link.record.title} onDone={reload} />
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function LinkedPeople({ view, reload }: { view: DocumentPageView; reload: () => void }) {
  return (
    <Card title={`Linked people (${view.linkedPeopleCount})`} testId="document-linked-people">
      {view.linkedPeople.length === 0 ? <p>No people are linked.</p> : (
        <ul className="documents-list">
          {view.linkedPeople.map((link) => (
            <li key={link.linkId} className="documents-list-item" data-testid="linked-person">
              <RecordName {...link.person} />
              <span className="chip documents-keep-together">{link.role.retired ? `${link.role.name} (retired)` : link.role.name}</span>
              {view.actions.link && (
                <EndLinkButton view={view} path="people" linkId={link.linkId} version={link.version ?? ""} name={link.person.title} onDone={reload} />
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Hands the bytes to the browser: a new tab to show them, or a save under the stored file name. */
function handOver(blob: Blob, disposition: "inline" | "attachment", fileName: string) {
  const address = URL.createObjectURL(blob);
  if (disposition === "inline") {
    window.open(address, "_blank", "noopener");
  } else {
    const link = document.createElement("a");
    link.href = address;
    link.download = fileName;
    link.click();
  }
  // The browser has what it needs once the tab or the save has started.
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}

function DocumentContent({ view, reload }: { view: DocumentPageView; reload: () => void }) {
  const client = useDocumentClient();
  // The file is known to be gone when the page offers no Open: anyone who may see the page may open its file (FR-015).
  const [fileGone, setFileGone] = useState(!view.actions.open);
  const [failed, setFailed] = useState<string>();
  const [dialog, setDialog] = useState<"change" | "record" | "person" | "handOver" | RemovalKind>();
  // The words an upload left for this page (M-01, M-02 or M-26), shown while the page is open.
  const pagePath = documentPagePathOf(view.driveId, view.itemId);
  const [arrival] = useState(() => arrivalWordsFor(pagePath));
  useEffect(() => () => dropArrivalWords(pagePath), [pagePath]);
  const responsibleName = view.highlights.responsiblePerson.displayName;

  async function fetchFile(disposition: "inline" | "attachment") {
    setFailed(undefined);
    try {
      handOver(await client.openDocumentContent(view.driveId, view.itemId, disposition), disposition, view.details.fileName);
    } catch (problem) {
      if (problem instanceof RecordsProblem && problem.kind === "not_found" && problem.field === "file") setFileGone(true);
      else setFailed(problemMessage(problem instanceof RecordsProblem ? problem.kind : "unavailable", "read").lines.join(" "));
    }
  }

  // The header holds what reaches the file; the changes sit in the action bar below it (UI-02), so the header keeps its
  // four facts in one row (picture review T098).
  const fileActions = fileGone ? undefined : (
    <>
      {view.actions.open && <PrimaryButton label="Open" onClick={() => void fetchFile("inline")} />}
      {view.actions.download && <SecondaryButton label="Download" onClick={() => void fetchFile("attachment")} />}
      {view.actions.editInMicrosoft365 && view.editAddress !== null && (
        // A plain navigation to the file in its own folder, in a new tab: the hub makes no copy and sets no lock, and
        // the address is used exactly as the backend gave it (FR-016, DEC-F024-08).
        <a href={view.editAddress} target="_blank" rel="noopener noreferrer" className="button-secondary">Edit in Microsoft 365</a>
      )}
    </>
  );
  const may = view.actions;
  const mayChangeSomething = may.change || may.link || may.handOver || may.softDelete || may.archive;
  const changeActions = mayChangeSomething && (
    <div className="documents-action-bar" data-testid="document-actions">
      {may.change && <SecondaryButton label="Change details" onClick={() => setDialog("change")} />}
      {may.link && <SecondaryButton label="Link a record" onClick={() => setDialog("record")} />}
      {may.link && <SecondaryButton label="Link a person" onClick={() => setDialog("person")} />}
      {may.handOver && <SecondaryButton label="Hand over" onClick={() => setDialog("handOver")} />}
      {may.softDelete && <SecondaryButton label={REMOVAL_ACTION_WORDS["soft-deleted"]} onClick={() => setDialog("soft-deleted")} />}
      {may.archive && <SecondaryButton label={REMOVAL_ACTION_WORDS.archived} onClick={() => setDialog("archived")} />}
    </div>
  );
  const closeDialog = () => setDialog(undefined);
  const afterChange = () => { setDialog(undefined); reload(); };
  return (
    <article data-testid="document-page" className="register-record">
      <WorkRecordHighlights title={view.details.title} kind="document" sensitivity={view.sensitivity} facts={factsOf(view)} actions={fileActions} />
      {changeActions}
      {/* The page's own messages are set apart in the shared callout: amber for a problem, info otherwise (T098). */}
      {arrival !== undefined && <Callout tone="info"><span role="status" data-testid="document-arrival">{arrival}</span></Callout>}
      {fileGone && <Callout tone="amber"><span role="status">{documentMessage("file_missing", { personName: responsibleName })}</span></Callout>}
      {failed !== undefined && <Callout tone="amber"><span role="alert">{failed}</span></Callout>}
      {view.state !== "active" && <Callout tone="info"><span role="status" data-testid="document-removed">{documentMessage("document_removed")}</span></Callout>}
      <div className="register-columns">
        <div className="register-column-main">
          <Details view={view} />
          <LinkedRecords view={view} reload={reload} />
          <LinkedPeople view={view} reload={reload} />
          <DocumentHistory view={view} />
        </div>
        <div className="register-column-side">
          <DocumentLabels view={view} onLabelled={reload} />
        </div>
      </div>
      {dialog === "change" && <ChangeDetailsDialog view={view} onDone={afterChange} onClose={closeDialog} />}
      {dialog === "record" && <LinkRecordDialog view={view} onDone={afterChange} onClose={closeDialog} />}
      {dialog === "person" && <LinkPersonDialog view={view} onDone={afterChange} onClose={closeDialog} />}
      {dialog === "handOver" && <HandOverDialog view={view} onDone={afterChange} onClose={closeDialog} />}
      {(dialog === "soft-deleted" || dialog === "archived") && <RemovalDialog view={view} kind={dialog} onDone={afterChange} onClose={closeDialog} />}
    </article>
  );
}

/** @param driveId and itemId the document's address, from the page address */
export default function DocumentPage({ driveId, itemId }: { driveId: string; itemId: string }) {
  const client = useDocumentClient();
  const { state, tryAgain } = useRegisterRead(`document:${driveId}:${itemId}`, () => client.getDocument(driveId, itemId));
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return (
    <ReadStateView state={state} tryAgain={tryAgain}>
      {(view) => (view.state === "moving"
        ? (
          <div data-testid="document-page" className="state-panel">
            <p>{documentMessage("document_moving")}</p>
            <InAppLink path="/">Back</InAppLink>
          </div>
        )
        : <DocumentContent key={view.version} view={view as DocumentPageView} reload={tryAgain} />)}
    </ReadStateView>
  );
}

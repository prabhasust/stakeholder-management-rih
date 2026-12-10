// F-024 T075 (UI-05 A, B and C; FR-009, FR-010, FR-026): the dialogs that link a document to a further record or to a
// person, and the "End link" button of each link. They compose the shared dialog card and F-013's, F-014's and F-021's
// searches; the backend decides every link again and its refusal is said in the dialog (M-12 to M-16), with the choice
// kept so the user can put it right.
// - A "Link a record" (document page): a kind, then a search of the records of that kind the user may open.
// - B "Link a document" (a record's Documents tab): where the document is stored (a kind and a record), then one of that
//   record's documents. The backend has no search over documents, so this is how one is found (implementation-notes T075).
// - C "Link a person" (document page): F-021's person and role picker, so only roles of the person's side are offered.
import { useEffect, useId, useState, type ReactNode } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { problemMessage } from "../../shared/records/problem-messages";
import { useRecordsSession } from "../../shared/records/records-context";
import { RecordsProblem } from "../../shared/records/records-client";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { PersonRolePicker } from "../commitments/PersonRolePicker";
import { useRegisterClient } from "../register/register-session";
import { RecordSearch, type FoundRecord } from "../risks/RecordSearch";
import type { DocumentPageView, DocumentRow, DocumentWrite, RecordKind } from "./document-client";
import { useDocumentClient } from "./document-session";
import "../register/register.css";
import "./documents.css";

/** The further record kinds, in the order the dialog offers them, with the field the search shows as the name. */
const FURTHER_KINDS: ReadonlyArray<{ kind: Exclude<RecordKind, "person">; word: string; nameField: string }> = [
  { kind: "organisation", word: "Organisation", nameField: "name" },
  { kind: "interaction", word: "Interaction", nameField: "subject" },
  { kind: "commitment", word: "Commitment", nameField: "title" },
  { kind: "risk", word: "Risk", nameField: "title" },
  { kind: "issue", word: "Issue", nameField: "title" },
  { kind: "position", word: "Position", nameField: "title" },
];

const documentPath = (driveId: string, itemId: string) => `/documents/${encodeURIComponent(driveId)}/${encodeURIComponent(itemId)}`;

/** The words of a refusal: the backend's own message for a document reason, or F-013's for any other problem. */
function wordsOf(problem: unknown): string {
  const found = problem instanceof RecordsProblem ? problem : new RecordsProblem("unavailable");
  return found.detail ?? problemMessage(found.kind, "save").lines.join(" ");
}

/** Sends one change and says what went wrong, if anything; true when the change was made. */
function useDocumentChange() {
  const client = useDocumentClient();
  const [sending, setSending] = useState(false);
  const [refusal, setRefusal] = useState<string>();
  async function send(write: DocumentWrite): Promise<boolean> {
    setSending(true);
    setRefusal(undefined);
    try {
      await client.sendWrite(crypto.randomUUID(), write);
      return true;
    } catch (problem) {
      setRefusal(wordsOf(problem));
      return false;
    } finally {
      setSending(false);
    }
  }
  return { sending, refusal, send, setRefusal };
}

interface LinkDialogProps {
  testId: string;
  title: string;
  /** The words on the button that makes the link. */
  confirm: string;
  /** What the user must still choose, in words, or undefined when the link can be sent. */
  missing: () => string | undefined;
  write: () => DocumentWrite;
  onDone: () => void;
  onClose: () => void;
  children: ReactNode;
}

/** The one shape of a link dialog: a heading, the choices, what went wrong, then the action and Cancel. */
function LinkDialog({ testId, title, confirm, missing, write, onDone, onClose, children }: LinkDialogProps) {
  const headingId = useId();
  const { sending, refusal, send, setRefusal } = useDocumentChange();

  async function submit() {
    const toChoose = missing();
    if (toChoose !== undefined) return setRefusal(toChoose);
    if (await send(write())) onDone();
  }

  return (
    <ModalCard labelledBy={headingId} testId={testId} onClose={onClose}>
      <p id={headingId} className="register-panel-title">{title}</p>
      {children}
      {refusal !== undefined && <div role="alert" data-testid="save-problem"><p className="register-line">{refusal}</p></div>}
      <div className="register-buttons">
        <button type="button" className="button-primary" onClick={() => { void submit(); }} disabled={sending}>{sending ? "Saving" : confirm}</button>
        <SecondaryButton label="Cancel" onClick={onClose} disabled={sending} />
      </div>
    </ModalCard>
  );
}

/** A kind of further record, then a search of the records of that kind the user may open. */
function FurtherRecordChooser({ kind, record, onKind, onRecord }: {
  kind: string; record: FoundRecord | undefined; onKind: (kind: string) => void; onRecord: (record: FoundRecord | undefined) => void;
}) {
  const { client } = useRecordsSession();
  const kindId = useId();
  const chosenKind = FURTHER_KINDS.find((each) => each.kind === kind);

  async function findRecords(keyword: string): Promise<FoundRecord[]> {
    if (chosenKind === undefined) return [];
    const { page } = await client.searchRecords(chosenKind.kind, { keyword, fields: [chosenKind.nameField] });
    return page.records.map((found) => ({ id: found.id, name: String(found.fields[chosenKind.nameField] ?? found.displayName ?? "Title hidden") }));
  }

  return (
    <>
      <div className="form-field">
        <label htmlFor={kindId} className="form-label">Kind of record</label>
        <select id={kindId} className="form-control" value={kind} onChange={(event) => { onKind(event.target.value); onRecord(undefined); }}>
          <option value="">Choose a kind</option>
          {FURTHER_KINDS.map((each) => <option key={each.kind} value={each.kind}>{each.word}</option>)}
        </select>
      </div>
      {chosenKind && (
        // A new kind is a new search, so the earlier matches are not shown under it.
        <RecordSearch key={chosenKind.kind} label={`Search ${chosenKind.word.toLowerCase()}s`} search={findRecords} chosen={record} onChoose={onRecord} />
      )}
    </>
  );
}

/** A "Link a record" (document page). */
export function LinkRecordDialog({ view, onDone, onClose }: { view: DocumentPageView; onDone: () => void; onClose: () => void }) {
  const [kind, setKind] = useState("");
  const [record, setRecord] = useState<FoundRecord>();
  return (
    <LinkDialog testId="link-record-dialog" title="Link a record" confirm="Link record"
      missing={() => (record === undefined ? "Choose a record." : undefined)}
      write={() => ({ method: "POST", path: `${documentPath(view.driveId, view.itemId)}/record-links`, body: { table: kind, recordId: record!.id } })}
      onDone={onDone} onClose={onClose}>
      <FurtherRecordChooser kind={kind} record={record} onKind={setKind} onRecord={setRecord} />
    </LinkDialog>
  );
}

/** C "Link a person" (document page): only roles of the person's side are offered. */
export function LinkPersonDialog({ view, onDone, onClose }: { view: DocumentPageView; onDone: () => void; onClose: () => void }) {
  const [person, setPerson] = useState<FoundRecord>();
  const [role, setRole] = useState("");
  return (
    <LinkDialog testId="link-person-dialog" title="Link a person" confirm="Link person"
      missing={() => (person === undefined ? "Choose a person." : role === "" ? "Choose a role." : undefined)}
      write={() => ({ method: "POST", path: `${documentPath(view.driveId, view.itemId)}/people`, body: { personId: person!.id, roleId: role } })}
      onDone={onDone} onClose={onClose}>
      <PersonRolePicker person={person} role={role} roleLabel="Role" onPerson={setPerson} onRole={(roleId) => setRole(roleId)} />
    </LinkDialog>
  );
}

/** The documents of the chosen record, as the user may see them, to choose the one to link. */
function DocumentChooser({ kind, record, documentId, onDocument }: {
  kind: string; record: FoundRecord; documentId: string; onDocument: (row: DocumentRow | undefined) => void;
}) {
  const client = useDocumentClient();
  const fieldId = useId();
  const [rows, setRows] = useState<DocumentRow[] | "failed">();
  useEffect(() => {
    let current = true;
    client.listRecordDocuments(kind as RecordKind, record.id, { pageSize: 100 })
      .then((page) => { if (current) setRows(page.rows); })
      .catch(() => { if (current) setRows("failed"); });
    return () => { current = false; };
  }, [client, kind, record.id]);

  if (rows === undefined) return <p role="status">Reading the documents…</p>;
  if (rows === "failed") return <p role="alert">The hub could not read this record's documents. Try again.</p>;
  return (
    <div className="form-field">
      <label htmlFor={fieldId} className="form-label">Document</label>
      <select id={fieldId} className="form-control" value={documentId} onChange={(event) => onDocument(rows.find((row) => row.id === event.target.value))}>
        <option value="">{rows.length === 0 ? "This record has no documents" : "Choose a document"}</option>
        {rows.map((row) => <option key={row.id} value={row.id}>{row.title}</option>)}
      </select>
    </div>
  );
}

/** The roles that fit a person, by the person's side, for linking a document to that person from their tab. */
function useRolesOfPerson(personId: string | undefined): Array<{ id: string; name: string }> {
  const register = useRegisterClient();
  const [roles, setRoles] = useState<Array<{ id: string; name: string }>>([]);
  useEffect(() => {
    if (personId === undefined) return;
    let current = true;
    Promise.all([register.getPersonCard(personId), register.listReferenceValues("role", { pageSize: 100 })])
      .then(([card, page]) => {
        const side = card.personType === "internal" ? "client" : "stakeholder";
        if (current) setRoles(page.values.filter((value) => value.active && value.side === side).map((value) => ({ id: value.id, name: value.name })));
      })
      .catch(() => undefined);
    return () => { current = false; };
  }, [register, personId]);
  return roles;
}

/**
 * B "Link a document" (a record's Documents tab): the document is found where it is stored, then linked to this record.
 * On a person's tab the person is linked with a role of their side, as C does.
 */
export function LinkDocumentDialog({ kind, recordId, onDone, onClose }: { kind: RecordKind; recordId: string; onDone: () => void; onClose: () => void }) {
  const [storedKind, setStoredKind] = useState("");
  const [storedWith, setStoredWith] = useState<FoundRecord>();
  const [document, setDocument] = useState<DocumentRow>();
  const [role, setRole] = useState("");
  const isPerson = kind === "person";
  const roles = useRolesOfPerson(isPerson ? recordId : undefined);
  const roleId = useId();

  const write = (): DocumentWrite => (isPerson
    ? { method: "POST", path: `${documentPath(document!.driveId, document!.itemId)}/people`, body: { personId: recordId, roleId: role } }
    : { method: "POST", path: `${documentPath(document!.driveId, document!.itemId)}/record-links`, body: { table: kind, recordId } });

  return (
    <LinkDialog testId="link-document-dialog" title="Link a document" confirm="Link document"
      missing={() => (document === undefined ? "Choose a document." : isPerson && role === "" ? "Choose a role." : undefined)}
      write={write} onDone={onDone} onClose={onClose}>
      <p className="form-hint">Find the record the document is stored with, then choose the document.</p>
      <FurtherRecordChooser kind={storedKind} record={storedWith} onKind={setStoredKind} onRecord={(found) => { setStoredWith(found); setDocument(undefined); }} />
      {storedWith && (
        <DocumentChooser key={storedWith.id} kind={storedKind} record={storedWith} documentId={document?.id ?? ""} onDocument={setDocument} />
      )}
      {isPerson && (
        <div className="form-field">
          <label htmlFor={roleId} className="form-label">Role</label>
          <select id={roleId} className="form-control" value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="">Choose a role</option>
            {roles.map((each) => <option key={each.id} value={each.id}>{each.name}</option>)}
          </select>
        </div>
      )}
    </LinkDialog>
  );
}

/** "End link" on one linked record or person; the backend decides again, and a refusal is said beside the button. */
export function EndLinkButton({ view, path, linkId, version, name, onDone }: {
  view: DocumentPageView; path: "record-links" | "people"; linkId: string; version: string; name: string; onDone: () => void;
}) {
  const { sending, refusal, send } = useDocumentChange();
  return (
    <>
      <SecondaryButton label={sending ? "Ending" : "End link"} name={`End link to ${name}`} disabled={sending}
        onClick={() => { void send({ method: "POST", path: `${documentPath(view.driveId, view.itemId)}/${path}/${linkId}/end`, body: undefined, ifMatch: version }).then((done) => { if (done) onDone(); }); }} />
      {refusal !== undefined && <p role="alert" className="form-error">{refusal}</p>}
    </>
  );
}

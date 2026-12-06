// A person's record page (F-014 FR-003, FR-005, FR-014, FR-016; contract register-screens-ui.md UI-02): the name and
// marks, Details, Owners (or "Responsible person" for an internal person), Roles seen, and the linked Commitments,
// Issues, Risks and Documents. The timeline (F-016) is the page's second Summary column, shown when its feature fills
// the slot (SummaryColumns); there is no assessment yet (F-025). A person the user may not open and one that does not
// exist show F-013's same not-found page, so the page never says which.
import { useRef, useState, type ReactNode } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import type { DetailField } from "../../shared/records/DetailSections";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { RecordForm, type SendFieldChange } from "../../shared/records/RecordForm";
import { useNarrowScreen } from "../../shared/records/RecordPage";
import { ArchiveStakeholder } from "./ArchiveStakeholder";
import { ConfirmRecord } from "./ConfirmRecord";
import { LinkedRecordsSection } from "./LinkedRecordsSection";
import { ownerActionsOf, OwnersSection } from "./OwnersSection";
import { ReadStateView } from "./ReadStateView";
import { DetailsSection, RecordBadges, type DetailRow } from "./RecordFacts";
import type { PersonRecordView } from "./register-client";
import { recordPathOf } from "./register-paths";
import { useRegisterClient } from "./register-session";
import { RolesSeenSection } from "./RolesSeenSection";
import { SummaryColumns } from "./SummaryColumns";
import { InAppLink } from "../../shared/components/InAppLink";
import { useRegisterRead } from "./useRegisterRead";

function detailRows(person: PersonRecordView): DetailRow[] {
  const { details } = person;
  const organisation: ReactNode = person.organisation === null
    ? ""
    : <InAppLink path={recordPathOf("organisation", person.organisation.id)}>{person.organisation.name}</InAppLink>;
  return [
    { field: "givenName", label: "Given name", value: details.givenName },
    { field: "familyName", label: "Family name", value: details.familyName },
    { field: "positionTitle", label: "Position title", value: details.positionTitle },
    { field: "organisation", label: "Organisation", value: organisation },
    { field: "branch", label: "Branch", value: details.branch },
    { field: "workEmail", label: "Work email", value: details.workEmail },
    { field: "workPhone", label: "Work phone", value: details.workPhone },
    { field: "personType", label: "Person type", value: details.personType === "internal" ? "Our staff" : "External" },
  ];
}

/** The fields **Edit** changes, one call each (F-013 RecordForm). Organisation moves come with the move dialog (T026). */
const EDIT_FIELDS: readonly DetailField[] = [
  { field: "givenName", label: "Given name" },
  { field: "familyName", label: "Family name", required: true },
  { field: "positionTitle", label: "Position title" },
  { field: "branch", label: "Branch" },
  { field: "workEmail", label: "Work email" },
  { field: "workPhone", label: "Work phone" },
];

/**
 * **Edit** (FR-006, FR-027): F-013's RecordForm over the person's text fields. Each changed field is one PATCH with
 * its own Idempotency-Key, sent on the version the last call returned (If-Match), so a stale page gets 412 conflict
 * and **Reload**, and nothing typed is lost.
 */
function PersonEdit({ person, onClose, onSaved, onReload }: { person: PersonRecordView; onClose: () => void; onSaved: () => void; onReload: () => void }) {
  const client = useRegisterClient();
  const narrow = useNarrowScreen();
  const version = useRef(person.version);
  const details = person.details as Record<string, unknown>;
  const shown = Object.fromEntries(EDIT_FIELDS.map((field) => [field.field, typeof details[field.field] === "string" ? String(details[field.field]) : ""]));
  const sendChange: SendFieldChange = async (field, value, idempotencyKey) => {
    const saved = await client.sendWrite({ idempotencyKey }, { method: "PATCH", path: `/people/${person.id}`, body: { [field]: value }, ifMatch: version.current });
    const next = (saved as { version?: string }).version;
    if (typeof next === "string") version.current = next;
  };
  return <RecordForm fields={EDIT_FIELDS} shown={shown} sendChange={sendChange} onSaved={onSaved} onCancel={onClose} onReload={onReload} narrow={narrow} />;
}

/** The page's content once the person is read: Edit and the owner actions (T022); archive is added by its task. */
export function PersonRecordContent({ person, onChanged }: { person: PersonRecordView; onChanged?: () => void }) {
  const internal = person.details.personType === "internal";
  const [editing, setEditing] = useState(false);
  // The directory keeps internal people (FR-023), and an archived record is not changed: no Edit for either.
  const mayEdit = onChanged !== undefined && !internal && !person.archived && person.allowedActions.includes("edit");
  return (
    <article data-testid="person-page">
      <h2 data-testid="record-name">{person.displayName ?? ""}</h2>
      <RecordBadges personStatus={person.details.personStatus} archived={person.archived} unverified={person.unverified} sensitivity={person.sensitivity} />
      {mayEdit && !editing && <SecondaryButton label="Edit" onClick={() => setEditing(true)} />}
      {mayEdit && editing && (
        <PersonEdit
          person={person} onClose={() => setEditing(false)} onReload={onChanged}
          onSaved={() => { setEditing(false); onChanged(); }}
        />
      )}
      {onChanged !== undefined && !person.archived && person.registerActions.mayArchive && (
        <ArchiveStakeholder kind="person" id={person.id} version={person.version} internalPerson={internal} onChanged={onChanged} />
      )}
      {onChanged !== undefined && !person.archived && person.unverified && person.registerActions.mayConfirm && (
        <ConfirmRecord kind="person" id={person.id} version={person.version} onChanged={onChanged} />
      )}
      <SummaryColumns table="person" record={person}>
        <DetailsSection rows={detailRows(person)} masked={person.maskedFields} />
        {internal || person.owners === undefined ? (
          <section data-testid="responsible-person">
            <h3>Responsible person</h3>
            <p>{person.responsiblePerson?.displayName ?? "Not paired with a hub user yet."}</p>
          </section>
        ) : <OwnersSection owners={person.owners} actions={ownerActionsOf("person", person, onChanged)} />}
        <RolesSeenSection roles={person.rolesSeen} />
        <LinkedRecordsSection linked={person.linked} />
      </SummaryColumns>
    </article>
  );
}

export function PersonRecordPage({ id }: { id: string }) {
  const client = useRegisterClient();
  const { state, tryAgain } = useRegisterRead(`person:${id}`, () => client.getPersonRecord(id));
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return <ReadStateView state={state} tryAgain={tryAgain}>{(person) => <PersonRecordContent person={person} onChanged={tryAgain} />}</ReadStateView>;
}

// A person's record page (F-014 FR-003, FR-005, FR-014, FR-016; contract register-screens-ui.md UI-02): the name and
// marks, Details, Owners (or "Responsible person" for an internal person), Roles seen, and the linked Commitments,
// Issues, Risks and Documents. No timeline and no assessment (F-016, F-025). A person the user may not open and one
// that does not exist show F-013's same not-found page, so the page never says which.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { clearEditRequest, isEditRequestedFor } from "./edit-request";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { formatDate } from "../../shared/format/date-time";
import { ProfileBand } from "../../shared/families/people-directory/ProfileBand";
import { ChipsRow } from "../../shared/records/ChipsRow";
import { CountTiles, type CountTile } from "../../shared/records/CountTiles";
import type { DetailField } from "../../shared/records/DetailSections";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { QuickLinkRow } from "../../shared/records/QuickLinkRow";
import { RecordForm, type SendFieldChange } from "../../shared/records/RecordForm";
import { RecordTabs, useNarrowScreen } from "../../shared/records/RecordPage";
import { TitleRow, type BandFact } from "../../shared/records/RecordHeader";
import { ArchiveStakeholder } from "./ArchiveStakeholder";
import { ConfirmRecord } from "./ConfirmRecord";
import { LinkedRecordsSection } from "./LinkedRecordsSection";
import { ownerActionsOf, OwnersSection } from "./OwnersSection";
import { ReadStateView } from "./ReadStateView";
import { DetailsSection, RecordBadges, type DetailRow } from "./RecordFacts";
import type { PersonRecordView } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";
import { recordPathOf, STAKEHOLDERS_PATH } from "./register-paths";
import { useRegisterClient } from "./register-session";
import { RolesSeenSection } from "./RolesSeenSection";
import { InAppLink } from "../../shared/components/InAppLink";
import { useRegisterRead } from "./useRegisterRead";

function detailRows(person: PersonRecordView): DetailRow[] {
  const { details } = person;
  const organisation: ReactNode = person.organisation === null
    ? ""
    : <InAppLink path={recordPathOf("organisation", person.organisation.id)} previewOf={{ kind: "organisation", id: person.organisation.id }}>{person.organisation.name}</InAppLink>;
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

/** The facts the header band shows (FR-053): the position title, the organisation, the owner and the last contact. */
function bandFacts(person: PersonRecordView, lastContact: ReactNode): BandFact[] {
  const internal = person.details.personType === "internal";
  const owner = internal || person.owners === undefined
    ? person.responsiblePerson?.displayName ?? ""
    : person.owners.primary?.user.displayName ?? REGISTER_WORDS.noPrimaryOwner;
  const organisation: ReactNode = person.organisation === null
    ? ""
    : <InAppLink path={recordPathOf("organisation", person.organisation.id)} previewOf={{ kind: "organisation", id: person.organisation.id }}>{person.organisation.name}</InAppLink>;
  return [
    { label: "Position title", content: person.details.positionTitle ?? "", masked: person.maskedFields.includes("positionTitle") },
    { label: "Organisation", content: organisation, masked: person.maskedFields.includes("organisation") },
    { label: "Owner", content: owner },
    { label: "Last contact", content: lastContact },
  ];
}

/** Commitments, Issues and Risks as counts of the linked records the user may open (research R-15); none when a list was cut. */
function countTilesOf(linked: PersonRecordView["linked"]): CountTile[] {
  if (linked.more === true) return [];
  return [
    { label: "Commitments", number: linked.commitments.length },
    { label: "Issues", number: linked.issues.length },
    { label: "Risks", number: linked.risks.length },
  ];
}

/**
 * The page's content once the person is read (F-050 FR-023, FR-024, FR-053 to FR-059): the title row, the header band with the
 * trust strip, the chips and the quick links, the count tiles, then the tabs Summary, Details and Roles seen. "Roles seen" is
 * the content of its tab and is drawn nowhere else. Edit and the owner actions (T022); archive is added by its task.
 */
export function PersonRecordContent({ person, onChanged }: { person: PersonRecordView; onChanged?: () => void }) {
  const internal = person.details.personType === "internal";
  // Already open when the user chose Edit in the list's detail panel.
  const [editing, setEditing] = useState(() => isEditRequestedFor(person.id));
  useEffect(() => clearEditRequest(), []);
  const client = useRegisterClient();
  // The person's own record has no last contact; the card view of the same record does, and asks for nothing else.
  const card = useRegisterRead(`person-card:${person.id}:${person.version}`, () => client.getPersonCard(person.id));
  const lastContact = card.state.status !== "ready" ? "" : card.state.value.lastContact === null ? "None yet" : formatDate(card.state.value.lastContact);
  // The directory keeps internal people (FR-023), and an archived record is not changed: no Edit for either.
  const mayEdit = onChanged !== undefined && !internal && !person.archived && person.allowedActions.includes("edit");
  const name = person.displayName ?? "";
  return (
    <article data-testid="person-page" className="register-record">
      <TitleRow listName="Stakeholders" listPath={STAKEHOLDERS_PATH} name={name} typeLabel="Person" />
      <ProfileBand kind="person" name={name} sensitivity={person.sensitivity} trust={person.trust} facts={bandFacts(person, lastContact)} />
      <RecordBadges personStatus={person.details.personStatus} archived={person.archived} unverified={person.unverified} sensitivity={person.sensitivity} />
      <div className="register-roles-line">
        {person.rolesSeen.length > 0 && <p className="register-strong">Roles across linked records</p>}
        <ChipsRow
          topics={[]}
          roles={person.rolesSeen.map((role) => ({ name: role.roleName, count: role.count, lastDate: role.lastDate }))}
          allowedActions={person.allowedActions}
        />
      </div>
      <QuickLinkRow recordId={person.id} />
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
      <div className="register-columns">
        <div className="register-column-main">
          <RecordTabs tabs={[
            { id: "summary", label: "Summary", content: <LinkedRecordsSection linked={person.linked} /> },
            { id: "details", label: "Details", content: <DetailsSection rows={detailRows(person)} masked={person.maskedFields} /> },
            { id: "roles-seen", label: "Roles seen", content: <RolesSeenSection roles={person.rolesSeen} /> },
          ]} />
        </div>
        <div className="register-column-side">
          <CountTiles tiles={countTilesOf(person.linked)} />
          {internal || person.owners === undefined ? (
            <section data-testid="responsible-person">
              <h3>Responsible person</h3>
              <p>{person.responsiblePerson?.displayName ?? "Not paired with a hub user yet."}</p>
            </section>
          ) : <OwnersSection owners={person.owners} actions={ownerActionsOf("person", person, onChanged)} />}
        </div>
      </div>
    </article>
  );
}

export function PersonRecordPage({ id }: { id: string }) {
  const client = useRegisterClient();
  const { state, tryAgain } = useRegisterRead(`person:${id}`, () => client.getPersonRecord(id));
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return <ReadStateView state={state} tryAgain={tryAgain}>{(person) => <PersonRecordContent person={person} onChanged={tryAgain} />}</ReadStateView>;
}

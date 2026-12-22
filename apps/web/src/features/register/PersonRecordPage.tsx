// A person's record page (F-014 FR-003, FR-005, FR-014, FR-016; contract register-screens-ui.md UI-02): the name and
// marks, Details, Owners (or "Responsible person" for an internal person), Roles seen, and the linked Commitments,
// Issues, Risks and Documents. The interaction history (F-016) has its own "Interactions" tab (RecordHistory). The
// relationship status pill and the assessment sections (F-025) come through the record-page slots, so a hub without that
// feature shows none. A person the user may not open and one that does not exist show F-013's same not-found page,
// so the page never says which.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { clearEditRequest, isEditRequestedFor } from "./edit-request";
import { Icon } from "../../shared/components/Icon";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import "../../shared/theme-components/theme-components.css";
import { HistoryListener } from "../../shared/timeline/history-listener";
import { ChipsRow } from "../../shared/records/ChipsRow";
import { CountTiles, type CountTile } from "../../shared/records/CountTiles";
import type { DetailField } from "../../shared/records/DetailSections";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { QuickLinkRow } from "../../shared/records/QuickLinkRow";
import { recordPageSlotsOf, registeredTabsOf } from "../../shared/records/record-page-slots";
import { RegisteredHeaderActions } from "../../shared/records/RegisteredHeaderActions";
import { RecordForm, type SendFieldChange } from "../../shared/records/RecordForm";
import { RecordTabs, useNarrowScreen } from "../../shared/records/RecordPage";
import { TitleRow } from "../../shared/records/RecordHeader";
import { ArchiveStakeholder } from "./ArchiveStakeholder";
import { ConfirmRecord } from "./ConfirmRecord";
import { LinkedCommitments } from "./LinkedCommitments";
import { LinkedRecordsSection } from "./LinkedRecordsSection";
import { ownerActionsOf, OwnersSection } from "./OwnersSection";
import { ReadStateView } from "./ReadStateView";
import { DetailsSection, KeyFactsCard, RecordBadges, type DetailRow } from "./RecordFacts";
import { RecordPageHeader, type HeaderFact } from "./RecordPageHeader";
import type { PersonRecordView } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";
import { recordPathOf, STAKEHOLDERS_PATH } from "./register-paths";
import { useRegisterClient } from "./register-session";
import { RolesSeenSection } from "./RolesSeenSection";
import { documentsTabsOf, interactionTabsOf } from "./RecordHistory";
import { RecordDataQualityLazy } from "../data-quality/RecordDataQualityLazy";
import { LogInteractionButton } from "./LogInteractionButton";
import { useLastContact } from "./useLastContact";
import { lensedListsHidden, LensedStates, lensedTiles, useLensedLinked } from "./useLensedLinked";
import { RoleLens } from "../../shared/role-lens/RoleLens";
import { RoleLensSummary } from "../../shared/role-lens/RoleLensSummary";
import { LensShownAbove, useOptionalRoleLens } from "../../shared/role-lens/role-lens-session";
import { InAppLink } from "../../shared/components/InAppLink";
import { useRegisterRead } from "./useRegisterRead";

/**
 * "Roles across linked records" and the control that explains it (F-051 FR-065). A role is held on the link to a
 * record, not on the person (decision D2), and only records this user may open are counted.
 */
function RolesLineTitle() {
  const [explained, setExplained] = useState(false);
  return (
    <>
      <p className="register-strong">Roles across linked records</p>
      <button
        type="button" className="button-icon" aria-label="About roles across linked records"
        title="About roles across linked records" aria-expanded={explained} onClick={() => setExplained(!explained)}
      >
        <Icon name="question" />
      </button>
      {explained && <p className="register-roles-about">These roles come from the linked records you can open.</p>}
    </>
  );
}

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

/** Who and where, for the header's muted line (FR-053): the position title and the organisation. */
function identityFacts(person: PersonRecordView): HeaderFact[] {
  const organisation: ReactNode = person.organisation === null
    ? ""
    : <InAppLink path={recordPathOf("organisation", person.organisation.id)} previewOf={{ kind: "organisation", id: person.organisation.id }}>{person.organisation.name}</InAppLink>;
  return [
    { label: "Position title", content: person.details.positionTitle ?? "", masked: person.maskedFields.includes("positionTitle") },
    { label: "Organisation", content: organisation, masked: person.maskedFields.includes("organisation") },
  ];
}

/** The relationship owner: the primary owner, or for one of our own staff the responsible person (FR-014). */
function ownerNameOf(person: PersonRecordView): string {
  const internal = person.details.personType === "internal";
  if (internal || person.owners === undefined) return person.responsiblePerson?.displayName ?? "";
  return person.owners.primary?.user.displayName ?? REGISTER_WORDS.noPrimaryOwner;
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
 * The page's content once the person is read (F-050 FR-023, FR-024, FR-053 to FR-059; design-system.md 12.1):
 * - the back link (the title row);
 * - the header card, with the page's actions at its top right and the roles line across its bottom;
 * - the Edit form while it is open;
 * - two columns: the tabs Summary, Interactions, Details and Roles seen on the left; the count tiles, "Key facts" and
 *   Owners on the right. On Interactions the history takes the page, with the chosen interaction on its right.
 * "Roles seen" is the content of its tab and is drawn nowhere else.
 */
export function PersonRecordContent({ person, onChanged }: { person: PersonRecordView; onChanged?: () => void }) {
  const internal = person.details.personType === "internal";
  // Already open when the user chose Edit in the list's detail panel.
  const [editing, setEditing] = useState(() => isEditRequestedFor(person.id));
  useEffect(() => clearEditRequest(), []);
  const lastContact = useLastContact(person.id);
  // Held here so the "Next steps" quick link can open the Commitments tab (F-021, CR-F021-09).
  const [chosenTab, setChosenTab] = useState("summary");
  // The directory keeps internal people (FR-023), and an archived record is not changed: no Edit for either.
  const mayEdit = onChanged !== undefined && !internal && !person.archived && person.allowedActions.includes("edit");
  const name = person.displayName ?? "";
  // F-024: the Documents tab, and the quick link that opens it, only while F-024 fills the slot.
  const documentsTabs = documentsTabsOf("person", person.id);
  const documentsQuickLink = documentsTabs.length > 0 ? { onDocuments: () => setChosenTab("documents") } : {};
  const slots = recordPageSlotsOf("person");
  // F-015: with a role chosen the linked lists and the tiles are the role's; nothing else on the page is filtered.
  const roleLens = useOptionalRoleLens();
  const lensed = useLensedLinked("people", person.id, person.linked, true);
  const linkedStates = <LensedStates lensed={lensed} person />;
  const hideLists = lensedListsHidden(lensed);
  // The page's own actions are secondary buttons; the one amber primary is "Log interaction" (design-system.md 12.1).
  const actions = (
    <>
      {mayEdit && !editing && <SecondaryButton label="Edit" onClick={() => setEditing(true)} />}
      {onChanged !== undefined && !person.archived && person.registerActions.mayArchive && (
        <ArchiveStakeholder kind="person" id={person.id} version={person.version} internalPerson={internal} onChanged={onChanged} />
      )}
      {onChanged !== undefined && !person.archived && person.unverified && person.registerActions.mayConfirm && (
        <ConfirmRecord kind="person" id={person.id} version={person.version} onChanged={onChanged} />
      )}
      {/* Not while editing: the form's Save is then the one primary action. */}
      {!person.archived && !editing && <LogInteractionButton subject={{ recordType: "person", recordId: person.id }} />}
      {/* F-035: Follow and Mention a colleague, added by that feature through the registry, after the page's own. */}
      <RegisteredHeaderActions table="person" record={person} />
    </>
  );
  return (
    <LensShownAbove>
    <article data-testid="person-page" className="register-record">
      <TitleRow listName="Stakeholders" listPath={STAKEHOLDERS_PATH} name={name} typeLabel="Person" />
      <RecordPageHeader
        kind="person" name={name} identity={identityFacts(person)} owner={ownerNameOf(person)} actions={actions}
        marks={<RecordBadges personStatus={person.details.personStatus} archived={person.archived} unverified={person.unverified} sensitivity={person.sensitivity} />}
      >
        <div className="register-roles-line">
          {person.rolesSeen.length > 0 && <RolesLineTitle />}
          <ChipsRow
            topics={[]}
            roles={person.rolesSeen.map((role) => ({ name: role.roleName, count: role.count, lastDate: role.lastDate }))}
            allowedActions={person.allowedActions}
          />
          {/* F-025: the relationship status, far right of the roles line. */}
          {slots.headerMark !== undefined && <span className="register-roles-status">{slots.headerMark(person)}</span>}
        </div>
        <QuickLinkRow recordId={person.id} onNextSteps={() => setChosenTab("commitments")} {...documentsQuickLink} />
      </RecordPageHeader>
      {mayEdit && editing && (
        <PersonEdit
          person={person} onClose={() => setEditing(false)} onReload={onChanged}
          onSaved={() => { setEditing(false); onChanged(); }}
        />
      )}
      {roleLens !== undefined && <div className="register-lens" data-testid="register-lens"><RoleLens /><RoleLensSummary /></div>}
      <div className="register-columns">
        <div className="register-column-main">
          <HistoryListener.Provider value={lastContact.listener}>
            <RecordTabs chosen={chosenTab} onChoose={setChosenTab} tabs={[
              {
                id: "summary", label: "Summary",
                content: <>{linkedStates}{!hideLists && <LinkedRecordsSection linked={lensed.linked} />}{slots.summarySections?.(person)}{slots.linkedSections?.(person)}</>,
              },
              { id: "commitments", label: "Commitments", content: hideLists ? linkedStates : <><LensedStates lensed={lensed} person /><LinkedCommitments commitments={lensed.linked.commitments} /></> },
              ...interactionTabsOf("person", person),
              { id: "details", label: "Details", content: <DetailsSection rows={detailRows(person)} masked={person.maskedFields} /> },
              { id: "roles-seen", label: "Roles seen", content: <RolesSeenSection roles={person.rolesSeen} /> },
              ...documentsTabs,
              ...registeredTabsOf("person", person),
            ]} />
          </HistoryListener.Provider>
        </div>
        <div className="register-column-side">
          <CountTiles tiles={lensedTiles(lensed, countTilesOf)} />
          <KeyFactsCard facts={[{ label: "Last contact", content: lastContact.words }]} sensitivity={person.sensitivity} trust={person.trust} />
          {internal || person.owners === undefined ? (
            <section data-testid="responsible-person">
              <h3>Responsible person</h3>
              <p>{person.responsiblePerson?.displayName ?? "Not paired with a hub user yet."}</p>
            </section>
          ) : <OwnersSection owners={person.owners} actions={ownerActionsOf("person", person, onChanged)} />}
          {/* F-031 FR-001: who stewards this record and when it is next reviewed, in words. */}
          {!internal && <RecordDataQualityLazy recordType="person" id={person.id} version={person.version} />}
        </div>
      </div>
    </article>
    </LensShownAbove>
  );
}

export function PersonRecordPage({ id }: { id: string }) {
  const client = useRegisterClient();
  const { state, tryAgain } = useRegisterRead(`person:${id}`, () => client.getPersonRecord(id));
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return <ReadStateView state={state} tryAgain={tryAgain}>{(person) => <PersonRecordContent person={person} onChanged={tryAgain} />}</ReadStateView>;
}

// An organisation's record page (F-014 FR-004, FR-018 to FR-021; contract register-screens-ui.md UI-03): the name and
// marks, Details (with "Previously called … until …" after a rename, and the parent as its nearest visible
// organisation), Owners, last contact, the linked lists over its people and visible units' people, and People.
// No Roles seen. The interaction history (F-016) has its own "Interactions" tab (RecordHistory). When the roll-up covers
// only the first 300 people it says so in words. If the page door fails, F-013's read message is shown and nothing of a
// partial roll-up.
import { useState, type ReactNode } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { daysSince, formatDate } from "../../shared/format/date-time";
import { CountTiles, type CountTile } from "../../shared/records/CountTiles";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { TitleRow } from "../../shared/records/RecordHeader";
import { recordPageSlotsOf, registeredTabsOf } from "../../shared/records/record-page-slots";
import { RegisteredHeaderActions } from "../../shared/records/RegisteredHeaderActions";
import { QuickLinkRow } from "../../shared/records/QuickLinkRow";
import { RecordTabs, type RecordTab } from "../../shared/records/RecordPage";
import { RoleLens } from "../../shared/role-lens/RoleLens";
import { RoleLensSummary } from "../../shared/role-lens/RoleLensSummary";
import { LensShownAbove, useOptionalRoleLens } from "../../shared/role-lens/role-lens-session";
import { lensedListsHidden, LensedStates, lensedTiles, useLensedLinked } from "./useLensedLinked";
import { RecordDataQualityLazy } from "../data-quality/RecordDataQualityLazy";
import { LogInteractionButton } from "./LogInteractionButton";
import { LinkedCommitments } from "./LinkedCommitments";
import { LinkedRecordsSection } from "./LinkedRecordsSection";
import { ArchiveStakeholder } from "./ArchiveStakeholder";
import { ConfirmRecord } from "./ConfirmRecord";
import { MoveOrganisation } from "./MoveOrganisation";
import { OrganisationPeople } from "./OrganisationPeople";
import { OrganisationTree } from "./OrganisationTree";
import { ownerActionsOf, OwnersSection } from "./OwnersSection";
import { ReadStateView } from "./ReadStateView";
import { DetailsSection, KeyFactsCard, RecordBadges, type DetailRow } from "./RecordFacts";
import { RecordPageHeader, type HeaderFact } from "./RecordPageHeader";
import type { OrganisationRecordView } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";
import { ORGANISATIONS_PATH, recordPathOf } from "./register-paths";
import { useRegisterClient } from "./register-session";
import { documentsTabsOf, interactionTabsOf } from "./RecordHistory";
import { useRegisterRead } from "./useRegisterRead";

const referenceWords = (value: { name: string; retired: boolean } | null) => (value === null ? "" : `${value.name}${value.retired ? " (no longer in use)" : ""}`);

function detailRows(organisation: OrganisationRecordView): DetailRow[] {
  const { details } = organisation;
  return [
    { field: "name", label: "Name", value: details.name },
    { field: "group", label: "Stakeholder group", value: referenceWords(details.group) },
    {
      field: "parentOrganisation",
      label: "Part of",
      value: details.parent === null ? "" : <InAppLink path={recordPathOf("organisation", details.parent.id)} previewOf={{ kind: "organisation", id: details.parent.id }}>{details.parent.name}</InAppLink>,
    },
    { field: "organisationType", label: "Organisation type", value: referenceWords(details.organisationType) },
    { field: "organisationStatus", label: "Organisation status", value: referenceWords(details.organisationStatus) },
    { field: "lastContact", label: "Last contact", value: organisation.lastContact === null ? "None yet" : formatDate(organisation.lastContact) },
  ];
}

/** What kind of organisation it is, for the header's muted line (FR-053): its type and its stakeholder group. */
function identityFacts(organisation: OrganisationRecordView): HeaderFact[] {
  const { details } = organisation;
  return [
    { label: "Organisation type", content: referenceWords(details.organisationType), masked: organisation.maskedFields.includes("organisationType") },
    { label: "Stakeholder group", content: referenceWords(details.group), masked: organisation.maskedFields.includes("group") },
  ];
}

/** The facts of the "Key facts" card, which the header does not show: the organisation it is part of and the last contact. */
function keyFacts(organisation: OrganisationRecordView): HeaderFact[] {
  const { details } = organisation;
  const parent: ReactNode = details.parent === null
    ? ""
    : <InAppLink path={recordPathOf("organisation", details.parent.id)} previewOf={{ kind: "organisation", id: details.parent.id }}>{details.parent.name}</InAppLink>;
  return [
    { label: "Part of", content: parent, masked: organisation.maskedFields.includes("parentOrganisation") },
    { label: "Last contact", content: organisation.lastContact === null ? "None yet" : formatDate(organisation.lastContact) },
  ];
}

/** Commitments, Issues and Risks as counts, and the days since the last contact (research R-15). A tile with no data is absent. */
function countTilesOf(organisation: OrganisationRecordView): CountTile[] {
  const { linked, lastContact } = organisation;
  const tiles: CountTile[] = [];
  if (linked.more !== true) {
    tiles.push({ label: "Commitments", number: linked.commitments.length }, { label: "Issues", number: linked.issues.length }, { label: "Risks", number: linked.risks.length });
  }
  if (lastContact !== null) tiles.push({ label: "Since last contact", number: daysSince(lastContact, new Date().toISOString()), unit: "days" });
  return tiles;
}

/**
 * The page's content once the organisation is read, with the owner actions (T022); the tree, move and archive actions
 * are added by their tasks. `onChanged` reads the page again after a change. The header card is the person page's
 * (design-system.md 12.1); the Move, Archive and Confirm actions stay after Details (phase 1 defect 12).
 */
export function OrganisationRecordContent({ organisation, onChanged }: { organisation: OrganisationRecordView; onChanged?: () => void }) {
  const { details } = organisation;
  const name = organisation.displayName ?? "";
  const slots = recordPageSlotsOf("organisation");
  // Held here so the "Next steps" quick link can open the Commitments tab (F-021, CR-F021-09).
  const [chosenTab, setChosenTab] = useState("summary");
  // F-015: with a role chosen the linked lists, the tiles and the roll-up flag are the role's; nothing else is filtered.
  const roleLens = useOptionalRoleLens();
  const lensed = useLensedLinked("organisations", organisation.id, organisation.linked, organisation.rollUpComplete);
  const linkedStates = <LensedStates lensed={lensed} />;
  const hideLists = lensedListsHidden(lensed);
  const summary = (
    <>
      <DetailsSection rows={detailRows(organisation)} masked={organisation.maskedFields} />
      {/* The actions follow the details, so tabbing out of one of their dialogs moves on down the page. */}
      {onChanged !== undefined && !organisation.archived && organisation.registerActions.mayMove && (
        <MoveOrganisation id={organisation.id} version={organisation.version} onChanged={onChanged} />
      )}
      {onChanged !== undefined && !organisation.archived && organisation.registerActions.mayArchive && (
        <ArchiveStakeholder kind="organisation" id={organisation.id} version={organisation.version} onChanged={onChanged} />
      )}
      {onChanged !== undefined && !organisation.archived && organisation.unverified && organisation.registerActions.mayConfirm && (
        <ConfirmRecord kind="organisation" id={organisation.id} version={organisation.version} onChanged={onChanged} />
      )}
      <OrganisationTree organisationId={organisation.id} />
      {/* W-14: F-014's own sentence, with or without a role chosen. */}
      {!lensed.rollUpComplete && <p data-testid="roll-up-incomplete">{REGISTER_WORDS.rollUpIncomplete}</p>}
      {linkedStates}
      {!hideLists && <LinkedRecordsSection linked={lensed.linked} />}
      <OrganisationPeople organisationId={organisation.id} />
      {/* F-025: the latest assessment, its trend and history, and the action to record one. */}
      {slots.summarySections?.(organisation)}
    </>
  );
  const tabs: RecordTab[] = [
    { id: "summary", label: "Summary", content: summary },
    { id: "commitments", label: "Commitments", content: hideLists ? linkedStates : <LinkedCommitments commitments={lensed.linked.commitments} /> },
    ...interactionTabsOf("organisation", organisation),
    // F-024: the Documents tab, only while F-024 fills the slot.
    ...documentsTabsOf("organisation", organisation.id),
    ...registeredTabsOf("organisation", organisation),
  ];
  return (
    <LensShownAbove>
    <article data-testid="organisation-page" className="register-record">
      <TitleRow listName="Organisations" listPath={ORGANISATIONS_PATH} name={name} typeLabel="Organisation" />
      <RecordPageHeader
        kind="organisation" name={name} identity={identityFacts(organisation)}
        owner={organisation.owners.primary?.user.displayName ?? REGISTER_WORDS.noPrimaryOwner}
        marks={<RecordBadges organisationStatus={details.organisationStatus} archived={organisation.archived} unverified={organisation.unverified} sensitivity={organisation.sensitivity} />}
        actions={(
          <>
            {!organisation.archived && <LogInteractionButton subject={{ recordType: "organisation", recordId: organisation.id }} />}
            {/* F-035: Follow and Mention a colleague, added by that feature through the registry, after the page's own. */}
            <RegisteredHeaderActions table="organisation" record={organisation} />
          </>
        )}
      >
        {details.earlierName !== null && details.nameChangedOn !== null && (
          <p data-testid="organisation-earlier-name">Previously called {details.earlierName} until {formatDate(details.nameChangedOn)}</p>
        )}
        {/* F-025: the relationship status is a header fact next to the relationship owner. */}
        {slots.headerMark !== undefined && <p data-testid="organisation-relationship-status">Relationship status: {slots.headerMark(organisation)}</p>}
        <QuickLinkRow
          recordId={organisation.id} recordKind="organisation" onNextSteps={() => setChosenTab("commitments")}
          {...(tabs.some((tab) => tab.id === "documents") ? { onDocuments: () => setChosenTab("documents") } : {})}
        />
      </RecordPageHeader>
      {roleLens !== undefined && <div className="register-lens" data-testid="register-lens"><RoleLens /><RoleLensSummary /></div>}
      <div className="register-columns">
        <div className="register-column-main">
          <RecordTabs tabs={tabs} chosen={chosenTab} onChoose={setChosenTab} />
        </div>
        <div className="register-column-side">
          <CountTiles tiles={lensedTiles(lensed, (linked) => countTilesOf({ ...organisation, linked }))} />
          <KeyFactsCard facts={keyFacts(organisation)} sensitivity={organisation.sensitivity} trust={organisation.trust} />
          <OwnersSection owners={organisation.owners} actions={ownerActionsOf("organisation", organisation, onChanged)} />
          {/* F-031 FR-001: who stewards this record and when it is next reviewed, in words. */}
          <RecordDataQualityLazy recordType="organisation" id={organisation.id} version={organisation.version} />
        </div>
      </div>
    </article>
    </LensShownAbove>
  );
}

export function OrganisationRecordPage({ id }: { id: string }) {
  const client = useRegisterClient();
  const { state, tryAgain } = useRegisterRead(`organisation:${id}`, () => client.getOrganisationRecord(id));
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return <ReadStateView state={state} tryAgain={tryAgain}>{(organisation) => <OrganisationRecordContent organisation={organisation} onChanged={tryAgain} />}</ReadStateView>;
}

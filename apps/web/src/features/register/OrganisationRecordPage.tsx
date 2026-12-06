// An organisation's record page (F-014 FR-004, FR-018 to FR-021; contract register-screens-ui.md UI-03): the name and
// marks, Details (with "Previously called … until …" after a rename, and the parent as its nearest visible
// organisation), Owners, last contact, the linked lists over its people and visible units' people, and People.
// No Roles seen. The timeline (F-016) is the second Summary column when its feature fills the slot (SummaryColumns). When the roll-up covers only the first 300 people it says so in words. If the page door fails, F-013's
// read message is shown and nothing of a partial roll-up.
import { InAppLink } from "../../shared/components/InAppLink";
import { formatDate } from "../../shared/format/date-time";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { LinkedRecordsSection } from "./LinkedRecordsSection";
import { ArchiveStakeholder } from "./ArchiveStakeholder";
import { ConfirmRecord } from "./ConfirmRecord";
import { MoveOrganisation } from "./MoveOrganisation";
import { OrganisationPeople } from "./OrganisationPeople";
import { OrganisationTree } from "./OrganisationTree";
import { ownerActionsOf, OwnersSection } from "./OwnersSection";
import { ReadStateView } from "./ReadStateView";
import { DetailsSection, RecordBadges, type DetailRow } from "./RecordFacts";
import type { OrganisationRecordView } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";
import { recordPathOf } from "./register-paths";
import { useRegisterClient } from "./register-session";
import { SummaryColumns } from "./SummaryColumns";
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
      value: details.parent === null ? "" : <InAppLink path={recordPathOf("organisation", details.parent.id)}>{details.parent.name}</InAppLink>,
    },
    { field: "organisationType", label: "Organisation type", value: referenceWords(details.organisationType) },
    { field: "organisationStatus", label: "Organisation status", value: referenceWords(details.organisationStatus) },
    { field: "lastContact", label: "Last contact", value: organisation.lastContact === null ? "None yet" : formatDate(organisation.lastContact) },
  ];
}

/**
 * The page's content once the organisation is read, with the owner actions (T022); the tree, move and archive actions
 * are added by their tasks. `onChanged` reads the page again after a change.
 */
export function OrganisationRecordContent({ organisation, onChanged }: { organisation: OrganisationRecordView; onChanged?: () => void }) {
  const { details } = organisation;
  return (
    <article data-testid="organisation-page">
      <h2>{organisation.displayName ?? ""}</h2>
      <RecordBadges organisationStatus={details.organisationStatus} archived={organisation.archived} unverified={organisation.unverified} sensitivity={organisation.sensitivity} />
      {details.earlierName !== null && details.nameChangedOn !== null && (
        <p data-testid="organisation-earlier-name">Previously called {details.earlierName} until {formatDate(details.nameChangedOn)}</p>
      )}
      <SummaryColumns table="organisation" record={organisation}>
        <DetailsSection rows={detailRows(organisation)} masked={organisation.maskedFields} />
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
        <OwnersSection owners={organisation.owners} actions={ownerActionsOf("organisation", organisation, onChanged)} />
        {!organisation.rollUpComplete && <p data-testid="roll-up-incomplete">{REGISTER_WORDS.rollUpIncomplete}</p>}
        <LinkedRecordsSection linked={organisation.linked} />
        <OrganisationPeople organisationId={organisation.id} />
      </SummaryColumns>
    </article>
  );
}

export function OrganisationRecordPage({ id }: { id: string }) {
  const client = useRegisterClient();
  const { state, tryAgain } = useRegisterRead(`organisation:${id}`, () => client.getOrganisationRecord(id));
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return <ReadStateView state={state} tryAgain={tryAgain}>{(organisation) => <OrganisationRecordContent organisation={organisation} onChanged={tryAgain} />}</ReadStateView>;
}

// The detail panel of the stakeholder list (design-system.md 9): who the selected record is, how far to trust it, the
// key facts, the linked counts, and the way to the full record. It reads the same record door as the record page, so
// the backend decides what is in it: a masked field shows "Hidden" with the lock, a record the user may not open shows
// the read message, and Edit appears only when the reply allows it.
import { useEffect, useRef, type ReactNode } from "react";
import { Avatar } from "../../shared/components/Avatar";
import { MaskedValue } from "../../shared/components/MaskedValue";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { TrustStrip } from "../../shared/components/TrustStrip";
import { formatDate } from "../../shared/format/date-time";
import { navigate } from "../../shared/shell/routing";
import { DetailPanel } from "../../shared/theme-components/DetailPanel";
import { KpiStrip } from "../../shared/theme-components/KpiStrip";
import { requestEditOf } from "./edit-request";
import { ReadStateView } from "./ReadStateView";
import { StakeholderMarks, StakeholderStatus } from "./RegisterBadges";
import type { OrganisationRecordView, PersonRecordView, RegisterClient, StakeholderCard } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";
import { recordPathOf } from "./register-paths";
import { useRegisterClient } from "./register-session";
import { useRegisterRead } from "./useRegisterRead";

interface Fact {
  label: string;
  value: ReactNode;
  masked?: boolean;
}

/** What the panel shows of a person or an organisation, in one shape. */
interface Summary {
  record: PersonRecordView | OrganisationRecordView;
  facts: Fact[];
  mayEdit: boolean;
}

const dateWords = (date: string | null) => (date === null ? "None yet" : formatDate(date));

function rolesWords(person: PersonRecordView): ReactNode {
  if (person.rolesSeen.length === 0) return "None yet";
  return (
    <span className="panel-chips">
      {person.rolesSeen.map((role) => <span key={role.roleId} className="panel-chip">{role.roleName}</span>)}
    </span>
  );
}

async function personSummary(client: RegisterClient, id: string): Promise<Summary> {
  // The record door has no last contact; the card view of the same record does.
  const [person, card] = await Promise.all([client.getPersonRecord(id), client.getPersonCard(id)]);
  const internal = person.details.personType === "internal";
  const owner = internal || person.owners === undefined
    ? person.responsiblePerson?.displayName ?? ""
    : person.owners.primary?.user.displayName ?? REGISTER_WORDS.noPrimaryOwner;
  return {
    record: person,
    facts: [
      { label: "Position title", value: person.details.positionTitle ?? "", masked: person.maskedFields.includes("positionTitle") },
      { label: "Organisation", value: person.organisation?.name ?? "", masked: person.maskedFields.includes("organisation") },
      { label: "Owner", value: owner },
      { label: "Last contact", value: dateWords(card.lastContact) },
      { label: "Roles seen", value: rolesWords(person) },
    ],
    // The same rule as the record page's Edit: not our own staff, not archived, and the backend allows it.
    mayEdit: !internal && !person.archived && person.allowedActions.includes("edit"),
  };
}

async function organisationSummary(client: RegisterClient, id: string): Promise<Summary> {
  const organisation = await client.getOrganisationRecord(id);
  const { details, maskedFields } = organisation;
  return {
    record: organisation,
    facts: [
      { label: "Part of", value: details.parent?.name ?? "", masked: maskedFields.includes("parentOrganisation") },
      { label: "Organisation type", value: details.organisationType?.name ?? "", masked: maskedFields.includes("organisationType") },
      { label: "Owner", value: organisation.owners.primary?.user.displayName ?? REGISTER_WORDS.noPrimaryOwner },
      { label: "Last contact", value: dateWords(organisation.lastContact) },
    ],
    // Organisations have no edit form yet; their changes are on the record page.
    mayEdit: false,
  };
}

/** Counts of the linked records this user may open; none when the backend cut a list, so no count is a guess. */
function linkedFigures(linked: PersonRecordView["linked"]) {
  if (linked.more === true) return [];
  return [
    { label: "Commitments", number: linked.commitments.length },
    { label: "Issues", number: linked.issues.length },
    { label: "Risks", number: linked.risks.length },
  ];
}

function PanelContent({ card, summary }: { card: StakeholderCard; summary: Summary }) {
  const { record, facts, mayEdit } = summary;
  const path = recordPathOf(card.kind, card.id);
  return (
    <>
      <TrustStrip sensitivity={record.sensitivity} trust={record.trust} />
      <dl className="panel-facts">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.masked ? <MaskedValue /> : fact.value}</dd>
          </div>
        ))}
      </dl>
      <KpiStrip figures={linkedFigures(record.linked)} />
      <div className="panel-actions">
        <SecondaryButton label="Open full record" onClick={() => navigate(path)} />
        {mayEdit && <SecondaryButton label="Edit" onClick={() => { requestEditOf(card.id); navigate(path); }} />}
      </div>
    </>
  );
}

interface StakeholderPanelProps {
  card: StakeholderCard;
  overlay: boolean;
  /** True when the row was chosen from the keyboard: focus moves into the panel so its content is next. */
  takeFocus: boolean;
  onClose: () => void;
}

export function StakeholderPanel({ card, overlay, takeFocus, onClose }: StakeholderPanelProps) {
  const client = useRegisterClient();
  const body = useRef<HTMLDivElement>(null);
  const { state, tryAgain } = useRegisterRead(`panel:${card.kind}:${card.id}`, () => (
    card.kind === "person" ? personSummary(client, card.id) : organisationSummary(client, card.id)
  ));

  useEffect(() => {
    if (takeFocus) body.current?.focus();
  }, [card.id, takeFocus]);

  return (
    <DetailPanel label={`Details of ${card.displayName}`} overlay={overlay} onClose={onClose}>
      <div className="panel-body" ref={body} tabIndex={-1}>
        <div className="panel-header">
          <Avatar name={card.displayName} besideName />
          <div>
            <h2 className="panel-name">{card.displayName}</h2>
            <p className="panel-marks">
              <StakeholderStatus personStatus={card.personStatus} organisationStatus={card.organisationStatus} />
              {/* The trust strip below shows the sensitivity, and it is shown once. */}
              <StakeholderMarks archived={card.archived} unverified={card.unverified} sensitivity={card.sensitivity} showSensitivity={false} />
            </p>
          </div>
        </div>
        <ReadStateView state={state} tryAgain={tryAgain}>
          {(summary) => <PanelContent card={card} summary={summary} />}
        </ReadStateView>
      </div>
    </DetailPanel>
  );
}

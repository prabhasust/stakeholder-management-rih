// The register's state marks (F-014 FR-005, FR-022, FR-024; NFR-UX-04; UI-01 to UI-03): a person's or organisation's
// status, "Archived", "Unverified" and the sensitivity badge. Each is an icon and a word together, so no state is
// shown by colour alone. Used on the card, the table row and the record page alike, so all three say the same.
import "../../shared/components/primitives.css";
import { Icon, type IconName } from "../../shared/components/Icon";
import { SensitivityBadge, type SensitivityLevel } from "../../shared/components/SensitivityBadge";
import { StatusChip } from "../../shared/components/StatusChip";
import { PERSON_STATUS_TONES } from "../../shared/components/status-tones";
import { RelationshipStatusChip } from "../relationships/RelationshipStatusPill";
import type { StakeholderCard } from "./register-client";
import "./register.css";

/** The status of a person ("Active", "Moved", "Left") or an organisation (its status value's name). */
export function StakeholderStatus({ personStatus, organisationStatus }: { personStatus?: string; organisationStatus?: { name: string } | null }) {
  const status = personStatus !== undefined
    ? PERSON_STATUS_TONES[personStatus] ?? { tone: "steady" as const, word: personStatus }
    : { tone: "steady" as const, word: organisationStatus?.name ?? "No status" };
  return <span data-testid="stakeholder-status"><StatusChip tone={status.tone} word={status.word} /></span>;
}

/** A mark that is an icon and a word, with the test id that names it. */
function WordMark({ testId, icon, word }: { testId: string; icon: IconName; word: string }) {
  return (
    <span data-testid={testId} className="chip">
      <Icon name={icon} />
      <span>{word}</span>
    </span>
  );
}

/**
 * "Archived", "Unverified" and the sensitivity badge for a restricted or sensitive record. A record page turns the badge
 * off (`showSensitivity={false}`): its trust strip already shows the sensitivity, and it is shown once (FR-017).
 */
export function StakeholderMarks({ archived, unverified, sensitivity, showSensitivity = true }: { archived: boolean; unverified: boolean; sensitivity: string; showSensitivity?: boolean }) {
  return (
    <>
      {showSensitivity && sensitivity !== "general" && <span data-testid="badge-sensitivity"><SensitivityBadge level={sensitivity as SensitivityLevel} /></span>}
      {archived && <WordMark testId="badge-archived" icon="cooling" word="Archived" />}
      {unverified && <WordMark testId="badge-unverified" icon="error" word="Unverified" />}
    </>
  );
}

/**
 * Every mark of one card, in one place. F-025 (CR-F025-03 part B) puts the relationship status chip where the record's own
 * status chip was: an icon and a word, "Not assessed" for none, and "Hidden" with a lock for a caller without the profile.
 */
export function CardMarks({ card }: { card: StakeholderCard }) {
  return (
    <span className="register-marks">
      <RelationshipStatusChip status={card.relationshipStatus ?? null} />
      <StakeholderMarks archived={card.archived} unverified={card.unverified} sensitivity={card.sensitivity} />
    </span>
  );
}

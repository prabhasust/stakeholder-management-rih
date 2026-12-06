// The register's state marks (F-014 FR-005, FR-022, FR-024; NFR-UX-04; UI-01 to UI-03): a person's or organisation's
// status, "Archived", "Unverified" and the sensitivity badge. Each is an icon and a word together, so no state is
// shown by colour alone. Used on the card, the table row and the record page alike, so all three say the same.
import { chipStyle } from "../../shared/components/chip-style";
import { Icon, type IconName } from "../../shared/components/Icon";
import { SensitivityBadge, type SensitivityLevel } from "../../shared/components/SensitivityBadge";
import { StatusChip, type StatusTone } from "../../shared/components/StatusChip";
import type { StakeholderCard } from "./register-client";

const PERSON_STATUS: Record<string, { tone: StatusTone; word: string }> = {
  active: { tone: "good", word: "Active" },
  moved: { tone: "cooling", word: "Moved" },
  left: { tone: "steady", word: "Left" },
};

/** The status of a person ("Active", "Moved", "Left") or an organisation (its status value's name). */
export function StakeholderStatus({ personStatus, organisationStatus }: { personStatus?: string; organisationStatus?: { name: string } | null }) {
  const status = personStatus !== undefined
    ? PERSON_STATUS[personStatus] ?? { tone: "steady" as const, word: personStatus }
    : { tone: "steady" as const, word: organisationStatus?.name ?? "No status" };
  return <span data-testid="stakeholder-status"><StatusChip tone={status.tone} word={status.word} /></span>;
}

/** A mark that is an icon and a word, with the test id that names it. */
function WordMark({ testId, icon, word }: { testId: string; icon: IconName; word: string }) {
  return (
    <span data-testid={testId} style={chipStyle("var(--color-text)")}>
      <Icon name={icon} />
      <span>{word}</span>
    </span>
  );
}

/** "Archived", "Unverified" and the sensitivity badge for a restricted or sensitive record. */
export function StakeholderMarks({ archived, unverified, sensitivity }: { archived: boolean; unverified: boolean; sensitivity: string }) {
  return (
    <>
      {sensitivity !== "general" && <span data-testid="badge-sensitivity"><SensitivityBadge level={sensitivity as SensitivityLevel} /></span>}
      {archived && <WordMark testId="badge-archived" icon="cooling" word="Archived" />}
      {unverified && <WordMark testId="badge-unverified" icon="error" word="Unverified" />}
    </>
  );
}

/** Every mark of one card, in one place. */
export function CardMarks({ card }: { card: StakeholderCard }) {
  return (
    <span style={{ display: "inline-flex", gap: "var(--space-1)", flexWrap: "wrap" }}>
      <StakeholderStatus personStatus={card.personStatus} organisationStatus={card.organisationStatus} />
      <StakeholderMarks archived={card.archived} unverified={card.unverified} sensitivity={card.sensitivity} />
    </span>
  );
}

// F-025 T054 (FR-017, FR-020, FR-024, NFR-UX-04; contracts/relationship-screens-ui.md): how a relationship status is
// shown wherever it appears. A status is an icon and a word together, so colour is never the only signal. The colour
// comes from the shared status pill through RELATIONSHIP_STATUS_TONES, the one mapping. Not assessed, and Hidden (a
// caller who may not see assessments), are a plain chip in the neutral card colour: a missing value must never look like
// a status.
import { Icon } from "../../shared/components/Icon";
import { StatusPill } from "../../shared/components/StatusPill";
import { RELATIONSHIP_STATUS_TONES, type StatusTone } from "../../shared/components/status-tones";
import type { RelationshipStatus } from "./relationship-client";

/** The status as its tone-table entry. `null` is a masked status (the backend sent no value). */
function entryOf(status: RelationshipStatus | null) {
  return RELATIONSHIP_STATUS_TONES[status ?? "hidden"];
}

function StatusBody({ status, lead, testId }: { status: RelationshipStatus | null; lead?: string; testId: string }) {
  const { tone, word, icon } = entryOf(status);
  const words = lead === undefined ? word : `${lead} ${word}`;
  if (tone === "neutral") {
    return (
      <span className="chip" data-testid={testId}>
        <Icon name={icon} />
        <span>{words}</span>
      </span>
    );
  }
  return (
    <span data-testid={testId}>
      <StatusPill tone={tone as StatusTone} word={words} />
    </span>
  );
}

/** The pill of a person or organisation page; `owner` leads it with "Owner-assessed:" (FS-PRI-06). */
export function RelationshipStatusPill({ status, owner = false }: { status: RelationshipStatus | null; owner?: boolean }) {
  return <StatusBody status={status} lead={owner ? "Owner-assessed:" : undefined} testId="relationship-status-pill" />;
}

/** The chip on a list card: the same icon and word, with no lead. */
export function RelationshipStatusChip({ status }: { status: RelationshipStatus | null }) {
  return <StatusBody status={status} testId="relationship-status-chip" />;
}

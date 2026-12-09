// What the hover preview card shows of a person or an organisation (F-050 FR-016). Loaded when a card is first opened
// (register-session.tsx), so it is not part of the first load.
import type { PreviewData } from "../../shared/components/preview-context";
import { PERSON_STATUS_TONES } from "../../shared/components/status-tones";
import type { StakeholderCardView } from "./register-client";

/** The card view as the preview card shows it: a status in words, and the masked fields named, never their values. */
export function previewDataOf(card: StakeholderCardView): PreviewData {
  const status = card.personStatus !== undefined
    ? PERSON_STATUS_TONES[card.personStatus] ?? { tone: "steady" as const, word: card.personStatus }
    : card.organisationStatus !== undefined && card.organisationStatus !== null
      ? { tone: "steady" as const, word: card.organisationStatus.name }
      : undefined;
  return {
    kind: card.kind,
    id: card.id,
    name: card.displayName,
    positionTitle: card.positionTitle,
    organisationName: card.kind === "person" ? card.organisation?.name : undefined,
    organisationType: card.organisationType?.name,
    parentName: card.kind === "organisation" ? card.organisation?.name : undefined,
    status,
    ownerName: card.primaryOwner?.displayName,
    sensitivity: card.sensitivity,
    trust: card.trust,
    maskedFields: card.maskedFields,
  };
}

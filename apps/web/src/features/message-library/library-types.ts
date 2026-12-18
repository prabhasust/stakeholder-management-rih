// F-022: the shapes of the position doors, as `contracts/issues-positions-bff.openapi.yaml` gives them (PositionCard, PositionView,
// ApprovedVersionView, OpenVersionView). Written by hand for the reason given in `issues/issues-types.ts`; the names are the contract's.
export type PositionTypeCode = "position-statement" | "key-message" | "template" | "question-handling-note";
export type ViewerStatus = "draft" | "in-review" | "approved" | "retired" | "discarded";
type SensitivityLevel = "general" | "sensitive" | "restricted";

export interface HubUserRef { id: string; displayName: string }
export interface OpenVersionMarker { number: number; status: "draft" | "in-review" }

export interface PositionCard {
  id: string; title: string; positionType: PositionTypeCode; issue: { id: string; title: string } | null; viewerStatus: ViewerStatus;
  openVersion?: OpenVersionMarker; nextReviewDate?: string | null; reviewOverdue: boolean; sensitivity: SensitivityLevel;
}
export interface PositionCardPage { items: PositionCard[]; nextCursor?: string }

export interface ApprovedVersionView {
  id: string; number: number; title: string; wording: string; approvedBy: HubUserRef; approvedOn: string; current: boolean;
}

export interface OpenVersionView {
  id: string; version: string; number: number; status: "draft" | "in-review"; title: string; positionType: PositionTypeCode; issue?: string | null;
  wording: string; authors: HubUserRef[]; submittedBy?: HubUserRef; submittedOn?: string; submissionNumber: number;
  returnComment?: string | null; returnKind?: "approver-return" | "owner-return" | null; returnedBy?: HubUserRef | null; returnedOn?: string | null;
}

export type PositionAction =
  | "new-version" | "edit-draft" | "submit" | "approve" | "return" | "return-to-draft" | "discard" | "name-approver" | "change-owner"
  | "change-review-date" | "link" | "retire" | "reclassify";

export interface LinkedPositionPerson { person: string; displayName: string; role: { id: string; name: string; retired: boolean }; organisation: { id: string; name: string } | null }

export interface PositionView {
  id: string; version: string; title: string; positionType: PositionTypeCode; issue?: { id: string; title: string } | null; viewerStatus: ViewerStatus;
  openVersion?: OpenVersionMarker; owner: HubUserRef; approver?: HubUserRef | null; nextReviewDate?: string | null; reviewOverdue: boolean;
  sensitivity: SensitivityLevel; currentApproved?: ApprovedVersionView | null; history: ApprovedVersionView[]; openDraft?: OpenVersionView;
  retiredBy?: HubUserRef; retiredOn?: string; people: LinkedPositionPerson[]; allowedActions: PositionAction[];
}

/** The library's filters and its page. Only the ones given are sent. */
export interface PositionListQuery {
  issue?: string; positionType?: string; status?: string; reviewOverdue?: boolean; mine?: boolean; stakeholderRole?: string; clientRole?: string;
  cursor?: string; pageSize?: number;
}

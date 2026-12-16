// F-022 T036 (FR-014, FR-020, FR-021, FR-038; data-model sections 2.1 and 2.2): every change a position version or a position row may go
// through, as plain data, so the write doors and their tests ask one place. The store refuses everything else (RS-21, RS-22); this is the
// hub's own copy, used to refuse early with the right reason and to say what a screen may offer.
export type VersionStatus = "draft" | "in-review" | "approved" | "discarded";
export type PositionStatus = "never-approved" | "approved" | "retired";

/** How a version moves: the action the caller names. `create` has no earlier status. */
export type VersionMove = "create" | "update" | "submit" | "approve" | "return" | "return-to-draft" | "discard" | "discard-open-draft";

interface Transition { move: VersionMove; from: VersionStatus | undefined; to: VersionStatus }

/** Data-model section 2.1. Nothing leaves `approved` or `discarded`, and an `in-review` version is never discarded (FR-014, F2). */
export const VERSION_TRANSITIONS: readonly Transition[] = [
  { move: "create", from: undefined, to: "draft" },
  { move: "update", from: "draft", to: "draft" },
  { move: "submit", from: "draft", to: "in-review" },
  { move: "approve", from: "in-review", to: "approved" },
  { move: "return", from: "in-review", to: "draft" },
  { move: "return-to-draft", from: "in-review", to: "draft" },
  { move: "discard", from: "draft", to: "discarded" },
  { move: "discard-open-draft", from: "draft", to: "discarded" },
];

/** The status a move gives, or undefined when the move is not allowed from that status. */
export function versionStatusAfter(move: VersionMove, from: VersionStatus | undefined): VersionStatus | undefined {
  return VERSION_TRANSITIONS.find((transition) => transition.move === move && transition.from === from)?.to;
}

/** A version is open while it is a Draft or In review; at most one is open on a position (P-01). */
export const isOpenVersion = (status: unknown): boolean => status === "draft" || status === "in-review";

/** Data-model section 2.2: the one way each position-row column changes. A column absent here is changed by no caller. */
export const POSITION_ROW_CHANGES = {
  /** Only `approve` sets these, and the store's reset when a never-approved position restarts (section 2.1). */
  approveOnly: ["title", "positionType", "issue", "currentApprovedVersion", "status"],
  /** Only the action `name-approver`. */
  approverAction: ["approver"],
  /** An update by someone who may update the position (and is in the open version's audience when one is open). */
  update: ["nextReviewDate", "responsiblePerson"],
  /** Only F-006's scope-change action. */
  scopeChange: ["scope", "sensitivity"],
} as const;

/** FR-021: a position is retired only with a current approved version and no open version; never when never approved; final. */
export function mayRetire(positionStatus: unknown, hasCurrentApprovedVersion: boolean, hasOpenVersion: boolean): boolean {
  return positionStatus === "approved" && hasCurrentApprovedVersion && !hasOpenVersion;
}

/** FR-020: the owner changes only while no version is open. */
export const mayChangeOwner = (hasOpenVersion: boolean): boolean => !hasOpenVersion;

/**
 * A new version starts from the current approved wording of an approved position with no open version, or blank on a never-approved position
 * whose every version is discarded (the owner only). Never on a retired position.
 */
export function newVersionKind(positionStatus: unknown, hasOpenVersion: boolean, everyVersionDiscarded: boolean): "from-approved" | "blank" | undefined {
  if (hasOpenVersion || positionStatus === "retired") return undefined;
  if (positionStatus === "approved") return "from-approved";
  return positionStatus === "never-approved" && everyVersionDiscarded ? "blank" : undefined;
}

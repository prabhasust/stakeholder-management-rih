// When a record matches the role lens (F-015 I-LENS-1). Pure: the caller reads the links as the signed-in user.
import type { RoleLensChoice } from "./lens-input";

export interface LensLink {
  /** The role this link holds, or null when the link has no role. */
  role: string | null;
  /** False for a link the signed-in user may not open; it must never make a record match (FR-010). */
  userMayOpen: boolean;
  /** True while the role is only an AI suggestion nobody has accepted (FR-001). */
  pendingSuggestion: boolean;
}

function someLinkHolds(links: readonly LensLink[], role: string): boolean {
  return links.some((link) => link.userMayOpen && !link.pendingSuggestion && link.role === role);
}

/** The two roles may be held by different links of the same record. "Any" (null) asks nothing. */
export function recordMatchesLens(links: readonly LensLink[], lens: RoleLensChoice): boolean {
  const internalHeld = lens.internalRole === null || someLinkHolds(links, lens.internalRole);
  const externalHeld = lens.externalRole === null || someLinkHolds(links, lens.externalRole);
  return internalHeld && externalHeld;
}

/** The ids of the matching records, each once, in the order given (the list keeps its own order). */
export function recordIdsMatchingLens(records: readonly { id: string; links: readonly LensLink[] }[], lens: RoleLensChoice): string[] {
  return records.filter((record) => recordMatchesLens(record.links, lens)).map((record) => record.id);
}

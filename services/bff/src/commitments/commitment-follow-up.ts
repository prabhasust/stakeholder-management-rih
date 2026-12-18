// F-021 T031 (FR-003, FS-INT-03): fills the interaction page's "add-commitment" place that F-016 left empty. The place names the
// kind of record it creates, so the page offers it only to a user whose own F-006 `create` right lets them make a commitment
// where the interaction is. No role is named here (the Executive is refused by F-006, not by this file).
import { registerFollowUpPlace } from "../interactions/follow-up-places";

/** Fills the place. Returns the way to empty it again (a test uses it; the server never does). */
export function registerCommitmentFollowUp(): () => void {
  return registerFollowUpPlace({ place: "add-commitment", table: "commitment" });
}

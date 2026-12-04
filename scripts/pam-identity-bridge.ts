// The bridge from the privileged access mock to the identity mock (F-009 T053; FR-027, R-06; Q7). When an elevation
// changes the support group in the PAM mock, the same change is applied to the identity mock's run through its own
// `applyDirectoryChange`, and logged there like any other directory change. Mock to mock only: no hub code is in the
// path, and the hub's pick-up never reads the support group (CON-01 refuses it). Simulated mode only.
import { randomUUID } from "node:crypto";
import type { IdentityRunState } from "../mocks/identity/identity-run-state";
import type { SupportGroupChange } from "../mocks/sys-012-privileged-access";

export function bridgeSupportGroupToIdentity(identityRun: () => IdentityRunState): (change: SupportGroupChange) => void {
  return (change) => {
    const state = identityRun();
    const outcome = state.applyDirectoryChange({ directoryObjectId: change.user, change: change.change, groupId: change.supportGroupId });
    // Ids and the outcome only, as the identity mock's own change route logs them.
    state.record({
      requestIdentifier: `pam-bridge-${randomUUID()}`,
      operationId: "applyDirectoryChange",
      outcome: outcome.kind === "ok" ? (outcome.value.applied ? "applied" : "already_in_effect") : `refused:${outcome.kind}`,
    });
  };
}

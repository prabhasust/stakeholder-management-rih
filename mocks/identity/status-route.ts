// getIdentityMockStatus: the status page and the request log (FR-011, FR-021, SIM-MCK-07, SIM-MCK-12, SIM-MCK-17, SIM-M365-05).
// The log holds the operation, the outcome and, for a refused sign-in, the error code and request identifier.
// It never holds the account name typed into the sign-in page, because the state's log has no field for it.
import type { MockRunManager } from "../shared/run-manager";
import type { RequestContext } from "./request-context";

// 1.1.0 (F-009, ADR-005): the directory change operation and the account-state reads.
export const MOCK_VERSION = "1.1.0";
// The date the Microsoft identity platform v2.0 and Graph v1.0 shapes in the contract were copied (mock-specification-identity.md).
export const INTERFACE_COPIED_ON = "2026-12-01";

/** What this mock does not do, so nobody mistakes a pass here for proof about Entra ID (mock-specification-identity.md section 6). */
export const LEFT_OUT: readonly string[] = [
  "Multi-factor authentication, Conditional Access and device rules; confirmed by IT-01 and a person",
  "Refresh tokens and silent renewal; confirmed by a person in sandbox",
  "Group-claim overage (large group counts); confirmed by a person in sandbox",
  "Real throttling thresholds; confirmed by a person in sandbox",
  "Delta queries, $filter, $search and $expand; CON-01 does not use them",
  "Consent prompts and admin consent; confirmed by the security lead in sandbox",
  "Guest (B2B) accounts in the seed; a guest token comes from issueTestToken with guestAccount",
];

/** What a pass here can never show about a real directory change (F-009 FR-016, SIM-MCK-07, SIM §13). */
export const CANNOT_PROVE: readonly string[] = [
  "How fast a real directory change reaches the platform (token issue, SharePoint and Dataverse group evaluation)",
  "How platform teams tied to directory groups (Dataverse group teams, SharePoint groups) follow a change",
];

export function getIdentityMockStatus(context: RequestContext, manager: MockRunManager): void {
  // The call is logged before the reply is built, so the status page shows its own line.
  context.record("ok");
  const { state } = context;
  context.json(200, {
    mockVersion: MOCK_VERSION,
    copiesInterface: {
      identityPlatform: "Microsoft identity platform v2.0 endpoints",
      graph: "Microsoft Graph v1.0",
      copiedOn: INTERFACE_COPIED_ON,
    },
    leftOut: [...LEFT_OUT],
    cannotProve: [...CANNOT_PROVE],
    seed: {
      seedName: "sys-001",
      packVersion: state.packVersion,
      nameScreeningStatus: state.nameScreeningStatus,
      userCount: state.users.length,
      groupCount: state.groups.length,
      membershipCount: state.memberships.length,
    },
    faultMode: manager.getRun(context.runId)?.faultMode ?? "none",
    requestLog: state.readRequestLog(),
  });
}

// Every SaaS route is for a hub administrator only (FR-012, FR-018; contracts/saas-bff.openapi.yaml). The decision is
// F-006's, read from the current settings on every call, before anything else is looked at.
import { accessOf, decideAction, type RecordFacts } from "../../../../packages/access-model";
import type { AccessSettingsReader } from "../access/access-settings-reader";
import { logRefusal } from "../access/refusal-log";
import type { BackendAccessServices } from "../api/me-access-route";
import type { ProblemKind } from "../api/problem";
import type { VerifiedClaims } from "../auth/token-verifier";

export interface SaasCaller {
  claims: VerifiedClaims;
  requestId: string;
}

export interface AdministratorCheck {
  access: BackendAccessServices;
  settingsReader: AccessSettingsReader;
}

/** Changing hub-wide configuration is the grant only `hub_administrator` holds (F-006 data-model §2). */
const INTEGRATION_CONFIGURATION: RecordFacts = {
  table: "srih_setting", kindClass: "configuration", scope: "hub-wide", sensitivity: "general", hasParent: false, isLink: false,
};

/** Undefined when the caller is a hub administrator; otherwise the problem to give, a refusal already logged. */
export async function refusalOfNonAdministrator(
  check: AdministratorCheck, caller: SaasCaller, action: "read" | "export",
): Promise<ProblemKind | undefined> {
  const token = check.access.storeTokenFor(caller.claims);
  if (token === undefined) return "unavailable";
  const store = check.access.gateway.forUser({ reference: caller.claims.oid, token }, caller.requestId);
  const settings = await check.settingsReader.read(store);
  if (settings.kind === "store-unavailable") return "unavailable";
  const decision = decideAction(accessOf(caller.claims.groups, settings, caller.claims.oid), "edit", INTEGRATION_CONFIGURATION);
  if (decision.allowed) return undefined;
  const logged = await logRefusal(check.access, {
    objectId: caller.claims.oid, requestId: caller.requestId, action, receipt: decision.receipt,
  });
  return logged ? "not_allowed" : "log_unavailable";
}

// F-032 test support (T104): change the scope or level of a commitment through the backend's own scope-change port, as a seeded
// S&E lead would through F-049's door (RS-50 then reaches the notification rows of the record in the same step). Synthetic data only.
import { randomUUID } from "node:crypto";
import type { CallContext } from "../../connectors/record-store/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import type { StartedSystem } from "../helpers/started-system";
import { hubUser } from "./seed-rows";

/** A seeded S&E lead who is cleared to restricted in Network, so may move a Network record to any level. */
export function aNetworkLead(system: StartedSystem): string {
  const ids = Object.keys(system.recordsMock.run.tokens).filter((id) => /^[0-9a-f-]{36}$/.test(id));
  const lead = ids.find((id) => {
    const entry = hubUser(id);
    return entry.groupIds.length > 0 && entry.scopes.includes("network") && entry.clearance.network === "restricted" && entry.roles.includes("se_lead" as never);
  });
  if (lead === undefined) throw new Error("No seeded S&E lead is cleared to restricted in Network.");
  return lead;
}

/** Moves one commitment to the given scope and level as the lead. Returns the port's own result. */
export async function reclassifyCommitment(
  system: StartedSystem, commitmentId: string, lead: string,
  target: { scope: "network" | "retail-facing"; sensitivity: "general" | "sensitive" | "restricted" },
) {
  const { access } = system.backendParts();
  const entry = hubUser(lead);
  const token = access.storeTokenFor({ oid: entry.hubUserId, groups: entry.groupIds } as never);
  if (token === undefined || access.scopeChanges === undefined) throw new Error("The started system has no store token or scope-change port.");
  const version = system.records.readVersion("srih_commitments", commitmentId);
  if (version === undefined) throw new Error("The records mock has no such commitment.");
  const context: CallContext = { identity: { kind: "signed-in", reference: entry.hubUserId }, userToken: token, requestContext: createRequestContext() };
  return access.scopeChanges.changeScopeAndSensitivity(context, "commitment", commitmentId, version, target, { requestId: randomUUID() });
}

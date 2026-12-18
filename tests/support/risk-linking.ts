// F-023 T074: what the link and relation tests share. People and roles are looked up in the started system's own rows.
import type { RiskSettingsView } from "../../apps/web/src/features/risks/risk-client";
import { hubRowId } from "../../data/synthetic/hub-records";
import type { DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { f034RowIdsOf } from "./f034-admin-rows";
import { riskDoors } from "./risk-doors";
import { users, versionOfRisk } from "./risk-writes";

/** The store's number for the Retail-facing scope. */
const RETAIL = 100000001;

export function peopleOf(system: StartedSystem) {
  const rows = system.records.readRows("contacts");
  const idOf = (match: (row: (typeof rows)[number]) => boolean, what: string) => {
    const row = rows.find(match);
    if (!row) throw new Error(`No ${what} in the seed.`);
    return String(row.contactid);
  };
  return {
    /** A Network, General external person. */
    external: hubRowId("person", 1),
    internal: idOf((row) => row.fullname === "Synth InternalNET", "Network internal person"),
    /** A Retail-facing person: hidden from a user who holds the Network scope only. */
    retail: idOf((row) => row.srih_persontype === "external" && row.srih_scope === RETAIL, "Retail-facing external person"),
  };
}

export async function rolesFor(system: StartedSystem) {
  const reply = await riskDoors.settings(system, await system.tokenFor(users().lead));
  const roles = (reply.body as unknown as RiskSettingsView).roles;
  const first = (side: "stakeholder" | "client", retired: boolean) => roles.find((role) => role.side === side && role.retired === retired);
  // F-034, merged after F-023, adds a second retired role ("Former Advisor") that only its hidden-link case carries
  // (FR-033, data-model.md section 11). It is left out by id, so "the" retired role is still the pack's earlier one.
  const f034Roles = f034RowIdsOf("srih_roles", "srih_roleid");
  return { stakeholder: first("stakeholder", false)!, client: first("client", false)!, retired: roles.find((role) => role.retired && !f034Roles.has(role.id)) };
}

export async function addTo(system: StartedSystem, profile: string, riskId: string, tail: "/people" | "/related", body: unknown): Promise<DoorReply> {
  return riskDoors.change(system, await system.tokenFor(users()[profile]), "POST", `/${riskId}${tail}`, body);
}

export async function endOn(system: StartedSystem, profile: string, riskId: string, tail: string, version: string): Promise<DoorReply> {
  return riskDoors.change(system, await system.tokenFor(users()[profile]), "POST", `/${riskId}${tail}/end`, undefined, { version });
}

export const fieldOf = (reply: DoorReply) => [reply.status, (reply.body as { field?: string }).field];

/** A problem body without the request id, which differs for every request. */
export function bodyOf(reply: DoorReply): Record<string, unknown> {
  const { requestId: _requestId, ...rest } = reply.body as Record<string, unknown>;
  return rest;
}

export { versionOfRisk };

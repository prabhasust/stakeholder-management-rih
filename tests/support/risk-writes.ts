// F-023: one ready-made call for each of the thirteen changing risk doors and the six reading ones, shared by the
// cross-door tests (faults, store calls, observability). Each call is prepared on a started system before a fault is
// set, so the versions it needs are read while the store is well. Test-only.
import type { RiskRecordView } from "../../apps/web/src/features/risks/risk-client";
import { hubRowId } from "../../data/synthetic/hub-records";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { laidRisk, riskDoors, riskLayout, type WriteHeaders } from "./risk-doors";

export const users = () => riskLayout().userIds;

/** An active risk category of the pack. */
export const activeCategoryId = () => riskLayout().categories.find((category) => category.parentId !== null && category.active)!.id;

export const newRiskBody = (changes: Record<string, unknown> = {}) => ({
  title: "Briefing dates may move", category: activeCategoryId(), likelihood: 2, consequence: 3,
  owner: users().lead, scope: "network", sensitivity: "general", ...changes,
});

/** The risk's page as the given token reads it now. */
export async function pageOf(system: StartedSystem, token: string, riskId: string) {
  const reply = await riskDoors.get(system, token, riskId);
  if (reply.status !== 200) throw new Error(`Risk ${riskId} could not be read: ${reply.status} ${reply.text}`);
  return reply.body as unknown as RiskRecordView;
}

export const versionOfRisk = async (system: StartedSystem, token: string, riskId: string) => String((await pageOf(system, token, riskId)).version);

/** The stored rows that say what a risk write did: if none of these differ, nothing was written. */
export function storedState(system: StartedSystem): string {
  const sets = ["srih_risks", "srih_riskescalations", "srih_escalationevents", "srih_riskrelations", "srih_stakeholderlinks", "srih_settings"];
  return JSON.stringify(sets.map((entitySet) => system.records.readRows(entitySet)));
}

export interface WriteCase {
  door: string;
  /** The status the door gives when the write succeeds. */
  success: 200 | 201;
  user: () => string;
  prepare: (system: StartedSystem, token: string) => Promise<() => Promise<DoorReply>>;
}

type Method = "POST" | "PUT" | "PATCH";

const send = (system: StartedSystem, token: string, method: Method, path: string, body: unknown, options: WriteHeaders = {}) => () =>
  riskDoors.change(system, token, method, path, body, options);

/** A write on one risk with its current version as If-Match. */
async function versioned(system: StartedSystem, token: string, riskCase: string, method: Method, tail: string, body: unknown) {
  const id = laidRisk(riskCase).id;
  return send(system, token, method, `/${id}${tail}`, body, { version: await versionOfRisk(system, token, id) });
}

export const WRITE_CASES: readonly WriteCase[] = [
  { door: "createRisk", success: 201, user: () => users().lead, prepare: async (system, token) => send(system, token, "POST", "", newRiskBody()) },
  { door: "updateRisk", success: 200, user: () => users().lead, prepare: (system, token) => versioned(system, token, "RSK-READY", "PATCH", "", { actions: "Ask for a second meeting." }) },
  { door: "changeRiskOwner", success: 200, user: () => users().lead, prepare: (system, token) => versioned(system, token, "RSK-READY", "PUT", "/owner", { owner: users().lead }) },
  { door: "closeRisk", success: 200, user: () => users().lead, prepare: (system, token) => versioned(system, token, "RSK-OWN-ENGAGER", "POST", "/close", undefined) },
  { door: "archiveRisk", success: 200, user: () => users().lead, prepare: (system, token) => versioned(system, token, "RSK-OWN-ENGAGER", "POST", "/archive", undefined) },
  { door: "escalateRisk", success: 200, user: () => users().lead, prepare: (system, token) => versioned(system, token, "RSK-READY", "PUT", "/escalation", { level: "elt" }) },
  { door: "clearRiskEscalation", success: 200, user: () => users().lead, prepare: (system, token) => versioned(system, token, "RSK-ESC-ELT", "POST", "/escalation/clear", { note: "The question was answered." }) },
  {
    door: "addRiskPersonLink", success: 201, user: () => users().lead,
    prepare: async (system, token) => send(system, token, "POST", `/${laidRisk("RSK-OWN-ENGAGER").id}/people`, { person: hubRowId("person", 1), role: riskLayout().roleIds.Regulator }),
  },
  {
    door: "endRiskPersonLink", success: 200, user: () => users().lead,
    prepare: async (system, token) => {
      const id = laidRisk("RSK-READY").id;
      const link = (await pageOf(system, token, id)).people[0] as { linkId: string; version: string };
      return send(system, token, "POST", `/${id}/people/${link.linkId}/end`, undefined, { version: link.version });
    },
  },
  {
    door: "addRiskRelation", success: 201, user: () => users().lead,
    prepare: async (system, token) => send(system, token, "POST", `/${laidRisk("RSK-OWN-ENGAGER").id}/related`, { table: "issue", record: hubRowId("issue", 1) }),
  },
  {
    door: "endRiskRelation", success: 200, user: () => users().lead,
    prepare: async (system, token) => {
      const id = laidRisk("RSK-READY").id;
      const relation = (await pageOf(system, token, id)).related[0] as { relationId: string; version: string };
      return send(system, token, "POST", `/${id}/related/${relation.relationId}/end`, undefined, { version: relation.version });
    },
  },
  {
    door: "changeRiskMatrix", success: 200, user: () => users().admin,
    prepare: async (system, token) => {
      const settings = (await riskDoors.settings(system, token)).body as { matrixVersion: string };
      return send(system, token, "PUT", "/settings/matrix", riskLayout().matrices["cell-moved"], { version: settings.matrixVersion });
    },
  },
  {
    door: "changeEscalationContacts", success: 200, user: () => users().admin,
    prepare: async (system, token) => {
      const list = (await riskDoors.contacts(system, token, "elt")).body as { version: string };
      return send(system, token, "PUT", "/settings/escalation-contacts/elt", { contacts: [users().lead] }, { version: list.version });
    },
  },
];

export interface ReadCase {
  door: string;
  user: () => string;
  call: (system: StartedSystem, token: string) => Promise<DoorReply>;
}

export const READ_CASES: readonly ReadCase[] = [
  { door: "listRisks", user: () => users().lead, call: (system, token) => riskDoors.list(system, token, { status: "all", pageSize: 100 }) },
  { door: "getRiskMatrix", user: () => users().lead, call: (system, token) => riskDoors.matrix(system, token) },
  { door: "listEscalatedRisks", user: () => users().lead, call: (system, token) => riskDoors.escalated(system, token) },
  { door: "getRiskSettings", user: () => users().lead, call: (system, token) => riskDoors.settings(system, token) },
  { door: "getEscalationContacts", user: () => users().admin, call: (system, token) => riskDoors.contacts(system, token, "elt") },
  { door: "getRisk", user: () => users().lead, call: (system, token) => riskDoors.get(system, token, laidRisk("RSK-READY").id) },
];

/** A GET of any risk path, for a test that builds its own query. */
export const riskGet = (system: StartedSystem, token: string, pathAndQuery: string) => callBackend(system, token, "GET", `/api/v1/risks${pathAndQuery}`);

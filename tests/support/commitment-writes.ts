// F-021: one ready-made call for each changing commitment door and each reading one, shared by the cross-door tests
// (faults, store calls, observability). Each call is prepared on a started system before a fault is set, so the versions it
// needs are read while the store is well. Test-only. Each door task adds its own cases.
import { request as httpsRequest } from "node:https";
import type { CommitmentRecordView } from "../../services/bff/src/commitments/commitment-page";
import type { AccessBackend } from "./access-backend";
import { seededUsersWithGroups } from "./seeded-access-settings";
import { removeRoleMapping } from "./setting-rows";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { hubRowId } from "../../data/synthetic/hub-records";
import { commitmentDoors, commitmentLayout, laidCommitment, type WriteHeaders } from "./commitment-doors";

export const users = () => commitmentLayout().userIds;

const DAY = 24 * 60 * 60 * 1000;
/** A due date some days from today, as the mock's own calendar reads it. */
export const dateInDays = (days: number) => new Date(Date.now() + days * DAY).toISOString().slice(0, 10);

export const newCommitmentBody = (changes: Record<string, unknown> = {}) => ({
  title: "Send the revised timetable", madeBy: "client", owner: users().lead, dueDate: dateInDays(14), status: "open",
  scope: "network", sensitivity: "general", ...changes,
});

/** The commitment's page as the given token reads it now. */
export async function pageOf(system: StartedSystem, token: string, commitmentId: string) {
  const reply = await commitmentDoors.get(system, token, commitmentId);
  if (reply.status !== 200) throw new Error(`Commitment ${commitmentId} could not be read: ${reply.status} ${reply.text}`);
  return reply.body as unknown as CommitmentRecordView;
}

export const versionOfCommitment = async (system: StartedSystem, token: string, commitmentId: string) => String((await pageOf(system, token, commitmentId)).version);

/** The stored rows that say what a commitment write did: if none of these differ, nothing was written. */
export function storedState(system: StartedSystem): string {
  const sets = ["srih_commitments", "srih_commitmenthistories", "srih_links", "srih_settings"];
  return JSON.stringify(sets.map((entitySet) => system.records.readRows(entitySet)));
}

export interface WriteCase {
  door: string;
  /** The status the door gives when the write succeeds. */
  success: 200 | 201;
  user: () => string;
  prepare: (system: StartedSystem, token: string) => Promise<() => Promise<DoorReply>>;
}

type Method = "POST" | "PUT" | "PATCH" | "DELETE";

const send = (system: StartedSystem, token: string, method: Method, path: string, body: unknown, options: WriteHeaders = {}) => () =>
  commitmentDoors.change(system, token, method, path, body, options);

/** A write on one commitment with its current version as If-Match. */
async function versioned(system: StartedSystem, token: string, commitmentCase: string, method: Method, tail: string, body: unknown) {
  const id = laidCommitment(commitmentCase).id;
  return send(system, token, method, `/${id}${tail}`, body, { version: await versionOfCommitment(system, token, id) });
}

export const WRITE_CASES: readonly WriteCase[] = [
  { door: "createCommitment", success: 201, user: () => users().lead, prepare: async (system, token) => send(system, token, "POST", "", newCommitmentBody()) },
  { door: "updateCommitment", success: 200, user: () => users().lead, prepare: (system, token) => versioned(system, token, "COM-DUE-P8", "PATCH", "", { description: "Ask for a second meeting." }) },
  { door: "removeCommitment", success: 200, user: () => users().lead, prepare: (system, token) => versioned(system, token, "COM-OWN-STEWARD", "POST", "/remove", { removal: "soft-deleted" }) },
  { door: "restoreCommitment", success: 200, user: () => users().lead, prepare: (system, token) => versioned(system, token, "COM-SOFTDEL", "POST", "/restore", undefined) },
  { door: "changeCommitmentStatus", success: 200, user: () => users().lead, prepare: (system, token) => versioned(system, token, "COM-DUE-P7", "PUT", "/status", { status: "in-progress" }) },
  { door: "changeCommitmentOwner", success: 200, user: () => users().lead, prepare: (system, token) => versioned(system, token, "COM-DUE-P1", "PUT", "/owner", { owner: users().steward }) },
  { door: "changeConsultedAndInformed", success: 200, user: () => users().lead, prepare: (system, token) => versioned(system, token, "COM-DUE-0", "PUT", "/consulted-and-informed", { consulted: [], informed: [users().internalNetwork] }) },
  // A Network, General external person with a stakeholder-side role of the pack.
  {
    door: "addCommitmentPersonLink", success: 201, user: () => users().lead,
    prepare: async (system, token) => send(system, token, "POST", `/${laidCommitment("COM-DUE-P8").id}/people`, { person: hubRowId("person", 1), role: commitmentLayout().roleIds.Owner }),
  },
  {
    door: "endCommitmentPersonLink", success: 200, user: () => users().lead,
    prepare: async (system, token) => {
      const commitment = laidCommitment("COM-ROLES");
      const link = (await pageOf(system, token, commitment.id)).people[0];
      return send(system, token, "POST", `/${commitment.id}/people/${link.linkId}/end`, undefined, { version: link.version });
    },
  },
];

export interface ReadCase {
  door: string;
  user: () => string;
  call: (system: StartedSystem, token: string) => Promise<DoorReply>;
}

export const READ_CASES: readonly ReadCase[] = [
  { door: "getCommitment", user: () => users().lead, call: (system, token) => commitmentDoors.get(system, token, laidCommitment("COM-DUE-P8").id) },
  { door: "listCommitments", user: () => users().lead, call: (system, token) => commitmentDoors.list(system, token, { status: "all" }) },
  { door: "getCommitmentBoard", user: () => users().lead, call: (system, token) => commitmentDoors.board(system, token) },
  { door: "listRemovedCommitments", user: () => users().lead, call: (system, token) => commitmentDoors.removed(system, token) },
  { door: "getMyCommitmentsSummary", user: () => users().lead, call: (system, token) => commitmentDoors.summary(system, token) },
];

/** A GET of any commitment path, for a test that builds its own query. */
export const commitmentGet = (system: StartedSystem, token: string, pathAndQuery: string) => callBackend(system, token, "GET", `/api/v1/commitments${pathAndQuery}`);

/**
 * Takes every role of one seeded user off every hub group, straight in the records mock's settings, so the user's next
 * request finds no role (F-006 "no_role"). Used to show a repeat is decided again on the access the user has now.
 * `reset()` on the records run puts the seed back.
 */
export async function takeAllRolesFrom(system: StartedSystem, administrator: string, hubUserId: string): Promise<void> {
  const { baseUrl, certificatePem, run } = system.recordsMock;
  const call = (userId: string | undefined, method: string, path: string, options: { body?: unknown; headers?: Record<string, string> } = {}) =>
    new Promise<{ status: number; body: unknown }>((resolve, reject) => {
      const payload = options.body === undefined ? undefined : JSON.stringify(options.body);
      const request = httpsRequest(`${baseUrl}${path}`, {
        method, ca: certificatePem,
        headers: { authorization: `Bearer ${run.tokens[userId ?? ""]}`, ...(payload ? { "content-type": "application/json", "content-length": Buffer.byteLength(payload) } : {}), ...options.headers },
      }, (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () => { const text = Buffer.concat(chunks).toString("utf8"); resolve({ status: response.statusCode ?? 0, body: text ? JSON.parse(text) : undefined }); });
      });
      request.on("error", reject);
      if (payload) request.write(payload);
      request.end();
    });
  const world = { records: { call } } as unknown as AccessBackend;
  const user = seededUsersWithGroups().find((entry) => entry.hubUserId === hubUserId);
  if (user === undefined) throw new Error(`${hubUserId} is not a seeded hub user.`);
  for (const role of user.roles) await removeRoleMapping(world, { hubUserId: administrator }, role);
}

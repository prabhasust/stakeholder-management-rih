// F-034 T018: what the administration tests share. It calls each F-034 door on a started system as a seeded user
// (contracts/admin-bff.openapi.yaml, and CR-06's reorder door on F-014's reference-value route) and reads the
// administration answer key. Test-only: nothing here is loaded by the hub or a mock (T-ADKEY-03).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { sendRequest } from "../helpers/identity-mock-harness";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import type { AccessBackend } from "./access-backend";
import { seededUsersWithGroups } from "./seeded-access-settings";
import { storedSettingRows, writeSettingRow } from "./setting-rows";

const KEY_PATH = "data/synthetic/answer-key/admin-answer-key.json";

export interface DoorOutcome { hubUserId: string; operationId: string; expected: "allowed" | "refused"; status: number }
export interface AdminKey {
  packVersion: string;
  seededUsers: Array<{ hubUserId: string; roles: string[] }>;
  doorOutcomes: DoorOutcome[];
  [part: string]: unknown;
}

/** The administration answer key, read by a test only. */
export const adminKey = (): AdminKey => JSON.parse(readFileSync(KEY_PATH, "utf8")) as AdminKey;

/** The seeded users who hold a role. */
export const usersWithRole = (role: string): string[] => adminKey().seededUsers.filter((user) => user.roles.includes(role)).map((user) => user.hubUserId);

export interface WriteOptions { key?: string | null; version?: string; requestId?: string }

function headersOf(options: WriteOptions): Record<string, string> {
  const headers: Record<string, string> = {};
  if (options.key !== null) headers["idempotency-key"] = options.key ?? randomUUID();
  if (options.version !== undefined) headers["if-match"] = options.version;
  return headers;
}

const call = (system: StartedSystem, token: string, method: string, path: string, body: unknown, options: WriteOptions = {}): Promise<DoorReply> =>
  callBackend(system, token, method, path, { body, headers: headersOf(options), requestId: options.requestId });

export const adminDoors = {
  listAdminSettings: (system: StartedSystem, token: string, requestId?: string) => callBackend(system, token, "GET", "/api/v1/admin/settings", { requestId }),
  // The contract takes a number kind as an integer. A test may give it as digits in text; this sends the integer.
  changeAdminSetting: (system: StartedSystem, token: string, key: string, value: unknown, options: WriteOptions = {}) =>
    call(system, token, "PUT", `/api/v1/admin/settings/${key}`, { value: typeof value === "string" && /^\d{1,4}$/.test(value) ? Number(value) : value }, options),
  readSetting: (system: StartedSystem, token: string, key: string, requestId?: string) => callBackend(system, token, "GET", `/api/v1/settings/${key}`, { requestId }),
  readUsageReport: (system: StartedSystem, token: string, week?: string, requestId?: string) =>
    callBackend(system, token, "GET", `/api/v1/admin/usage${week === undefined ? "" : `?week=${week}`}`, { requestId }),
  readSuccessMeasures: (system: StartedSystem, token: string, requestId?: string) => callBackend(system, token, "GET", "/api/v1/admin/success-measures", { requestId }),
  addManualMeasureResult: (system: StartedSystem, token: string, measure: string, body: unknown, options: WriteOptions = {}) =>
    call(system, token, "POST", `/api/v1/admin/success-measures/${measure}/results`, body, options),
  listReferenceValues: (system: StartedSystem, token: string, list: string, query = "", requestId?: string) =>
    callBackend(system, token, "GET", `/api/v1/register/reference-values/${list}${query === "" ? "" : `?${query}`}`, { requestId }),
  addReferenceValue: (system: StartedSystem, token: string, list: string, body: unknown, options: WriteOptions = {}) =>
    call(system, token, "POST", `/api/v1/register/reference-values/${list}`, body, options),
  changeReferenceValue: (system: StartedSystem, token: string, list: string, id: string, body: unknown, options: WriteOptions = {}) =>
    call(system, token, "PATCH", `/api/v1/register/reference-values/${list}/${id}`, body, options),
  reorderReferenceValues: (system: StartedSystem, token: string, list: string, values: Array<{ id: string; version: string }>, options: WriteOptions = {}) =>
    call(system, token, "POST", `/api/v1/register/reference-values/${list}/order`, { values }, options),
};

/** Every value of one list as the administrator's door shows it, retired included (the list fits one page here). */
export async function listAsAdministrator(system: StartedSystem, token: string, list: string): Promise<Array<{ id: string; version: string | number; name: string; active: boolean }>> {
  const reply = await adminDoors.listReferenceValues(system, token, list, "includeRetired=true&pageSize=100");
  if (reply.status !== 200) throw new Error(`The ${list} list answered ${reply.status}: ${reply.text}`);
  return reply.body.values;
}

/** The seeded hub administrator. */
export const seededAdministrator = () => seededUsersWithGroups().find((user) => user.roles.includes("hub_administrator"))!;

/** The records mock of a started system as the setting-row helpers expect it: a call made as one seeded user. */
export function recordsWorldOf(system: StartedSystem): AccessBackend {
  const { baseUrl, run } = system.recordsMock;
  return {
    records: {
      async call(userId: string, method: string, path: string, options: { body?: unknown; headers?: Record<string, string> } = {}) {
        const reply = await sendRequest(Buffer.from(system.recordsMock.certificatePem), `${baseUrl}${path}`, {
          method,
          headers: { authorization: `Bearer ${run.tokens[userId]}`, "x-ms-client-request-id": randomUUID(), "content-type": "application/json", ...options.headers },
          body: options.body === undefined ? undefined : JSON.stringify(options.body),
        });
        return { status: reply.status, body: reply.status === 204 ? undefined : reply.json() };
      },
    },
  } as unknown as AccessBackend;
}

/**
 * Runs the steps with the engager role added to every group that gives hub_administrator, so the administrator also
 * holds the engager role (spec edge case, Reviewer note 1). Changed straight in the records mock of the started
 * system and put back afterwards; the change is for the one run only.
 */
export async function withAdministratorAlsoEngager(system: StartedSystem, steps: () => Promise<void>): Promise<void> {
  const administrator = seededAdministrator();
  const world = recordsWorldOf(system);
  const before = (await storedSettingRows(world, administrator))["identity.hubGroupRoles"].value;
  const mappings = JSON.parse(before) as Array<{ groupId: string; roles: string[] }>;
  const withEngager = mappings.map((entry) => (entry.roles.includes("hub_administrator") && !entry.roles.includes("engager")
    ? { ...entry, roles: [...entry.roles, "engager"] }
    : entry));
  await writeSettingRow(world, administrator, "identity.hubGroupRoles", JSON.stringify(withEngager));
  try {
    await steps();
  } finally {
    await writeSettingRow(world, administrator, "identity.hubGroupRoles", before);
  }
}

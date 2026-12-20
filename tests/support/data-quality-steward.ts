// F-031: what the steward door tests share (T035, T036, T040). Test-only.
import { randomUUID } from "node:crypto";
import type { DoorReply } from "../helpers/record-doors";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { keyCase, keyUser } from "./data-quality-key";

export const recordPath = (type: string, id: string): string => `/api/v1/data-quality/records/${type}/${id}`;

export const readQuality = (system: StartedSystem, token: string, type: string, id: string): Promise<DoorReply> =>
  callBackend(system, token, "GET", recordPath(type, id));

export const candidatesOf = (system: StartedSystem, token: string, type: string, id: string): Promise<DoorReply> =>
  callBackend(system, token, "GET", `${recordPath(type, id)}/steward-candidates`);

/** PUT the steward. `version` is the If-Match the form read; `key` the Idempotency-Key. Either is left off with `null`. */
export function assign(
  system: StartedSystem, token: string, type: string, id: string, steward: unknown,
  options: { version: string | null; key?: string | null; body?: unknown } = { version: null },
): Promise<DoorReply> {
  const headers: Record<string, string> = {};
  if (options.version !== null) headers["if-match"] = options.version;
  if (options.key !== null) headers["idempotency-key"] = options.key ?? randomUUID();
  return callBackend(system, token, "PUT", `${recordPath(type, id)}/steward`, { body: options.body ?? { steward }, headers });
}

/** The version a form would read for the record, as the user. */
export async function versionOf(system: StartedSystem, token: string, type: string, id: string): Promise<string> {
  const read = await readQuality(system, token, type, id);
  if (read.status !== 200) throw new Error(`The record ${type} ${id} could not be read: ${read.status} ${read.text}`);
  return String(read.body.version);
}

/** The records the tests change, by the key's case: one of each type that no one stewards, in the Network scope. */
export const NO_STEWARD_BY_TYPE = {
  person: "DQ-NO-STEWARD-1", organisation: "DQ-NO-STEWARD-3", issue: "DQ-NO-STEWARD-5", position: "DQ-NO-STEWARD-7",
} as const;

export const caseRecord = (caseId: string) => keyCase(caseId);

/** The one hub user who holds the recertify grant and may open Network records. */
export const networkSteward = (): string => keyUser("networkSteward");
export const retailSteward = (): string => keyUser("retailSteward");

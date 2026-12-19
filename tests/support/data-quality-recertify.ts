// F-031: what the recertify and reviews-due tests share (T044 to T047). Test-only.
import { randomUUID } from "node:crypto";
import { canberraDateOf } from "../../packages/commitment-rules/canberra-date";
import { nextReviewDateFrom } from "../../packages/data-quality-rules";
import type { DoorReply } from "../helpers/record-doors";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { fromRow } from "../../connectors/record-store/mapping";
import { dataQualityKey, keyCase, keyPageOf, keyUser, recordIdOfKeyItem, type KeyCase } from "./data-quality-key";
import { recordPath } from "./data-quality-steward";

/** POST recertify. `version` is the If-Match the form read; `key` the Idempotency-Key. Either is left off with `null`. */
export function recertify(
  system: StartedSystem, token: string, type: string, id: string, options: { version: string | null; key?: string | null },
): Promise<DoorReply> {
  const headers: Record<string, string> = {};
  if (options.version !== null) headers["if-match"] = options.version;
  if (options.key !== null) headers["idempotency-key"] = options.key ?? randomUUID();
  return callBackend(system, token, "POST", `${recordPath(type, id)}/recertify`, { headers });
}

/** The entity set a record type is stored in, for reading the stored row past every rule (the mock's test hook). */
export const ENTITY_SET = { person: "contacts", organisation: "accounts", position: "srih_positions" } as const;
export type RecertifiableType = keyof typeof ENTITY_SET;

/** The stored row of a record, in canonical field names. */
export function storedRecord(system: StartedSystem, type: RecertifiableType, id: string): Record<string, unknown> | undefined {
  const row = system.records.readRow(ENTITY_SET[type], id);
  return row === undefined ? undefined : fromRow(type, row);
}

/** The planted case of the first of the steward's "Reviews due" items that is a record of the type (undefined when there is none). */
export function reviewDueCaseOf(alias: string, type: RecertifiableType): KeyCase | undefined {
  return keyPageOf(alias).lists["reviews-due"]
    .map((item) => dataQualityKey().cases.find((one) => one.caseId === item.caseId))
    .find((one): one is KeyCase => one !== undefined && one.recordType === type);
}

/** The steward alias whose "Reviews due" list holds a planted case of the type, with the case. */
export function stewardWithReviewDue(type: RecertifiableType): { alias: "networkSteward" | "retailSteward"; record: KeyCase } {
  for (const alias of ["networkSteward", "retailSteward"] as const) {
    const record = reviewDueCaseOf(alias, type);
    if (record) return { alias, record };
  }
  throw new Error(`No data steward has a ${type} on "Reviews due" in the key.`);
}

/** The months a review period holds at its default (FS 5.4): 6 for a person or organisation, 3 for a position. */
export const DEFAULT_MONTHS: Record<RecertifiableType, number> = { person: 6, organisation: 6, position: 3 };

export const expectedNextReview = (type: RecertifiableType, months: number = DEFAULT_MONTHS[type]): string => nextReviewDateFrom(canberraDateOf(new Date()), months);

export { keyCase, keyUser, recordIdOfKeyItem };

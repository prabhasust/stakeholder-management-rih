// F-025 T068 (FR-010, FR-014, FR-021, FS-ADM-01; contracts/relationship-bff.openapi.yaml): the three relationship
// settings, which are `srih_setting` rows: the priority weights, the attention statuses and the stale days. F-006 gives
// `edit` on a setting to the hub administrator alone, so that decision guards each change (setting-change.ts, shared
// with F-023). If-Match is the row's version, or `new` when there is no row yet. Reading is open to every role F-006
// lets view configuration, and a missing or unreadable row is null: no default is made up (fail closed, P7).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { relationshipSettingRows } from "../relationships/relationship-reads";
import {
  checkedAttentionStatuses, checkedPriorityWeights, checkedStaleDays, readRelationshipSettings, RELATIONSHIP_SETTING_KEYS,
  type Checked,
} from "../relationships/relationship-settings";
import {
  checkedQuery, ok, problemOfRead, readerOf, refusedFor, unavailable,
  type RelationshipDoorCall, type RelationshipDoorOutcome, type RelationshipDoorServices,
} from "./relationship-door-call";
import { changeSetting } from "./setting-change";

/** The row's version when the row is there; null when it is not. */
const versionOfRow = (rows: readonly StoredRecord[], key: string): string | null => {
  const row = rows.find((candidate) => candidate.key === key);
  return row === undefined ? null : String(row.version);
};

/** GET /api/v1/relationships/settings */
export async function getRelationshipSettingsDoor(services: RelationshipDoorServices, call: RelationshipDoorCall): Promise<RelationshipDoorOutcome> {
  const { refusal } = checkedQuery(call.query, []);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const rows = await relationshipSettingRows(reader);
  if (!rows.ok) return problemOfRead(reader, rows.failure, "many");
  const settings = readRelationshipSettings(rows.value);
  // ASSUMPTION (T068): a row that is there but cannot be read as its setting gives a null value and still gives its
  // version, so a hub administrator can replace it; a missing row gives both null, as the contract says.
  return ok({
    priorityWeights: settings.priorityWeights,
    priorityWeightsVersion: versionOfRow(rows.value, RELATIONSHIP_SETTING_KEYS.priorityWeights),
    attentionStatuses: settings.attentionStatuses === null ? null : { statuses: settings.attentionStatuses },
    attentionStatusesVersion: versionOfRow(rows.value, RELATIONSHIP_SETTING_KEYS.attentionStatuses),
    staleDays: settings.staleDays === null ? null : { days: settings.staleDays },
    staleDaysVersion: versionOfRow(rows.value, RELATIONSHIP_SETTING_KEYS.staleDays),
  });
}

/** One change door: no query, the body checked first, then the shared change; the reply is the settings as now stored. */
function changeDoor<Value>(
  key: string, check: (body: unknown) => Checked<Value>, refusal: "weights_invalid" | "statuses_invalid" | "days_invalid", stored: (value: Value) => string,
) {
  return async (services: RelationshipDoorServices, call: RelationshipDoorCall): Promise<RelationshipDoorOutcome> => {
    const { refusal: queryRefusal } = checkedQuery(call.query, []);
    if (queryRefusal) return queryRefusal;
    const checked = check(call.body);
    if (!checked.ok) return refusedFor(refusal, checked.field);
    return changeSetting(services, call, {
      key,
      fields: { value: stored(checked.value) },
      reply: () => getRelationshipSettingsDoor(services, { ...call, route: { operation: call.route.operation }, query: new URLSearchParams(), body: undefined }),
    });
  };
}

/** PUT /api/v1/relationships/settings/priority-weights */
export const changePriorityWeightsDoor = changeDoor(RELATIONSHIP_SETTING_KEYS.priorityWeights, checkedPriorityWeights, "weights_invalid", (weights) => JSON.stringify(weights));
/** PUT /api/v1/relationships/settings/attention-statuses */
export const changeAttentionStatusesDoor = changeDoor(RELATIONSHIP_SETTING_KEYS.attentionStatuses, checkedAttentionStatuses, "statuses_invalid", (statuses) => JSON.stringify({ statuses }));
/** PUT /api/v1/relationships/settings/stale-days: the body wraps the number as {days}; the row holds the bare integer. */
export const changeStaleDaysDoor = changeDoor(RELATIONSHIP_SETTING_KEYS.staleDays, (body) => checkedStaleDays(body), "days_invalid", (days) => JSON.stringify(days));

// The admin area's client (F-034 FR-029, NFR-INT-06): it calls only the backend-for-frontend, on the app's own origin, with the
// signed-in user's token, as F-013's and F-014's clients do. Failures arrive as F-013's RecordsProblem, so every admin screen
// shows the hub's one set of problem words.
// - Reference lists use F-014's reference-value doors (CR-06 extended them; ADR-F034-01), not a second door.
// - A write carries the Idempotency-Key the screen's `useSave` gives it, and `If-Match` for a change of a value already read.
// Later sections (settings, usage, measures) add their own operations here.
import { backendDoor, queryText, type BackendDoorOptions } from "../../../shared/records/backend-door";
import { createAccessReportReader, type AccessReportPage, type AccessReportQuery } from "../../access-report/access-report-client";
import type { components } from "../../register/register-types";
import type { components as AdminComponents } from "../admin-types";

type Schemas = components["schemas"];
type AdminSchemas = AdminComponents["schemas"];
export type AdminSettingView = AdminSchemas["SettingView"];
export type AdminUnknownSetting = AdminSchemas["UnknownSettingView"];
/** What one entry of the settings list is: a setting with a definition, or a stored row with none. */
export type AdminSettingEntry = AdminSettingView | AdminUnknownSetting;
/** A value that may be sent to change a setting (contract SettingChangeValue). */
export type AdminSettingChangeValue = AdminSchemas["SettingChangeValue"];
/** One week's whole-hub figures (contract UsageReport): counts and week names only. */
export type AdminUsageReport = AdminSchemas["UsageReport"];
/** The six measures (contract SuccessMeasures), one measure and a manual result. */
export type AdminMeasure = AdminSchemas["Measure"];
export type AdminMeasurePart = AdminSchemas["MeasurePart"];
export type AdminManualResult = AdminSchemas["ManualResult"];
export type AdminManualResultCreate = AdminSchemas["ManualResultCreate"];
/** The two measures a person enters a result for. */
export type ManualMeasureId = "six-week-question" | "ai-trust-permission-tests";
export type ReferenceValue = Schemas["ReferenceValue"];
export type ReferenceValueCreate = Schemas["ReferenceValueCreate"];
export type ReferenceValueChange = Schemas["ReferenceValueChange"];
export type ReferenceValuePage = Schemas["ReferenceValuePage"];

/** The nine lists the Reference lists section works on (data-model.md section 1). */
export type AdminReferenceList = ReferenceValue["list"];

/** The most pages one list is read in: 100 values a page, so 20 pages hold far more than the 200 the order doors allow. */
const MAX_PAGES = 20;

export interface AdminClient {
  /** Every value of one list, retired included, in the door's set order. Follows `nextCursor` until there is none. */
  readReferenceList: (list: AdminReferenceList) => Promise<ReferenceValue[]>;
  addReferenceValue: (list: AdminReferenceList, body: ReferenceValueCreate, idempotencyKey: string) => Promise<ReferenceValue>;
  changeReferenceValue: (list: AdminReferenceList, id: string, body: ReferenceValueChange, version: string, idempotencyKey: string) => Promise<ReferenceValue>;
  /** The whole list in its new order (CR-06): each value with the version read. */
  reorderReferenceValues: (list: AdminReferenceList, values: ReadonlyArray<{ id: string; version: string }>, idempotencyKey: string) => Promise<unknown>;
  /** Every non-access setting with its definition and current value (contract listAdminSettings). */
  readAdminSettings: () => Promise<AdminSettingEntry[]>;
  /** One setting changed on the version read; the reply is the setting as it now stands (contract changeAdminSetting). */
  changeAdminSetting: (key: string, value: AdminSettingChangeValue, version: string, idempotencyKey: string) => Promise<AdminSettingView>;
  /** The whole-hub figures of one week (a Monday, YYYY-MM-DD); with no week, the current one (contract readUsageReport). */
  readUsageReport: (week?: string) => Promise<AdminUsageReport>;
  /** The six success measures against their targets (contract readSuccessMeasures). */
  readSuccessMeasures: () => Promise<AdminMeasure[]>;
  /** A manual result, kept and never overwritten (contract addManualMeasureResult). */
  addManualMeasureResult: (measure: ManualMeasureId, body: AdminManualResultCreate, idempotencyKey: string) => Promise<AdminManualResult>;
  /** One page of F-008's access report for a period (`GET /bff/v1/security/access-report`); the Access report page's only call. */
  readAccessReport: (query: AccessReportQuery) => Promise<AccessReportPage>;
}

const REFERENCE_BASE = "/api/v1/register/reference-values";
const ADMIN_BASE = "/api/v1/admin";

export function createAdminClient(options: BackendDoorOptions): AdminClient {
  const send = backendDoor(REFERENCE_BASE, options);
  const sendAdmin = backendDoor(ADMIN_BASE, options);
  const segment = encodeURIComponent;

  return {
    readReferenceList: async (list) => {
      const values: ReferenceValue[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < MAX_PAGES; page += 1) {
        const read = (await send(`/${segment(list)}${queryText({ includeRetired: true, pageSize: 100, cursor })}`, { method: "GET" })) as ReferenceValuePage;
        values.push(...read.values);
        cursor = read.nextCursor ?? undefined;
        if (cursor === undefined) return values;
      }
      // More than 2,000 values: the screen must not offer actions on part of a list, so this is a failure, not a short list.
      throw new Error("The list is longer than the screen reads.");
    },
    addReferenceValue: async (list, body, idempotencyKey) =>
      (await send(`/${segment(list)}`, { method: "POST", headers: { "Idempotency-Key": idempotencyKey }, body })) as ReferenceValue,
    changeReferenceValue: async (list, id, body, version, idempotencyKey) =>
      (await send(`/${segment(list)}/${segment(id)}`, { method: "PATCH", headers: { "Idempotency-Key": idempotencyKey, "If-Match": version }, body })) as ReferenceValue,
    reorderReferenceValues: (list, values, idempotencyKey) =>
      send(`/${segment(list)}/order`, { method: "POST", headers: { "Idempotency-Key": idempotencyKey }, body: { values } }),
    readAdminSettings: async () => ((await sendAdmin("/settings", { method: "GET" })) as AdminSchemas["AdminSettingsList"]).settings,
    changeAdminSetting: async (key, value, version, idempotencyKey) =>
      (await sendAdmin(`/settings/${segment(key)}`, { method: "PUT", headers: { "Idempotency-Key": idempotencyKey, "If-Match": version }, body: { value } })) as AdminSettingView,
    readUsageReport: async (week) => (await sendAdmin(`/usage${queryText({ week })}`, { method: "GET" })) as AdminUsageReport,
    readSuccessMeasures: async () => ((await sendAdmin("/success-measures", { method: "GET" })) as AdminSchemas["SuccessMeasures"]).measures,
    readAccessReport: createAccessReportReader(options),
    addManualMeasureResult: async (measure, body, idempotencyKey) =>
      (await sendAdmin(`/success-measures/${segment(measure)}/results`, { method: "POST", headers: { "Idempotency-Key": idempotencyKey }, body })) as AdminManualResult,
  };
}

// F-034 (contracts/admin-bff.openapi.yaml; RDC-01 to RDC-13 of F-013): the routes of the six administration doors and which
// function serves each. Kept as F-025's relationship doors are: the server asks `adminRouteOf` which operation a request is,
// and `serveAdminDoor` runs it. A door a later task builds is added to `BUILT_ADMIN_DOORS`; until then it answers `not_built`.
//   GET  /api/v1/admin/settings                              listAdminSettings
//   PUT  /api/v1/admin/settings/{key}                        changeAdminSetting
//   GET  /api/v1/settings/{key}                              readSetting
//   GET  /api/v1/admin/usage                                 readUsageReport
//   GET  /api/v1/admin/success-measures                      readSuccessMeasures
//   POST /api/v1/admin/success-measures/{measure}/results    addManualMeasureResult
import type { AdminDoor, AdminDoorCall, AdminDoorOutcome, AdminDoorServices, AdminOperation, AdminRoute } from "./admin-door-call";
import { changeAdminSettingDoor, listAdminSettingsDoor, readSettingDoor } from "./settings-door";
import { addManualMeasureResultDoor } from "./measure-results";
import { readSuccessMeasuresDoor } from "./success-measures";
import { readUsageReportDoor } from "./usage-report";

export type { AdminDoorCall, AdminDoorOutcome, AdminDoorServices, AdminOperation, AdminRoute } from "./admin-door-call";

const SEGMENT = "([^/]+)";
const ROUTES: ReadonlyArray<{ method: string; pattern: RegExp; operation: AdminOperation; names: ReadonlyArray<"key" | "measure"> }> = [
  { method: "GET", pattern: /^\/api\/v1\/admin\/settings$/, operation: "listAdminSettings", names: [] },
  { method: "PUT", pattern: new RegExp(`^/api/v1/admin/settings/${SEGMENT}$`), operation: "changeAdminSetting", names: ["key"] },
  { method: "GET", pattern: new RegExp(`^/api/v1/settings/${SEGMENT}$`), operation: "readSetting", names: ["key"] },
  { method: "GET", pattern: /^\/api\/v1\/admin\/usage$/, operation: "readUsageReport", names: [] },
  { method: "GET", pattern: /^\/api\/v1\/admin\/success-measures$/, operation: "readSuccessMeasures", names: [] },
  { method: "POST", pattern: new RegExp(`^/api/v1/admin/success-measures/${SEGMENT}/results$`), operation: "addManualMeasureResult", names: ["measure"] },
];

/** The administration operation a request names, or undefined for any method and path the contract does not declare. */
export function adminRouteOf(method: string | undefined, path: string): AdminRoute | undefined {
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(path);
    if (!match) continue;
    const found: AdminRoute = { operation: route.operation };
    route.names.forEach((name, index) => { found[name] = match[index + 1]; });
    return found;
  }
  return undefined;
}

/** The operations whose contract has a request body. Every other one refuses a body. */
export const adminOperationTakesBody = (operation: AdminOperation): boolean => ROUTES.find((route) => route.operation === operation)?.method !== "GET";

/** The operations that take a query string: only the usage report, with `week`. Every other one refuses a query. */
export const adminOperationTakesQuery = (operation: AdminOperation): boolean => operation === "readUsageReport";

export const BUILT_ADMIN_DOORS: Partial<Record<AdminOperation, AdminDoor>> = {
  listAdminSettings: listAdminSettingsDoor,
  changeAdminSetting: changeAdminSettingDoor,
  readSetting: readSettingDoor,
  readUsageReport: readUsageReportDoor,
  readSuccessMeasures: readSuccessMeasuresDoor,
  addManualMeasureResult: addManualMeasureResultDoor,
};

export async function serveAdminDoor(services: AdminDoorServices, call: AdminDoorCall): Promise<AdminDoorOutcome> {
  const door = BUILT_ADMIN_DOORS[call.route.operation];
  return door ? door(services, call) : { kind: "not_built" };
}

// The admin client the app hands to the admin session (F-034 NFR-INT-06), with the real one loaded only when an admin call is first made.
// Why: the admin and Access report pages are lazy chunks, but the real client was imported by the app itself and so sat in the first
// load. This file stays tiny; the real client arrives on the first call. F-030 needed the room to keep the first load under F-010's budget.
import type { BackendDoorOptions } from "../../../shared/records/backend-door";
import type { AdminClient } from "./admin-client";

export function createLazyAdminClient(options: BackendDoorOptions): AdminClient {
  let loaded: Promise<AdminClient> | undefined;
  const real = (): Promise<AdminClient> => {
    loaded ??= import("./admin-client.js").then((module) => module.createAdminClient(options));
    return loaded;
  };

  return {
    readReferenceList: async (...args) => (await real()).readReferenceList(...args),
    addReferenceValue: async (...args) => (await real()).addReferenceValue(...args),
    changeReferenceValue: async (...args) => (await real()).changeReferenceValue(...args),
    reorderReferenceValues: async (...args) => (await real()).reorderReferenceValues(...args),
    readAdminSettings: async () => (await real()).readAdminSettings(),
    changeAdminSetting: async (...args) => (await real()).changeAdminSetting(...args),
    readUsageReport: async (...args) => (await real()).readUsageReport(...args),
    readSuccessMeasures: async () => (await real()).readSuccessMeasures(),
    addManualMeasureResult: async (...args) => (await real()).addManualMeasureResult(...args),
    readAccessReport: async (...args) => (await real()).readAccessReport(...args),
  };
}

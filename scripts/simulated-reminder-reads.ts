// F-021 (CR-F021-06, T051): what the background service's commitment reminder check reads through in a simulated start: CON-08
// as the reminder check's own identity (the records mock's `records-reminder-check` token, RS-23), and each named user's groups
// from the seeded directory, which the identity mock holds the same copy of. It lives in scripts/, not services/, because it
// builds the connector against the started records mock; the background service imports neither.
// ASSUMPTION: in a live start the groups of a named user come from F-009's directory read, which the background service does
// not yet have a port for. That is a decision for the tech lead before sandbox (see implementation-notes.md).
import { RecordStoreConnector } from "../connectors/record-store/record-store-connector";
import { createReminderCheckCallContext } from "../connectors/record-store/port";
import { DEFAULT_CONNECTOR_SETTINGS } from "../connectors/record-store/settings";
import { createRequestContext } from "../connectors/shared/request-context";
import { seededUsers } from "../data/synthetic/seeded-users";
import type { CommitmentReminderReaderDependencies } from "../services/background/src/adapters/commitment-reminder-reader";
import type { StartedRecordsMock } from "./simulated-access-services";

/** Where the reminder reader's identity is named in logs: the reference of its call context, never a token. */
const REMINDER_CHECK_REFERENCE = "records-reminder-check";

export function createSimulatedReminderReads(records: StartedRecordsMock): Omit<CommitmentReminderReaderDependencies, "settingsStore"> {
  const port = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: records.baseUrl, caCertificatePem: records.certificatePem });
  const groupsByUser = new Map(seededUsers().map((user) => [user.hubUserId, user.groupIds]));
  return {
    port,
    context: () => createReminderCheckCallContext(REMINDER_CHECK_REFERENCE, records.run.reminderCheckToken, createRequestContext()),
    groupsOf: async (hubUserId) => groupsByUser.get(hubUserId),
  };
}

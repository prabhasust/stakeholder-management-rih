// F-032 (CR-F032-08, T061 to T062): what the background service's `notification-send` job works with in a simulated start: CON-08
// as the notification job's own identity (the records mock's `notificationJobToken`, RS-46, RS-47, RS-49), CON-04 as the notification
// service identity against the Teams mock, and the seeded hub users as the recipient list. It lives in scripts/, not services/,
// because it builds the connectors against the started mocks; the background service imports neither mock.
import { createNotificationJobCallContext, createReminderCheckCallContext } from "../connectors/record-store/port";
import { RecordStoreConnector } from "../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../connectors/record-store/settings";
import { createRequestContext } from "../connectors/shared/request-context";
import { createTeamsConnector } from "../connectors/teams";
import { TEAMS_LIST_LINK } from "../data/synthetic/teams-items";
import { seededUsers } from "../data/synthetic/seeded-users";
import { createDataverseNotificationRows, createDataverseReminderCheck } from "../services/background/src/adapters/dataverse-notification-rows";
import { createTeamsSender } from "../services/background/src/adapters/teams-sender";
import type { NotificationSendDependencies } from "../services/background/src/jobs/notification-send";
import type { StartedTeamsMock } from "./local-system/system-definition";
import type { StartedRecordsMock } from "./simulated-access-services";

/** What the job's identity is called in logs: the reference of its call context, never a token. */
const NOTIFICATION_JOB_REFERENCE = "records-notification-job";
const REMINDER_CHECK_REFERENCE = "records-reminder-check";

export interface SimulatedNotificationSendOptions {
  records: StartedRecordsMock;
  teams: StartedTeamsMock;
  /** Test only: lower limits so a fault run takes milliseconds. */
  lowerLimits?: Parameters<typeof createTeamsConnector>[0]["lowerLimits"];
}

export function createSimulatedNotificationSend(options: SimulatedNotificationSendOptions): Omit<NotificationSendDependencies, "log"> & { teamsConnector: ReturnType<typeof createTeamsConnector> } {
  const { records, teams } = options;
  const store = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: records.baseUrl, caCertificatePem: records.certificatePem });
  const hubUserIds = new Set(seededUsers().map((user) => user.hubUserId));
  const teamsConnector = createTeamsConnector({
    environment: "simulation",
    mode: "simulated",
    simulatedUrl: teams.baseUrl,
    processingLocation: "Australia",
    caCertificatePem: teams.certificatePem,
    listLink: TEAMS_LIST_LINK,
    serviceToken: () => teams.token,
    isHubUser: (userId) => hubUserIds.has(userId),
    lowerLimits: options.lowerLimits,
  });
  return {
    rows: createDataverseNotificationRows({
      port: store,
      context: () => createNotificationJobCallContext(NOTIFICATION_JOB_REFERENCE, records.run.notificationJobToken, createRequestContext()),
    }),
    sender: createTeamsSender(teamsConnector),
    isHubUser: async (userId) => hubUserIds.has(userId),
    reminders: createDataverseReminderCheck({
      port: store,
      context: () => createReminderCheckCallContext(REMINDER_CHECK_REFERENCE, records.run.reminderCheckToken, createRequestContext()),
    }),
    teamsConnector,
  };
}

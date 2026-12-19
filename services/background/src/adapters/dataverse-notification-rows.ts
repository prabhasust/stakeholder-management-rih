// The notification rows behind the `notification-send` job's port: CON-08 under RS-46 and RS-47 (F-032 T061; FR-043).
// It reads only the rows the job works on, claims one with its version, reads the Teams choices, and, for a reminder sent back
// by an administrator, reads the commitment's step 1 facts (the listed reminder read) to see whether the reminder is still wanted.
// It never reads a business record beyond those facts, and a failed call throws `StoreCallFailed` naming the category only.
import type {
  NotificationJobCallContext, NotificationJobPort, ReminderCheckCallContext, ReminderCheckPort,
} from "../../../../connectors/record-store/port";
import type { FailureCategory } from "../domain/job";
import type { NotificationRowStore, ReminderCheck } from "../domain/ports/notification-delivery";
import { unwrap } from "./dataverse-store-call";

export interface DataverseNotificationRowsDependencies {
  port: NotificationJobPort;
  /** The call context of the notification job, made from the identity the catalogue lists. */
  context: () => NotificationJobCallContext;
}

export function createDataverseNotificationRows(dependencies: DataverseNotificationRowsDependencies): NotificationRowStore {
  const { port, context } = dependencies;
  return {
    async readWork() {
      return unwrap(await port.readNotificationWork(context())).map((row) => ({ ...row, kind: String(row.kind) }));
    },
    async readChoices() {
      return unwrap(await port.readTeamsChoices(context()));
    },
    async claim(row, claim) {
      const result = await port.claimNotification(context(), row.id, row.version, claim);
      if (result.status === "success") return { claimed: true, version: result.value.version };
      return { claimed: false, category: result.error.category as FailureCategory };
    },
    async createReminder(row) {
      const result = await port.createReminderNotification(context(), row);
      if (result.status === "success") return { created: true };
      // A second create of the same id is `conflict`: the row was raised before (a rerun or a restart), which is what once-only means.
      return result.error.category === "conflict" ? { created: false } : { created: false, category: result.error.category as FailureCategory };
    },
  };
}

export interface ReminderCheckDependencies {
  port: ReminderCheckPort;
  context: () => ReminderCheckCallContext;
}

/**
 * A reminder is still wanted while its commitment is open or in progress, not removed, and still in the scope and
 * sensitivity the row was raised under. A commitment the read cannot find is withdrawn. A read that fails is thrown, so the
 * send-back is held aside again rather than guessed.
 */
export function createDataverseReminderCheck(dependencies: ReminderCheckDependencies): ReminderCheck {
  const { port, context } = dependencies;
  return {
    async stillNeeded(row) {
      const facts = unwrap(await port.readReminderFacts(context())).find((candidate) => candidate.id === row.record);
      if (!facts) return false;
      if (facts.removal) return false;
      if (facts.status === "done" || facts.status === "cancelled") return false;
      return facts.scope === row.scope && facts.sensitivity === row.sensitivity;
    },
  };
}

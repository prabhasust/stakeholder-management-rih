// The sender behind the `notification-send` job's port: CON-04, the Teams connector (F-032 T061; FR-018, FR-043).
// It only passes the call on. The connector refuses a recipient who is not a hub user and keeps the limits; this adapter
// turns its result into the three words the job needs: sent, or failed with a shared category.
import type { TeamsNotificationPort } from "../../../../connectors/teams/port";
import type { FailureCategory } from "../domain/job";
import type { SendResult, TeamsSender } from "../domain/ports/notification-delivery";
import { isNotificationKind } from "../../../../connectors/teams/mapping";

export function createTeamsSender(port: TeamsNotificationPort): TeamsSender {
  return {
    async send(requestId, input): Promise<SendResult> {
      // The job only holds the kind as text from the row; the connector would refuse a value outside the six kinds as bad data.
      if (!isNotificationKind(input.kind)) return { status: "failed", category: "bad_data", retries: 0 };
      const result = await port.sendNotification({ requestId }, { recipient: input.recipient, kind: input.kind });
      if (result.status === "success") return { status: "sent", sentAt: result.value.sentAt, retries: result.retryCount };
      return { status: "failed", category: result.error.category as FailureCategory, retries: result.retryCount };
    },
  };
}

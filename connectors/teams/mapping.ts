// The one mapping from a hub notification to the Graph body (FR-018, FR-011). The words come from the fixed table in
// `packages/notification-rules/words.ts`; nothing a person typed can reach Teams through here.
import { KIND_WORDS } from "../../packages/notification-rules/words";
import type { NotificationKind } from "../../packages/notification-rules/kinds";

/** The activity type declared in the hub's Teams app manifest (contract: ActivityNotification). */
export const ACTIVITY_TYPE = "srihNotification";
const TOPIC_TEXT = "SRIH notifications";

export interface ActivityNotification {
  topic: { source: "text"; value: string; webUrl: string };
  activityType: string;
  previewText: { content: string };
  templateParameters: Array<{ name: string; value: string }>;
}

export function isNotificationKind(value: unknown): value is NotificationKind {
  return typeof value === "string" && Object.hasOwn(KIND_WORDS, value);
}

export function toActivityNotification(kind: NotificationKind, listLink: string): ActivityNotification {
  const words = KIND_WORDS[kind];
  return {
    topic: { source: "text", value: TOPIC_TEXT, webUrl: listLink },
    activityType: ACTIVITY_TYPE,
    previewText: { content: words },
    templateParameters: [{ name: "kind", value: words }],
  };
}

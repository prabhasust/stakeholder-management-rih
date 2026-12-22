// The notification screens' client (F-032 contracts/notifications-bff.openapi.yaml; NFR-INT-06). It calls only the backend-for-frontend,
// as every feature client does (`backendDoor`), so a failure is the records client's `RecordsProblem`. The types are written out by hand
// from the contract's schemas, which are small: a generated file would be larger than the contract it came from.
import { backendDoor, queryText, type BackendDoorOptions } from "../../shared/records/backend-door";

export type NotificationKind =
  | "commitment-reminder" | "position-submitted" | "position-approved" | "position-returned" | "risk-escalated" | "owner-changed";
export type RecordKind = "commitment" | "position" | "risk" | "person" | "organisation";
export type Sensitivity = "general" | "sensitive" | "restricted";

export interface NotificationItem {
  notificationId: string;
  kind: NotificationKind;
  whatHappened: string;
  recordKind: RecordKind;
  recordPath: string;
  dateThatMatters?: string | null;
  title?: string | null;
  sensitivity: Sensitivity;
  raisedOn: string;
  read: boolean;
}

export interface CaptureSummaryItem {
  kind: "capture-waiting";
  waitingCount: number;
  capturePath: "/capture";
}

export interface NotificationPage {
  captureSummary?: CaptureSummaryItem | null;
  items: NotificationItem[];
  nextCursor?: string;
}

export interface UnreadCount {
  unread: number;
  atLeast: boolean;
}

export interface ReadAllResult {
  marked: number;
  moreUnread: boolean;
}

export interface ChannelChoice {
  kind: NotificationKind;
  teams: boolean;
  source: "own" | "default" | "fixed";
}

export interface NotificationsClient {
  list: (cursor?: string) => Promise<NotificationPage>;
  count: () => Promise<UnreadCount>;
  markRead: (notificationId: string) => Promise<void>;
  markAllRead: () => Promise<ReadAllResult>;
  getChoices: () => Promise<{ choices: ChannelChoice[] }>;
  /** Only the kinds a person may change: risk escalation is never sent (the backend refuses it). */
  saveChoices: (choices: Array<{ kind: NotificationKind; teams: boolean }>) => Promise<{ choices: ChannelChoice[] }>;
}

const PAGE_SIZE = 25;

export function createNotificationsClient(signIn: BackendDoorOptions): NotificationsClient {
  const send = backendDoor("/api/v1", signIn);
  // Each change is its own action, so each has its own key.
  const key = () => ({ "Idempotency-Key": crypto.randomUUID() });
  return {
    list: (cursor) => send(`/notifications${queryText({ pageSize: PAGE_SIZE, cursor })}`, { method: "GET" }) as Promise<NotificationPage>,
    count: () => send("/notifications/unread-count", { method: "GET" }) as Promise<UnreadCount>,
    markRead: async (id) => { await send(`/notifications/${encodeURIComponent(id)}/read`, { method: "PUT", headers: key() }); },
    markAllRead: () => send("/notifications/read-all", { method: "POST", headers: key() }) as Promise<ReadAllResult>,
    getChoices: () => send("/me/notification-choices", { method: "GET" }) as Promise<{ choices: ChannelChoice[] }>,
    saveChoices: (choices) => send("/me/notification-choices", { method: "PUT", headers: key(), body: { choices } }) as Promise<{ choices: ChannelChoice[] }>,
  };
}

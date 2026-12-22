// The port of the Teams connector, CON-04 (FR-018, FR-019; contracts/teams-ports.md). It can send one notification, report
// its health and list what it can do. It has no read, post, chat, channel, meeting or search method, and that is the point.
import type { CircuitBreakerState } from "../shared/circuit-breaker";
import type { ConnectorResult } from "../shared/result";
import type { NotificationKind } from "../../packages/notification-rules/kinds";

export const TEAMS_PORT_CAPABILITIES = ["sendNotification", "health", "capabilities"] as const;
export type TeamsCapability = (typeof TEAMS_PORT_CAPABILITIES)[number];

/** The caller's request id. It travels to Teams as `client-request-id` so one send can be followed end to end. */
export interface TeamsCallContext {
  requestId: string;
}

/** Who is told, and what kind of thing happened. The words Teams shows come from the kind alone. */
export interface TeamsNotificationInput {
  /** The hub user's id (a UUID). */
  recipient: string;
  kind: NotificationKind;
}

export interface TeamsHealthReport {
  state: "available" | "unavailable";
  breaker: CircuitBreakerState;
  mode: "simulated" | "sandbox";
}

export interface TeamsNotificationPort {
  sendNotification(context: TeamsCallContext, input: TeamsNotificationInput): Promise<ConnectorResult<{ sentAt: string }>>;
  health(): Promise<TeamsHealthReport>;
  capabilities(): readonly TeamsCapability[];
}

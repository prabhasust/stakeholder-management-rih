// The ports of the `notification-send` job (F-032 FR-007, FR-042, FR-043, FR-045). The job reads and claims notification rows,
// reads the Teams choices of the people it sends to, and sends one content-free message. It reads no business record, so
// nothing here carries a title, a name or the text of a record. Domain code: no HTTP, connector or vendor import (BE-03, BE-04).
import type { FailureCategory } from "../job";

export type TeamsState = "pending" | "sending" | "held-aside" | "outcome-unknown";

/** One row of work: references and the delivery state only, with the version a claim must send. */
export interface NotificationRow {
  id: string;
  version: string;
  eventKey: string;
  kind: string;
  recordTable: string;
  record: string;
  recipient: string;
  raisedOn: string;
  teamsAllowed: "yes" | "no";
  teamsState: TeamsState;
  scope: string;
  sensitivity: string;
}

/** What a claim may write: the new state and, with it, the reason or the delivery time. */
export interface NotificationClaim {
  teamsState: "sending" | "sent" | "not-sent" | "held-aside" | "outcome-unknown" | "discarded";
  notSentReason?: "muted" | "teams-not-allowed" | "not-a-hub-user" | "stale";
  teamsSentOn?: string;
}

export interface TeamsChoice { user: string; kind: string; teams: boolean }

/** A claim is `conflict` when the row changed since it was read (a stale version, or a move the rules do not list). */
export type ClaimResult = { claimed: true; version: string } | { claimed: false; category: FailureCategory };

/** A commitment reminder to raise: references only, never a title or a name (FR-011). The store works out `teamsAllowed` itself (RS-47). */
export interface NewReminderRow {
  id: string;
  eventKey: string;
  record: string;
  recipient: string;
  raisedOn: string;
}

/** `created` is false with no category when the store already held the row (the id is once-only, FR-008); with a category, the row was refused. */
export type CreateReminderResult = { created: true } | { created: false; category?: FailureCategory };

export interface NotificationRowStore {
  /** Every row in `pending`, `sending`, `held-aside` or `outcome-unknown`. Throws when the store cannot be read. */
  readWork(): Promise<NotificationRow[]>;
  readChoices(): Promise<TeamsChoice[]>;
  /** One conditional update with the row's version: the single decision point (ADR-F032-03). */
  claim(row: Pick<NotificationRow, "id" | "version">, claim: NotificationClaim): Promise<ClaimResult>;
  /** Raises one commitment reminder under its once-only id (the job's own create, RS-47). A store without it raises none. */
  createReminder?(row: NewReminderRow): Promise<CreateReminderResult>;
}

export type SendResult =
  | { status: "sent"; sentAt: string; retries: number }
  | { status: "failed"; category: FailureCategory; retries: number };

export interface TeamsSender {
  /** Sends one content-free message. `timeout` is returned as `timeout`, never as a retry: the message may have arrived. */
  send(requestId: string, input: { recipient: string; kind: string }): Promise<SendResult>;
}

/** Whether a commitment reminder is still wanted. Used when a held-aside reminder is sent back (FR-045). */
export interface ReminderCheck {
  stillNeeded(row: NotificationRow): Promise<boolean>;
}

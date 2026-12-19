// The `notification-send` job (F-032 FR-007, FR-008, FR-042, FR-043, FR-045; NFR-ARC-12, NFR-INT-03): every minute it sends
// the Teams message for each notification row waiting in `pending`. It reads only the rows (references and delivery state),
// the Teams choices of the people it sends to, and nothing about any business record, so the message holds the kind in words
// and nothing else. The one exception is the reminder step (notification-reminders.ts): when its dependencies are given, each run first
// raises the due commitment reminders through F-021's listed two-step read, as the catalogue's notification delivery use allows.
//
// The one decision point is a conditional update of the row's `teamsState` with the version just read (ADR-F032-03). A row
// that is no longer `pending` is never claimed again, so a repeat run sends nothing twice. After a claim:
//   sent             the message was accepted; the delivery time is written on the row.
//   held-aside       a failure that sending again may fix (throttled, unavailable, bad data); F-012 raises one support alert.
//   outcome-unknown  the call timed out after Teams may have accepted it; it is held aside and never sent again by itself.
//   not-sent         the person muted it, Teams is not allowed for the row, or the recipient is not a hub user: no call is made.
// A row found `sending` when a run starts was cut off between claim and result, so it becomes `outcome-unknown` (T-CON-12).
//
// An administrator who sends an item back (F-012) gets the checks again before anything is sent (FR-045): the stored decision
// and the hub-user list, the person's Teams choice, and for a reminder whether its commitment still wants one.
import type { FailureCategory, ItemOutcome, Job, JobRunContext, Schedule, WorkItem } from "../domain/job";
import type { NotificationClaim, NotificationRow, NotificationRowStore, ReminderCheck, TeamsChoice, TeamsSender } from "../domain/ports/notification-delivery";
import { silentLogger, type SafeLogger } from "../domain/safe-log";
import { raiseDueReminders, type ReminderRaisingDependencies } from "./notification-reminders";
import { definitionOf } from "../../../../packages/settings-catalogue";
import { channelSettingKeyOf, teamsIsOn } from "../../../../packages/notification-rules/channel-defaults";
import { NOTIFICATION_KINDS, type NotificationKind } from "../../../../packages/notification-rules/kinds";

export const NOTIFICATION_SEND_JOB_ID = "notification-send";

/** The words the integration catalogue holds for this job's two service uses (SYS-006 and SYS-003 `acts_as`). */
export const NOTIFICATION_DELIVERY_LISTING = "the notification delivery use";
export const TEAMS_SEND_LISTING = "the notification job's send";

/** The administrator default for a kind, from the settings catalogue. ASSUMPTION: the job reads no settings store, so a changed value is not seen here. */
export function catalogueChannelDefault(kind: NotificationKind): string | undefined {
  const value = definitionOf(channelSettingKeyOf(kind))?.fsDefault;
  return typeof value === "string" ? value : undefined;
}

export interface NotificationSendDependencies {
  rows: NotificationRowStore;
  sender: TeamsSender;
  /** The hub-user list. A list that cannot answer is read as "not a hub user" (fails closed). */
  isHubUser: (userId: string) => Promise<boolean>;
  reminders: ReminderCheck;
  channelDefaultFor?: (kind: NotificationKind) => string | undefined;
  /**
   * F-032 T101: when given, each run first raises the commitment reminders that are due and whose step time has come, so the rows are sent in the
   * same run (inside the 5 minutes). Without it the job only sends the rows that exist.
   */
  reminderRaising?: ReminderRaisingDependencies;
  log?: SafeLogger;
}

const done = (result: unknown, retries = 0): ItemOutcome => ({ status: "done", result, retries, omittedFieldNames: [], refusedRecipientCount: 0 });
const failed = (category: FailureCategory, retries = 0): ItemOutcome => ({ status: "failed", category, retries, omittedFieldNames: [], refusedRecipientCount: 0 });
const waiting = (): ItemOutcome => ({ status: "waiting", retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 });

const itemRefOf = (rowId: string): string => `${NOTIFICATION_SEND_JOB_ID}:${rowId}`;
const rowIdOf = (item: WorkItem): string => item.itemRef.slice(NOTIFICATION_SEND_JOB_ID.length + 1);
const isKind = (value: string): value is NotificationKind => (NOTIFICATION_KINDS as readonly string[]).includes(value);

/** What one run read when it collected its items: the rows by id and the Teams choices. */
interface RunReads {
  rows: Map<string, NotificationRow>;
  choices: TeamsChoice[];
}

export function createNotificationSendJob(dependencies: NotificationSendDependencies, schedule: Schedule): Job {
  const { rows, sender, isHubUser, reminders } = dependencies;
  const channelDefaultFor = dependencies.channelDefaultFor ?? catalogueChannelDefault;
  const log = dependencies.log ?? silentLogger;
  let reads: RunReads = { rows: new Map(), choices: [] };

  async function hubUserAnswer(userId: string): Promise<boolean> {
    try {
      return (await isHubUser(userId)) === true;
    } catch {
      return false;
    }
  }

  /** Whether the person wants Teams for this kind: their own choice first, then the administrator default; risk escalation is always on. */
  function teamsWanted(row: NotificationRow): boolean {
    if (!isKind(row.kind)) return false;
    const choice = reads.choices.find((candidate) => candidate.user === row.recipient && candidate.kind === row.kind);
    return teamsIsOn(row.kind, choice?.teams, channelDefaultFor(row.kind));
  }

  /** Moves a row to a state that makes no call, and says what was decided. */
  async function settleWithoutSending(row: NotificationRow, claim: NotificationClaim, delivery: string): Promise<ItemOutcome> {
    const claimed = await rows.claim(row, claim);
    if (!claimed.claimed) return claimed.category === "conflict" ? waiting() : failed(claimed.category);
    return done({ delivery, reason: claim.notSentReason });
  }

  /** Claims the row, sends once, and records what happened. Never sends a row it did not claim. */
  async function claimAndSend(row: NotificationRow): Promise<ItemOutcome> {
    const claim = await rows.claim(row, { teamsState: "sending" });
    // A stale version or a refused move means another writer changed the row: it is looked at again on the next run, never sent blind.
    if (!claim.claimed) return claim.category === "conflict" ? waiting() : failed(claim.category);

    const result = await sender.send(row.id, { recipient: row.recipient, kind: row.kind });
    const sending = { id: row.id, version: claim.version };
    if (result.status === "sent") {
      // If this write fails the row stays `sending` and the next run turns it into `outcome-unknown`: it is never sent again.
      const recorded = await rows.claim(sending, { teamsState: "sent", teamsSentOn: result.sentAt });
      if (!recorded.claimed) return failed(recorded.category, result.retries);
      return done({ delivery: "sent", raisedOn: row.raisedOn, teamsSentOn: result.sentAt }, result.retries);
    }
    // A timeout means Teams may have accepted the message: held aside, and never sent again by itself (FR-042).
    const unknown = result.category === "timeout";
    await rows.claim(sending, { teamsState: unknown ? "outcome-unknown" : "held-aside" });
    return failed(unknown ? "outcome_unknown" : result.category, result.retries);
  }

  async function sendPending(row: NotificationRow): Promise<ItemOutcome> {
    if (row.teamsAllowed !== "yes") return settleWithoutSending(row, { teamsState: "not-sent", notSentReason: "teams-not-allowed" }, "not-sent");
    if (!(await hubUserAnswer(row.recipient))) return settleWithoutSending(row, { teamsState: "not-sent", notSentReason: "not-a-hub-user" }, "not-sent");
    if (!teamsWanted(row)) return settleWithoutSending(row, { teamsState: "not-sent", notSentReason: "muted" }, "not-sent");
    return claimAndSend(row);
  }

  /** An item sent back by an administrator: the checks run again, and an item that fails them is discarded, never sent. */
  async function sendBack(row: NotificationRow): Promise<ItemOutcome> {
    const discard = async (reasonCategory: "source-record-withdrawn" | "no-longer-needed"): Promise<ItemOutcome> => {
      const claimed = await rows.claim(row, { teamsState: "discarded" });
      if (!claimed.claimed) return failed(claimed.category);
      log.info("notification.discarded", { itemRef: itemRefOf(row.id), outcome: reasonCategory });
      return done({ delivery: "discarded", reasonCategory });
    };
    // The stored decision is the only one: a `no` stays `no` (the job reads no record to ask again).
    if (row.teamsAllowed !== "yes" || !(await hubUserAnswer(row.recipient)) || !teamsWanted(row)) return discard("no-longer-needed");
    if (row.kind === "commitment-reminder" && !(await reminders.stillNeeded(row))) return discard("source-record-withdrawn");
    return claimAndSend(row);
  }

  return {
    jobId: NOTIFICATION_SEND_JOB_ID,
    schedule,
    connectors: ["CON-08", "CON-04"],
    identityByConnector: { "CON-08": "service", "CON-04": "service" },
    listedServiceUseByConnector: { "CON-08": NOTIFICATION_DELIVERY_LISTING, "CON-04": TEAMS_SEND_LISTING },
    alertNamesItem: true,

    async collectItems(_context: JobRunContext): Promise<WorkItem[]> {
      // Raising comes first so a reminder whose time has come is a pending row in the very read below.
      if (dependencies.reminderRaising !== undefined) {
        try {
          await raiseDueReminders(dependencies.reminderRaising, rows, log);
        } catch {
          // A reminder read that fails must not stop the rows already waiting from being sent; the next run raises again (ids are once-only).
          log.info("notification.reminder-read-failed", { outcome: "unavailable" });
        }
      }
      const work = await rows.readWork();
      // A row still `sending` was cut off between claim and result. Whether Teams had it is not known, so it is never sent again.
      const cutOff = new Set<string>();
      for (const row of work.filter((candidate) => candidate.teamsState === "sending")) {
        const claimed = await rows.claim(row, { teamsState: "outcome-unknown" });
        if (claimed.claimed) {
          Object.assign(row, { teamsState: "outcome-unknown", version: claimed.version });
          cutOff.add(row.id);
        }
      }
      reads = { rows: new Map(work.map((row) => [row.id, row])), choices: await rows.readChoices() };
      return work
        .filter((row) => row.teamsState === "pending" || cutOff.has(row.id))
        .map((row) => ({
          itemRef: itemRefOf(row.id), jobId: NOTIFICATION_SEND_JOB_ID, state: "pending" as const,
          scope: row.scope, sensitivity: row.sensitivity as WorkItem["sensitivity"], dataClass: "general-personal" as const, attempts: 0,
        }));
    },

    async handleItem(item): Promise<ItemOutcome> {
      const row = reads.rows.get(rowIdOf(item));
      // A row that is no longer open was dealt with already (sent, not sent or discarded): there is nothing to do.
      if (!row) return done({ delivery: "already-handled" });
      if (row.teamsState === "pending") return sendPending(row);
      // A first look at a row that is `outcome-unknown` is one cut off at start-up: held aside, not sent.
      if (item.attempts === 0) return failed("outcome_unknown");
      if (row.teamsState === "held-aside" || row.teamsState === "outcome-unknown") return sendBack(row);
      return failed("outcome_unknown");
    },

    /** The administrator discarded the item: the row is closed too, read fresh because its version may have moved. */
    async onDiscarded(item): Promise<void> {
      const row = (await rows.readWork()).find((candidate) => candidate.id === rowIdOf(item));
      if (row && (row.teamsState === "held-aside" || row.teamsState === "outcome-unknown")) await rows.claim(row, { teamsState: "discarded" });
    },
  };
}

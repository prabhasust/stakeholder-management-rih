// The `policy-watch-read` job (F-045 FR-001, FR-002, FR-012; policy-watch-ports.md section 1). With no user present it reads the
// public feeds (CON-15) from where it last stopped and stores one watch item for each policy item and consultation (CON-08, as its
// own listed identity). It is the only thing in the hub that writes a watch item.
//   - It never calls CON-16 and never reads a person, organisation, issue, link, decision or receipt: its store port offers no such
//     operation, and the records mock refuses it (RS-45).
//   - It has no access-log writer and writes no hub record other than watch items and its own read position (DEC-F045-21).
//   - The read position moves only after every item is stored, so a failed read is read again from the same place; the store keeps one
//     row for each (source, source item), so the repeat stores each item once (NFR-INT-03).
// ASSUMPTION: an item ref names its run (`policy-watch-read:<sourceId>:<runId>`), as the commitment reminder check does. F-012 keeps a
// finished item by its ref and does not hand it out again, so a ref that did not change would stop the second read from ever running.
import { randomUUID } from "node:crypto";
import type { Consultation, PolicyItem, PublicFeedsPort, PublicSourceCallContext, ReadPosition } from "../../../../connectors/public-sources/port";
import { cannotAdvance } from "../../../../connectors/public-sources/read-position";
import type { PolicyWatchCallContext, PolicyWatchStorePort, StoredReadPosition, WatchItemWrite } from "../../../../connectors/record-store/policy-watch-store";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { FailureCategory, ItemOutcome, Job, RunTriggerDetails, Schedule, Sensitivity, WorkItem } from "../domain/job";
import type { SupportAlertSink } from "../domain/ports/support-alert-sink";
import { silentLogger, type SafeLogger } from "../domain/safe-log";
import type { PolicyWatchSettings } from "./policy-watch-settings";

export const POLICY_WATCH_JOB_ID = "policy-watch-read";
/** The words the integration catalogue's CON-08 row holds for this one service use (OI-F045-SVC). */
export const POLICY_WATCH_READ_LISTING = "the policy watch read";

/** The first read of a source starts this far back (DEC-F045-15, research R-06). */
const START_DAYS_BACK = 365;
/** Who the watch read is in its own log: the job runs with no user, under its own service identity (plan P6). */
const WATCH_READ_IDENTITY = "policy-watch-read";
const DAY_MILLISECONDS = 86_400_000;
/** More pages than this in one read is a source that never ends; the read stops and says so. */
const MOST_PAGES = 100;

export interface PolicyWatchReadDependencies {
  /**
   * CON-15 for one run, built with the credential source the feeds run selector gives (policy-watch-ports.md section 3). A tick's
   * grants are in `trigger`; a scheduled run has none.
   */
  feeds: (trigger?: RunTriggerDetails) => PublicFeedsPort;
  /** CON-08 for the watch read only. */
  watchStore: PolicyWatchStorePort;
  /** A new call context of the watch read's own identity (the only way to make one is `createPolicyWatchCallContext`). */
  watchContext: () => PolicyWatchCallContext;
  /** The five settings, read each time the job runs; a missing one is `not_set` and the job stores nothing. */
  settings: () => Promise<PolicyWatchSettings>;
  alerts: SupportAlertSink;
  clock: () => Date;
  schedule: Schedule;
  /** The job's own operational log: identifiers and categories only. */
  log?: SafeLogger;
}

/**
 * The schedule from the settings: every `readIntervalDays` days from `anchor`. With the settings not set the job still runs once a day,
 * so a person sees that it ran and stored nothing, rather than a job that never starts (fail closed, DEC-F045-06).
 */
export function policyWatchSchedule(settings: PolicyWatchSettings, anchor: string): Schedule {
  return { anchor, everyMinutes: (settings.status === "ready" ? settings.readIntervalDays : 1) * 24 * 60 };
}

const failed = (category: FailureCategory): ItemOutcome => ({ status: "failed", category, retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 });
const done = (result: unknown): ItemOutcome => ({ status: "done", result, retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 });

/** The category of a failed connector call, in the words the job runner uses. */
const categoryOf = (result: ConnectorResult<unknown>): FailureCategory => (result.status === "failure" ? result.error.category : "unavailable");

/** What a read of the policy items and the open consultations returned, merged by item id. */
interface FeedRead {
  items: WatchItemWrite[];
  nextPosition: ReadPosition;
  rejectedCount: number;
}

type ReadOutcome = { ok: true; read: FeedRead } | { ok: false; category: FailureCategory };

export function policyWatchReadJob(deps: PolicyWatchReadDependencies): Job {
  const { watchStore, alerts, clock } = deps;
  const log = deps.log ?? silentLogger;

  /** Every page of the policy items from the position, then the open consultations, merged: the open fields win (policy-watch-ports.md step 4). */
  async function readFeeds(feeds: PublicFeedsPort, sourceId: string, start: ReadPosition, context: PublicSourceCallContext, settings: Extract<PolicyWatchSettings, { status: "ready" }>): Promise<ReadOutcome> {
    const policyItems = new Map<string, PolicyItem>();
    let position = start;
    let next = start;
    let rejectedCount = 0;
    for (let page = 0; ; page += 1) {
      if (page >= MOST_PAGES) return { ok: false, category: "bad_data" };
      const read = await feeds.readPolicyItems(context, position);
      if (read.status !== "success") return { ok: false, category: categoryOf(read) };
      read.value.items.forEach((item) => policyItems.set(item.itemId, item));
      rejectedCount += read.value.report.rejected.length;
      next = read.value.nextPosition;
      if (!read.value.hasMore) break;
      if (cannotAdvance(position, next, read.value.hasMore)) return { ok: false, category: "bad_data" };
      position = next;
    }
    const open = await feeds.readOpenConsultations(context);
    if (open.status !== "success") return { ok: false, category: categoryOf(open) };
    rejectedCount += open.value.report.rejected.length;

    const openById = new Map<string, Consultation>(open.value.items.map((consultation) => [consultation.itemId, consultation]));
    const ids = [...new Set([...policyItems.keys(), ...openById.keys()])].sort();
    const lastSeenAt = clock().toISOString();
    const fixed = { lastSeenAt, scope: settings.itemScope as WatchItemWrite["scope"], sensitivity: settings.itemSensitivity as WatchItemWrite["sensitivity"], responsiblePerson: settings.itemResponsiblePerson };
    const items = ids.map((itemId): WatchItemWrite => {
      const policyItem = policyItems.get(itemId);
      const consultation = openById.get(itemId);
      if (consultation) {
        return {
          sourceId, sourceItemId: itemId, kind: "consultation", title: consultation.title, organisationName: consultation.organisationName,
          publishedAt: policyItem?.publishedAt ?? consultation.opensAt, link: policyItem?.link ?? consultation.paper.link, opensAt: consultation.opensAt,
          closesAt: consultation.closesAt, questions: consultation.questions, paperLink: consultation.paper.link, paperTitle: consultation.paper.title,
          paperPublishedAt: consultation.paper.publishedAt, ...fixed,
        };
      }
      // A consultation the open read does not list had closed before it was first read: it is listed as a policy item only (F-037 FR-003).
      const item = policyItem as PolicyItem;
      return { sourceId, sourceItemId: itemId, kind: "policy_item", title: item.title, organisationName: item.organisationName, publishedAt: item.publishedAt, link: item.link, ...fixed };
    });
    return { ok: true, read: { items, nextPosition: next, rejectedCount } };
  }

  /** Writes how the attempt went and leaves where the read stopped as it was (a failed read is read again from there). */
  async function saveFailure(ctx: PolicyWatchCallContext, sourceId: string, before: StoredReadPosition | undefined, category: FailureCategory, settings: Extract<PolicyWatchSettings, { status: "ready" }>): Promise<void> {
    await watchStore.saveReadPosition(ctx, {
      ...(before ?? {}), sourceId, feed: "policy_items", lastAttemptAt: clock().toISOString(), lastOutcome: "failed", lastFailureCategory: category,
      scope: settings.itemScope as StoredReadPosition["scope"], sensitivity: settings.itemSensitivity as StoredReadPosition["sensitivity"],
    });
  }

  async function raiseRejected(count: number, context: { runId: string }): Promise<void> {
    for (let index = 0; index < count; index += 1) {
      await alerts.raise({ alertId: randomUUID(), jobId: POLICY_WATCH_JOB_ID, runId: context.runId, occurredAt: clock().toISOString(), failureCategory: "bad_data" });
    }
  }

  return {
    jobId: POLICY_WATCH_JOB_ID,
    schedule: deps.schedule,
    connectors: ["CON-15", "CON-08"],
    identityByConnector: { "CON-15": "service", "CON-08": "service" },
    listedServiceUseByConnector: { "CON-08": POLICY_WATCH_READ_LISTING },

    // One item for each approved source. With a setting missing there is nothing to read from: the run stores nothing (fail closed).
    async collectItems(context): Promise<WorkItem[]> {
      const settings = await deps.settings();
      if (settings.status !== "ready") return [];
      return settings.approvedSources.map((sourceId) => ({
        itemRef: `${POLICY_WATCH_JOB_ID}:${sourceId}:${context.runId}`, jobId: POLICY_WATCH_JOB_ID, state: "pending", scope: settings.itemScope,
        sensitivity: settings.itemSensitivity as Sensitivity, dataClass: "public", attempts: 0,
      }));
    },

    async handleItem(item, context): Promise<ItemOutcome> {
      const sourceId = item.itemRef.split(":")[1];
      const settings = await deps.settings();
      if (settings.status !== "ready") return failed("bad_data");
      const feeds = deps.feeds(context.trigger);
      // The source must be on the settings' approved list and on the connector's own list; either one missing is a refusal with no call.
      if (!settings.approvedSources.includes(sourceId) || !feeds.health().sourceIds.includes(sourceId)) {
        // The job's own operational log is the only record of this (DEC-F045-21): it has no access-log writer and writes no hub row.
        log.info("source.refused", {
          jobId: POLICY_WATCH_JOB_ID, itemRef: item.itemRef, serviceIdentity: WATCH_READ_IDENTITY, at: clock().toISOString(), target: sourceId,
          operation: "readPolicyItems", outcome: "refused", reason: "sourceNotApproved", failureCategory: "not_allowed",
        });
        return failed("not_allowed");
      }

      const ctx = deps.watchContext();
      const state = await watchStore.readWatchState(ctx, sourceId, []);
      if (state.status !== "success") return failed(categoryOf(state));
      const stored = state.value.position;

      let start: ReadPosition;
      if (stored?.since !== undefined) {
        start = { feed: "policy_items", since: stored.since, seenAtSince: stored.seenAtSince ?? [] };
      } else {
        const first = feeds.startPosition("policy_items", new Date(clock().getTime() - START_DAYS_BACK * DAY_MILLISECONDS).toISOString());
        if (first.status !== "success") return failed(categoryOf(first));
        start = first.value;
      }

      const callContext: PublicSourceCallContext = { sourceId, requestContext: { requestIdentifier: context.requestIdentifier } };
      const outcome = await readFeeds(feeds, sourceId, start, callContext, settings);
      if (!outcome.ok) {
        await saveFailure(ctx, sourceId, stored, outcome.category, settings);
        // Names and a category only: no item text, no address (FR-012, T103).
        log.info("watch.read.failed", { jobId: POLICY_WATCH_JOB_ID, itemRef: item.itemRef, outcome: "failed", failureCategory: outcome.category });
        return failed(outcome.category);
      }
      await raiseRejected(outcome.read.rejectedCount, context);

      let created = 0;
      for (const write of outcome.read.items) {
        const stored1 = await watchStore.upsertWatchItem(ctx, write);
        if (stored1.status !== "success") {
          await saveFailure(ctx, sourceId, stored, categoryOf(stored1), settings);
          return failed(categoryOf(stored1));
        }
        if (stored1.value.created) created += 1;
      }

      const now = clock().toISOString();
      const saved = await watchStore.saveReadPosition(ctx, {
        sourceId, feed: "policy_items", since: outcome.read.nextPosition.since, seenAtSince: outcome.read.nextPosition.seenAtSince, lastSuccessAt: now,
        lastAttemptAt: now, lastOutcome: "succeeded", scope: settings.itemScope as StoredReadPosition["scope"], sensitivity: settings.itemSensitivity as StoredReadPosition["sensitivity"],
      });
      if (saved.status !== "success") return failed(categoryOf(saved));
      return done({ sourceId, itemsRead: outcome.read.items.length, itemsCreated: created, itemsRejected: outcome.read.rejectedCount });
    },
  };
}

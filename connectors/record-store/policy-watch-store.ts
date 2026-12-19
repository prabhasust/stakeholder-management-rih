// The policy watch read's side of the record store connector (F-045 CR-F045-02; record-store-f045-delta.md section 3;
// policy-watch-ports.md section 2; ADR-F045-01). The watch read has no user present, so it calls CON-08 as its own listed
// identity, `MOCK-RECORDS-POLICY-WATCH-PERSONA` in simulation. The identity may do three things and nothing else:
//   readWatchState    which watch items of a source are already stored, and where the last read stopped;
//   upsertWatchItem   create a watch item once, then update it;
//   saveReadPosition  keep where the read stopped and how it went.
// It never reads a person, issue, link, decision or receipt: the port has no such operation, and the store refuses it (RS-47).
import type { ConnectorResult } from "../shared/result";
import type { ConnectorIdentity } from "../shared/types";
import type { RequestContext } from "../shared/request-context";
import type { Scope, Sensitivity } from "../../packages/canonical-model/types";

const POLICY_WATCH_MARK: unique symbol = Symbol("record-store-policy-watch-call");

/** The three operations of the port, by name, so a test can check that no fourth one exists. */
export const POLICY_WATCH_OPERATIONS = ["readWatchState", "upsertWatchItem", "saveReadPosition"] as const;

/**
 * The policy watch read calling. Like the other service contexts it has a private mark: no user's context and no other
 * service's context can be passed where this is asked for, and the three operations refuse anything else before a request
 * is built.
 */
export interface PolicyWatchCallContext {
  readonly [POLICY_WATCH_MARK]: true;
  identity: ConnectorIdentity & { kind: "service" };
  /** The watch read identity's own token (a run-bound mock token in simulated mode). Never logged. */
  policyWatchToken: string;
  requestContext: RequestContext;
}

export function createPolicyWatchCallContext(reference: string, policyWatchToken: string, requestContext: RequestContext): PolicyWatchCallContext {
  return { [POLICY_WATCH_MARK]: true, identity: { kind: "service", reference }, policyWatchToken, requestContext };
}

/** Whether a context was made by createPolicyWatchCallContext (a cast is not). */
export function isPolicyWatchCallContext(context: unknown): context is PolicyWatchCallContext {
  return typeof context === "object" && context !== null && (context as PolicyWatchCallContext)[POLICY_WATCH_MARK] === true
    && (context as PolicyWatchCallContext).identity?.kind === "service";
}

/** One watch item as the watch read writes it: the data-model 1.1 fields it sets, and nothing else. */
export interface WatchItemWrite {
  sourceId: string;
  sourceItemId: string;
  kind: "policy_item" | "consultation";
  title: string;
  organisationName: string;
  publishedAt: string;
  link: string;
  opensAt?: string;
  closesAt?: string;
  questions?: string[];
  paperLink?: string;
  paperTitle?: string;
  paperPublishedAt?: string;
  lastSeenAt: string;
  /** Fixed from the moment of storing (FR-005): sent on create only, never on an update. */
  scope: Scope;
  sensitivity: Sensitivity;
  responsiblePerson: string;
}

/** The fields an update may carry. The five fixed ones (source, source item, scope, sensitivity, responsible person) are left out. */
export const WATCH_ITEM_CHANGEABLE_FIELDS = [
  "kind", "title", "organisationName", "publishedAt", "link", "opensAt", "closesAt", "questions", "paperLink", "paperTitle",
  "paperPublishedAt", "lastSeenAt",
] as const;

/** Where the read of one source stopped and how the last attempt went (data-model 1.6). */
export interface StoredReadPosition {
  sourceId: string;
  feed: "policy_items";
  since?: string;
  /** The ids already seen at the `since` time, so an item published at that very time is not missed or read twice (F-037). */
  seenAtSince?: string[];
  lastSuccessAt?: string;
  lastAttemptAt: string;
  lastOutcome: "succeeded" | "failed";
  /** A failure category of F-002; never shown raw. */
  lastFailureCategory?: string;
  scope: Scope;
  sensitivity: Sensitivity;
}

/** A stored watch item, as far as the watch read needs to know it: its id and the source item it came from. */
export interface StoredWatchItemKey {
  id: string;
  sourceItemId: string;
}

export interface PolicyWatchStorePort {
  /** The stored position of a source (when there is one) and the id of each of the named source items that is already stored. */
  readWatchState(
    context: PolicyWatchCallContext, sourceId: string, sourceItemIds: readonly string[],
  ): Promise<ConnectorResult<{ position?: StoredReadPosition; items: readonly StoredWatchItemKey[] }>>;
  /** Creates the item, or updates it when (sourceId, sourceItemId) is already stored. Links and decisions are other tables, so they stay. */
  upsertWatchItem(context: PolicyWatchCallContext, item: WatchItemWrite): Promise<ConnectorResult<{ id: string; created: boolean }>>;
  saveReadPosition(context: PolicyWatchCallContext, position: StoredReadPosition): Promise<ConnectorResult<void>>;
}

/** The most source item ids one `readWatchState` asks about (a read page is at most 200 items; F-037). */
export const MAX_WATCH_STATE_ITEMS = 500;

const SOURCE_ID = /^[A-Za-z0-9-]{1,64}$/;
const SOURCE_ITEM_ID = /^[A-Za-z0-9-]{1,100}$/;

/** Whether a source id has the form the store accepts; anything else is refused before a request is built (it goes into a filter). */
export const isSourceId = (value: unknown): value is string => typeof value === "string" && SOURCE_ID.test(value);
export const isSourceItemId = (value: unknown): value is string => typeof value === "string" && SOURCE_ITEM_ID.test(value);

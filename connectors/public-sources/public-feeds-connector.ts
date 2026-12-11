// CON-15, the public feeds connector: directory changes, policy items and open consultations from SYS-013 (FR-001 to
// FR-004, FR-007, FR-011, FR-013; connector specification CON-15). It only reads. It matches nothing to any hub record
// and decides nothing about a person (FR-004): what the source says goes to the caller as it is, and a person decides.
// The refusals, the credential and the request are in source-call.ts; the position rules are in read-position.ts.
// The directory read and the policy read are both a "feed read": ask from a position, check the page and each element
// (reply-checks.ts), leave out what the position says was returned already, work out the next position. They share
// `interpretFeedPage`. The open consultations are a snapshot with no position.
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import {
  consultationFromWire, directoryChangeFromWire, policyItemFromWire,
  type ConsultationWire, type DirectoryChangeWire, type PolicyItemWire,
} from "./mapping";
import { PAGE_SIZE } from "./limits";
import type {
  Consultation, DirectoryChange, FeedName, FeedPage, OpenConsultations, PolicyItem, PublicFeedsPort, PublicSourceCallContext, ReadPosition,
} from "./port";
import { cannotAdvance, isSeenAtSince, nextPositionAfter, problemWithPosition, problemWithStart, type TimedItem } from "./read-position";
import { checkElements, isEveryElementRejected, pageShapeOf, type ItemSchemaName } from "./reply-checks";
import { callSource, healthOf, type SourceCaller } from "./source-call";

const CAPABILITIES = ["readDirectoryChanges", "readPolicyItems", "readOpenConsultations"] as const;

/** What differs between the two feeds that have a position: the item schema, how a checked element becomes a value, and which time orders it. */
interface FeedItemKind<Wire extends { itemId: string }, Item extends { itemId: string }> {
  schemaName: ItemSchemaName;
  itemFromWire(wire: Wire): Item;
  timeOf(item: Item): string;
}

const directoryKind: FeedItemKind<DirectoryChangeWire, DirectoryChange> = {
  schemaName: "DirectoryChange",
  itemFromWire: directoryChangeFromWire,
  timeOf: (change) => change.changedAt,
};

const policyKind: FeedItemKind<PolicyItemWire, PolicyItem> = {
  schemaName: "PolicyItem",
  itemFromWire: policyItemFromWire,
  timeOf: (item) => item.publishedAt,
};

/**
 * Turns the body of a feed reply into a page. The page shape is checked, then each element (reply-checks.ts); what the
 * position says was returned already is left out (ADR-F037-03); the next position is worked out from what is new. A
 * reply that is not a page, or whose every element failed, or that could not move the position, is `bad_data` and
 * names the rule it broke (FR-013, FR-015, FR-016, FR-017).
 */
function interpretFeedPage<Wire extends { itemId: string }, Item extends { itemId: string }>(
  body: unknown, requestIdentifier: string, position: ReadPosition, kind: FeedItemKind<Wire, Item>,
): { value: FeedPage<Item> } | { ruleId: string } {
  const page = pageShapeOf(body, true);
  if (!page) return { ruleId: "reply_not_contract" };
  const checked = checkElements<Wire>(page.items, kind.schemaName);
  if (isEveryElementRejected(page.items.length, checked)) return { ruleId: "no_progress" };

  const timed = (item: Item): TimedItem => ({ itemId: item.itemId, time: kind.timeOf(item) });
  const items = checked.accepted.map(kind.itemFromWire);
  const newItems = items.filter((item) => !isSeenAtSince(position, timed(item)));
  const nextPosition = nextPositionAfter(position, newItems.map(timed));
  if (cannotAdvance(position, nextPosition, page.hasMore)) return { ruleId: "no_progress" };
  const report = { duplicates: checked.duplicates, rejected: checked.rejected, requestIdentifier };
  return { value: { items: newItems, nextPosition, hasMore: page.hasMore, report } };
}

/** Builds CON-15 from what `index.ts` decided. */
export function createPublicFeedsConnector(caller: SourceCaller): PublicFeedsPort {
  function startPosition(feed: FeedName, since: string, organisationName?: string): ConnectorResult<ReadPosition> {
    const problem = problemWithStart(feed, since, organisationName, caller.now());
    if (problem) {
      return createFailureResult({ operation: "startPosition", category: "bad_data", fieldName: problem.fieldName, durationMilliseconds: 0, retryCount: 0 });
    }
    const position: ReadPosition = feed === "directory" ? { feed, organisationName, since, seenAtSince: [] } : { feed, since, seenAtSince: [] };
    return createSuccessResult({ operation: "startPosition", value: position });
  }

  /** `readDirectoryChanges`: one organisation's changes since the position. */
  function readDirectoryChanges(context: PublicSourceCallContext, position: ReadPosition): Promise<ConnectorResult<FeedPage<DirectoryChange>>> {
    return callSource<FeedPage<DirectoryChange>>(caller, {
      operation: "readDirectoryChanges",
      context,
      path: "/directory/people",
      declaredParameters: { org: position.organisationName ?? "", changedSince: position.since, limit: PAGE_SIZE },
      inputProblem: () => problemWithPosition(position, "directory", caller.now()),
      interpret: (body, requestIdentifier) => interpretFeedPage(body, requestIdentifier, position, directoryKind),
    });
  }

  /** `readPolicyItems`: policy items and consultations published since the position. A policy position names no organisation. */
  function readPolicyItems(context: PublicSourceCallContext, position: ReadPosition): Promise<ConnectorResult<FeedPage<PolicyItem>>> {
    return callSource<FeedPage<PolicyItem>>(caller, {
      operation: "readPolicyItems",
      context,
      path: "/policy/items",
      declaredParameters: { since: position.since, limit: PAGE_SIZE },
      inputProblem: () => problemWithPosition(position, "policy_items", caller.now()),
      interpret: (body, requestIdentifier) => interpretFeedPage(body, requestIdentifier, position, policyKind),
    });
  }

  /** `readOpenConsultations`: the consultations open now, as the source says. A snapshot, so it has no position. */
  function readOpenConsultations(context: PublicSourceCallContext): Promise<ConnectorResult<OpenConsultations>> {
    return callSource<OpenConsultations>(caller, {
      operation: "readOpenConsultations",
      context,
      path: "/policy/consultations",
      declaredParameters: { status: "open" },
      interpret(body, requestIdentifier) {
        const page = pageShapeOf(body, false);
        if (!page) return { ruleId: "reply_not_contract" };
        const checked = checkElements<ConsultationWire>(page.items, "Consultation");
        if (isEveryElementRejected(page.items.length, checked)) return { ruleId: "no_progress" };
        const items: Consultation[] = checked.accepted.map(consultationFromWire);
        return { value: { items, report: { duplicates: checked.duplicates, rejected: checked.rejected, requestIdentifier } } };
      },
    });
  }

  return {
    startPosition,
    readDirectoryChanges,
    readPolicyItems,
    readOpenConsultations,
    health: () => healthOf(caller),
    capabilities: () => [...CAPABILITIES],
  };
}

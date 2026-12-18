# In-process contracts: F-045 watch read job, receipt reader and run selector (1.0.0)

**Status**: Proposal for G3. TypeScript signatures are the contract; names are final unless G3 changes them. Types
from F-002 (`ConnectorResult`, `SharedErrorCategory`), F-012 (`Job`, `JobRunContext`, `SupportAlertSink`) and F-037
(`PublicFeedsPort`, `ConsultationPortalPort`, `ReadPosition`, `PolicyItem`, `Consultation`, `SubmissionReceipt`,
`ServiceCredentialSource`) are imported, not copied.

## 1. The watch read job (`services/background/src/jobs/policy-watch-read.ts`)

```ts
export const POLICY_WATCH_JOB_ID = "policy-watch-read";
export const POLICY_WATCH_READ_LISTING = "the policy watch read"; // must appear in the Catalogue SYS-006 acts_as (OI-F045-SVC)

export function policyWatchReadJob(deps: {
  feeds: PublicFeedsPort;                  // CON-15, built with a FeedsRunSelector credential source (§3)
  watchStore: PolicyWatchStorePort;        // CON-08 with createPolicyWatchCallContext() only (§2)
  settings: () => Promise<PolicyWatchSettings>; // F-034 settings read: interval, approved sources, scope, sensitivity, responsible person
  alerts: SupportAlertSink;                // F-012
  clock: () => Date;
}): Job;
```

Job fields: `jobId: "policy-watch-read"`, `schedule: {anchor, everyMinutes: readIntervalDays × 1440}`,
`connectors: ["CON-15", "CON-08"]`, `identityByConnector: {"CON-15": "service", "CON-08": "service"}`,
`listedServiceUseByConnector: {"CON-08": POLICY_WATCH_READ_LISTING}`. F-012's `findIdentityProblems` refuses to
register the job until the Catalogue lists that text (fail closed while OI-F045-SVC is open).

`collectItems` returns exactly one `WorkItem` per approved item source (`itemRef` `policy-watch-read:<sourceId>`,
`scope` and `sensitivity` from settings, `dataClass: "public"`). `handleItem` does, in order:

1. Source on `policyWatch.approvedSources` **and** on CON-15's approved list? Otherwise `{status: "failed", category:
   "not_allowed"}` with no call. The refusal is logged only in the job's own operational log (CF-11: target, operation,
   outcome, reason `sourceNotApproved`; no payload). The job writes no access-log entry and no other hub record: no hub
   table gains a row (DEC-F045-21). The Administrator's refused change of the list is logged by CR-F045-05 on the
   BFF path, not by the job.
2. `readWatchState(sourceId)` → stored read position (or `feeds.startPosition("policy_items", <T − 365 days>)` the first
   time; ASSUMPTION A-P1 in `research.md` R-06).
3. Read every page of `feeds.readPolicyItems` from the position until `hasMore` is false, then `feeds.readOpenConsultations`.
   On any `failure` result: store nothing, write `lastAttemptAt`, `lastOutcome: failed`, `lastFailureCategory` (no
   position change) and return `failed` (F-012 holds it aside and raises the support alert; NFR-AVL-11).
4. Merge by `itemId` (a consultation in both reads is one item; the open-consultations fields win). For every item
   `report.rejected` lists, raise one support alert (`failureCategory: "bad_data"`); the item is left out (IT-73).
5. `upsertWatchItem` for each item, keyed by (`sourceId`, `itemId`): create, or update `title`, dates, `questions`,
   paper fields and `lastSeenAt` (links and decisions are other tables, so they are kept; FR-002).
6. Only when every upsert succeeded: `saveReadPosition(nextPosition, lastSuccessAt = now, lastOutcome = succeeded)`.
   If any upsert failed: no position change, `lastOutcome: failed`, return `failed`. A repeat run re-reads from the old
   position and upserts again; the unique key makes the repeat take effect once (NFR-INT-03, IA-08).

The job never calls CON-16, never reads people, organisations, issues, links, decisions or receipts (the port offers
no such operation to this context, and RS-W1 refuses it in the mock). It writes only watch items and its read
position; the change history the store keeps for those writes is part of writing watch items (data-model §7). It has
no access-log writer and no other hub write.

Triggers: F-012's scheduler on `schedule`; and the `tick` job trigger `policy-watch-read` (F-043), which calls the
runner's `start(jobId, {simulatedTime, grants})` so F-012's one-run lock applies (a second start is `skipped-overlap`).

## 2. `PolicyWatchStorePort` (in `connectors/record-store/`, CR-F045-02)

```ts
export interface PolicyWatchStorePort {
  readWatchState(ctx: PolicyWatchCallContext, sourceId: string, sourceItemIds: readonly string[]):
    Promise<ConnectorResult<{ position?: StoredReadPosition; items: readonly StoredWatchItemKey[] }>>;
  upsertWatchItem(ctx: PolicyWatchCallContext, item: WatchItemWrite): Promise<ConnectorResult<{ id: string; created: boolean }>>;
  saveReadPosition(ctx: PolicyWatchCallContext, position: StoredReadPosition): Promise<ConnectorResult<void>>;
}
```

`WatchItemWrite` holds only the fields of `data-model.md` §1.1 set by the watch read. `PolicyWatchCallContext` is
created only by `createPolicyWatchCallContext()`.

## 3. `FeedsRunSelector` (ADR-F045-04; closes DEC-F037-20)

```ts
export interface FeedsRunSelector {
  /** CON-15 credential for this read: the engine run's grant when the tick came from an engine run that granted SYS-013, else the started system's run. */
  feedsCredential(trigger?: { grants?: readonly ConnectorGrant[] }): ServiceCredentialSource;
  /**
   * CON-16 credentials for one receipt read. In the started system: exactly one (the started system's portal run), so
   * one receipt costs one CON-16 call. Only while an engine run is active (a showcase run): that one, then each SYS-023
   * grant of the active engine runs, tried in order and stopping at the first that holds the receipt (ADR-F045-04).
   */
  portalCredentials(): readonly ServiceCredentialSource[];
}
```

The extra tries over engine runs apply to showcase runs only. They are counted in their own budget (`nfr-verification-plan.md`,
T-SPEED-04): at most 1 + k calls per receipt, k = the number of active engine runs (the showcase scenario has k = 1). The
list cap of 10 CON-16 calls per request counts every try, so it holds in showcase runs too.

In process only. Grants are never logged, never put in a reply and never stored. Outside simulated mode the selector
is not built (CON-15 and CON-16 refuse live; NFR-INT-05).

## 4. Receipt reader (`services/bff/src/policy-watch/receipt-reader.ts`)

```ts
export type ReceiptRead =
  | { kind: "fresh"; receipt: SubmissionReceipt }
  | { kind: "not_found" }
  | { kind: "failed"; failureKind: "busy" | "slow" | "unavailable" | "bad_reply" };

export function readReceiptForViewer(
  decidedSight: DecidedSight,          // F-006 decision that the caller may open the consultation; required by type
  receiptId: string,                   // already matched ^RCPT-[A-Z0-9]{8}$
  portal: ConsultationPortalPort,      // CON-16, credential from FeedsRunSelector.portalCredentials()
): Promise<ReceiptRead>;
```

Called only by `getWatchItem`, `listWatchItems` and `recordReceipt`. The cap is on CON-16 calls, not rows: a list
request makes at most 10 calls whatever the number of rows or receipts (DEC-F045-07); a receipt past the cap is not
read and shows its stored status with the time last checked (`receiptCheck: not_checked`). `DecidedSight` can only be
made by F-006's read sequence for the caller, so no code path without a user can call it (US3-7). Mapping:
`throttled` → `busy`, `timeout` → `slow`, `unavailable` → `unavailable`, `bad_data` → `bad_reply`, `not_found` →
`not_found`; `not_allowed`, `unauthorised`, `forbidden` → `unavailable` with a support diagnostic.

## 5. Setting definitions (F-034 `packages/settings-catalogue`)

Five definitions, `ownedBy: "F-045"`, `change: "here"`, as `data-model.md` §6. The list definition uses `limits.allowed`
(CR-F045-05 makes F-034 check each list item against `allowed` and log a refused change).

## Sources used

See `plan.md` "Sources used".

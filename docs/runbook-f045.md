# Run book: F-045 policy and consultation watch

**Status**: Draft for the code gate. Simulated mode only: no tenant, no network beyond this computer, no real data (NFR-001, NFR-003). Each step is marked **Run** (seen to work in the session that built it, 2026-12-18, through the test named), **Not run**, or **Blocked** (waits for a person: the GEN-035 identity review record stops every whole-system start, T035). Labels as `specs/045-policy-and-consultation-watch/implementation-notes.md`.

## What it does

- **Reads** the policy items and open consultations of the approved public sources through CON-15, on a schedule, as the watch read's own service identity (no user present). It stores each as a watch item with a read position, and nothing else. It never reads a receipt (FR-001, DEC-F045-21).
- **Shows** the items to signed-in users, as that user, so a user sees only the items they may open (ring fence and sensitivity as F-006). Suggestions of people and issues are worked out per viewer and never stored.
- **Acts**: an S&E Lead or Data Steward accepts or rejects a suggestion, links by hand, removes a link, and records the receipt number of a submission someone lodged at the portal. The hub only reads the portal: it has no operation to lodge, change or withdraw (FR-011).

## Starting it

| Step | Command or file | Result |
|---|---|---|
| Start everything | `npm run start:local` | The background service registers the job `policy-watch-read` and its `tick` trigger; the backend serves the seven operations of `policy-watch-bff.openapi.yaml`. **Blocked** as a whole system by GEN-035; the registration half is **Run**: `tests/integration/policy-watch/start-registration.test.ts` |
| Start only the job and the doors on the mocks, in a test | `startJobBench()` (`tests/helpers/policy-watch-job.ts`) and `startReceiptBench()` | **Run**: every file under `tests/integration/policy-watch/` |

**When the job is registered.** Only while the Catalogue (`governance/semantics/integration-catalogue.yaml`) lists "the policy watch read" among the service uses of CON-08 (F-012's identity check). With a Catalogue that lacks it, the start reports `not-registered`, no `tick` trigger exists, and nothing else changes (**Run**: same test, using `tests/fixtures/policy-watch/catalogue-without-watch-read.yaml`).

| Setting | Where | Value in simulation |
|---|---|---|
| Days between reads (1 to 7) | `policyWatch.readIntervalDays` (Admin, Settings) | 1 |
| Approved sources (at most 2) | `policyWatch.approvedSources` | the feeds mock and the portal mock only |
| Scope, sensitivity and responsible person of a new item | `policyWatch.itemScope`, `itemSensitivity`, `itemResponsiblePerson` | Network, General, the first seeded Network data steward |

A started system has **no** `policyWatch.*` row in the pack's seed, so the job stores nothing until the five rows exist (fail closed). This is OPEN in the implementation notes: a person decides whether the pack seeds the defaults.

Only `simulated` is valid for CON-15 and CON-16. A `live` or `sandbox` setting stops the start with F-037's reason, naming the connector, before the job is made (**Run**: `tests/integration/policy-watch/mode.test.ts`).

## Read health: what each state means

The list shows a banner only while the latest read has not finished: "The public sources were last read on … The latest read did not finish." (UI-F045-10; **Run**: `read-banner.test.tsx`, `job-faults.test.ts`).

| What you see | Meaning | What to do |
|---|---|---|
| No banner | The latest read finished | Nothing |
| Banner with a date | The latest read failed. The read position did not move, so the next read that works stores every item that was missed, once | Look at the run history of `policy-watch-read` and the failure category (below) |
| Banner with no date | No read has ever finished | The same |

## Diagnostics and the request id

- **One request id** runs from the browser through the door to the store and, for a receipt, to the portal (`x-request-id`); each feeds read carries its run's id (**Run**: `observability.test.ts`).
- **A failed read** (the job) writes `watch.read.failed` with the job, the outcome and the failure category, and stores `lastOutcome`, `lastFailureCategory` and `lastAttemptAt` on the read position. F-012 raises one support alert for the run; a rejected element (`bad_data`) raises one alert for each.
- **A failed receipt check** (a door) writes one line `{"diagnostic":"receipt_check_failed","requestId":…,"failureKind":…}` on the backend's output. The receipt page shows the last status it knows, in words.
- **A refused source** is in the job's operational log only (`source.refused`: service identity, time, target, operation, outcome, reason `sourceNotApproved`). It writes no hub row. An administrator's refused change of the list is one `refused` access-log entry with `door=sourceNotApproved`.
- No log holds a receipt id, a credential, an item title or a name (**Run**: `observability.test.ts`, `policy-watch-outbound-fields.test.ts`).

| Failure category | What it means | Shown to the user as |
|---|---|---|
| `throttled` | The source asked the hub to slow down | "the portal is busy" (receipts); banner (reads) |
| `timeout` | The source did not answer in time | "slow to answer" |
| `unavailable` | The source is down, or refused the call | "not available" |
| `bad_data` | An element could not be read; the good ones were stored | One alert for each; nothing in the list |
| `not_allowed` | The source is not on the approved list, or the mode is not `simulated` | Nothing is read |

Alerting is F-012's. The category is never shown raw.

## Receipts

Only a user who has opened the consultation can have its receipts read, and only an S&E Lead or Data Steward sees a receipt number. A list reads at most 10 receipts at the portal a request; the rest show their stored status and say so. A fresh status is stored only when it differs from the stored one or the stored time is five minutes old (DEC-F045-22), and only for a user who may act.

## Rollback

Revert the F-045 merge. Seeds and code move together; a partial rollback is not supported. No tenant, store or cloud resource is changed (architecture section 32.6).

## Known open items

- The store-request budgets of T-SPEED-02 and T-SPEED-05 are not met (the list makes 14 requests for a lead against a budget of 10). A product-owner ruling is needed (T058 CONFLICT).
- The engine runs' portal grants are not yet passed to the backend, so in a showcase the BFF reads only the started system's portal run (T095, T098).
- Whole-system tests, the probe, the showcase, the browser tests and the pictures wait for the GEN-035 record.

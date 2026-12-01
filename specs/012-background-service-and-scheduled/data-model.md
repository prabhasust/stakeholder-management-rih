# Data model: Background Service and Scheduled Work (F-012)

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Contracts**: [contracts/](./contracts/)

No business record is added. Every entity below is operational data about scheduled work, a copied Power Automate shape, or synthetic seed data. Data classes follow decision D-CLS and the DC handling table (`data-classification-privacy-standard.md` v2.4.0); each field carries the same class as `x-data-class` in the contracts (DC-03, API-09).

Field names, states and enumerations here are spelled exactly as in `contracts/job-control.openapi.yaml`, `contracts/job-events.schema.json`, `contracts/power-automate-flows.openapi.yaml` and `contracts/flows-seed.schema.json`.

## Shared enumerations

| Name | Values | Source |
|---|---|---|
| `startedBy` | `schedule`, `manual`, `recovery`, `send-back` | FR-002, FR-004, FR-005, D-Q4 |
| `runOutcome` | `running`, `succeeded`, `partial`, `failed`, `interrupted`, `refused`, `skipped-overlap` | FR-004, FR-006, research R-04, R-05 |
| `itemState` | `pending`, `in-progress`, `done`, `held-aside`, `discarded` | FR-005, FR-006, research R-05 |
| `failureCategory` | `unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`, `unavailable`, `timeout`, `bad_data`, `duplicate` (the shared taxonomy, CF-08) | FR-010 |
| `triggerRule` | `simulation`, `client` | FR-002, D-Q2, D-A09 |
| `callerKind` | `scenario-engine`, `test-runner`, `hub-administrator`, `hub-user`, `ust-support`, `unauthenticated` | FR-002, D-Q2 |
| `verifierKind` | `mock-token`, `real` | FR-002, T-21 |
| `triggerRefusalReason` | `unauthenticated`, `caller-kind-not-allowed`, `not-hub-administrator` | FR-002, research R-08 |
| `recipientRefusalReason` | `not-a-hub-user` | FR-007, D-B1 |
| `discardReasonCategory` | `duplicate-of-another-item`, `source-record-withdrawn`, `source-data-unusable`, `no-longer-needed`, `other` (**Proposal**: the list is the agent's; the product owner may change it) | FR-005, D-Q5, DEC-F012-05 |
| `auditAction` | `job.manual-trigger.used`, `job.manual-trigger.refused`, `held-aside.send-back`, `held-aside.discard`, `held-aside.action-refused`, `held-aside.content-read`, `held-aside.content-refused` | FR-002, FR-005, BE-21 |
| `flowRunStatus` (canonical) | `running`, `succeeded`, `failed`, `cancelled` | FR-009; content type 26 |
| `connectorMode` | `simulated`, `sandbox`, `live` (F-002 `ConnectorMode`) | FR-001, FR-013 |

## Job (definition)

Class `general`. Held as settings (A-04, BE-06); not stored as data.

| Field | Type | Rule |
|---|---|---|
| `jobId` | string, `^[a-z0-9-]{3,64}$` | Unique. F-012 defines only `synthetic-test-job` (D-Q3). |
| `schedule.anchor` | ISO 8601 date-time with zone | First scheduled time. |
| `schedule.everyMinutes` | integer 1 to 10080 | Interval between scheduled times (research R-03). |
| last scheduled time | read, not stored on the job | The `startTime` of the newest run history entry for the job with `startedBy: schedule`, read through `RunHistoryStore.latestScheduled(jobId)`; with no such entry, the `schedule.anchor` is the first due time. A real restart depends on the durable store (DEC-F012-02); in F-012 the store objects outlive the service object (TS-13, TS-15). |
| `connectors` | list of `CON-…` ids | Connectors the job may call; each checked against FR-003 at start-up. |
| `identityByConnector` | map `CON-…` → `service` | Only connectors whose catalogue `acts_as` is `service`. A connector whose row allows only the signed-in user cannot be listed; the service refuses to start with such a job (FR-003, US1 scenario 6). |

## Run history entry

Class `general` (D-CLS). Readable by hub administrators and UST support. **No identifier of a person, no business content, no token, no contact detail, no hub-user list, no refused recipient** (FR-004, D-B1, D-B2). The contract schema sets `additionalProperties: false`.

| Field | Type | Required | Notes |
|---|---|---|---|
| `runId` | UUID v4 | yes | |
| `jobId` | string | yes | |
| `startedBy` | `startedBy` | yes | |
| `late` | boolean | yes | `true` only for a late scheduled start (D-Q4). |
| `firstMissedTime` | date-time | when `late` | First scheduled time that passed while stopped. |
| `missedCount` | integer ≥ 1 | when `late` | |
| `triggeringEventTime` | date-time | no | Filled in F-012 only by the synthetic test job when a test supplies it (US1 scenario 7). |
| `resultReadyTime` | date-time | no | Set with `triggeringEventTime`, so NFR-PERF-07 and NFR-PERF-08 can be measured later. |
| `startTime`, `endTime` | date-time | `startTime` yes | `endTime` absent while `running`. |
| `outcome` | `runOutcome` | yes | |
| `itemsHandled`, `itemsDone`, `itemsHeldAside`, `itemsRejected`, `itemsWaiting` | integer ≥ 0 | yes | `itemsRejected` counts `bad_data` items, which are also held aside. `itemsWaiting` counts items left `pending` behind an open circuit. |
| `retries` | integer ≥ 0 | yes | Sum of connector retry counts in the run. |
| `failureCategory` | `failureCategory` | no | Most significant failure in the run. |
| `refusal` | object `{ reasonCategory: triggerRefusalReason }` | when `outcome = refused` | |
| `refusedRecipientCount` | integer ≥ 0 | yes | |
| `recipientRefusalReason` | `recipientRefusalReason` | when count > 0 | |
| `omittedFieldNames` | list of field names | yes | Fields dropped by the data-class filter (FR-008, CF-09). Names only, never values. |
| `requestIdentifier` | UUID v4 | yes | The job's request identifier, sent on every connector call (FR-004, BE-19, SIM-MCK-12). |
| `auditRecordRef` | UUID v4 | when a person acted | Manual start in `client`, send-back, discard, or a refusal (R-08). |
| `activeRunRef` | UUID v4 | when `skipped-overlap` | The run that was already active. |
| `heldAsideActions` | list of `{ action: "send-back" \| "discard", at, reasonCategory?, auditRecordRef, itemRef }` | no | A discard carries `reasonCategory`, one of `discardReasonCategory`; the API refuses a discard without it. The run history holds **no free text** (DEC-F012-05, decided 2026-12-01); free text is kept only in the audit record. Class `general`. |

**State transitions** (`outcome`):

```text
running --all items done--------------------------> succeeded
running --some items held aside or waiting---------> partial
running --no item done, run-level failure----------> failed
running --service stopped mid-run------------------> interrupted --on restart--> (a recovery run is started)
(no run) --caller refused--------------------------> refused        (entry written, nothing runs)
(no run) --start while a run of the job is active--> skipped-overlap (entry written, nothing runs)
```

## Work item

Class: the class of the content it carries (for the synthetic test job, `general`). Never in the run history; only its `itemRef` is.

| Field | Type | Notes |
|---|---|---|
| `itemRef` | string `^[A-Za-z0-9:-]{1,128}$` | `<jobId>:<itemKey>`; also the idempotency key (R-04, BE-13). |
| `jobId` | string | |
| `state` | `itemState` | |
| `scope`, `sensitivity` | as the source record | Kept unchanged through every state (DC-01, FR-005). |
| `attempts` | integer ≥ 0 | |
| `lastFailureCategory` | `failureCategory` | |
| `result` | opaque, class of the source | Recorded once; a second delivery of the same `itemRef` returns it (FR-006). |
| `content` | opaque, class of the source | A copy of a source record held by a custom component; in F-012 synthetic and in memory only. Its durable home is DEC-F012-02 (P20). Readable only through `GET /v1/held-aside-items/{itemRef}/content` with an approved elevation (D-Q5). |

**State transitions** (`itemState`):

```text
pending --claimed by a run----------------> in-progress
in-progress --success---------------------> done
in-progress --circuit open----------------> pending          (waits; counted in itemsWaiting)
in-progress --retry limit or bad_data-----> held-aside       (one support alert)
in-progress --service stopped-------------> pending          (on restart; no change to content)
held-aside --send-back (hub administrator)-> pending          (processed by a send-back run)
held-aside --discard with reason category-> discarded        (kept as a record of the decision; content released per source retention)
```

A `held-aside` item is never deleted on its own; its keeping period is the retention rule of its source record (D-Q5).

## Held-aside item (view)

The list view `HeldAsideItemSummary` returns `itemRef`, `jobId`, `runId`, `state` (`held-aside` or `discarded`), `failureCategory`, `heldAsideAt`, `scope`, `sensitivity`: class `general`, no content. Content is a separate, elevated read.

## Support alert

Class `general` (D-CLS). Sent through CON-13 to SYS-011 inside the environment that runs the hub (D-Q1), only once SYS-011 lists `general` in this branch's catalogue (OI-01); in F-012 sent to the CON-13 test double.

| Field | Type |
|---|---|
| `alertId` | UUID v4 |
| `jobId` | string |
| `runId` | UUID v4 |
| `occurredAt` | date-time |
| `failureCategory` | `failureCategory` |

Nothing else; `additionalProperties: false` (FR-005, BE-20).

If CON-13 refuses the alert (SYS-011 not yet approved for `general` in this branch) or is down, the alert stays in the `SupportAlertSink` outbox (in memory in F-012; durable with DEC-F012-02) and is re-sent later under the same `alertId`, so each held-aside item still produces exactly one alert (SC-002). The sink dedupes on `alertId`: a second delivery of an `alertId` it already holds is acknowledged and not stored again (TS-09).

## Audit record

Class `security` (D-CLS). The only place a person's identifier is kept (D-B2). Written through the `AuditLog` port; in F-012 to the audit-log test double; with F-008 to the audit log and SYS-011.

| Field | Type | Notes |
|---|---|---|
| `auditRecordId` | UUID v4 | Referenced by `auditRecordRef`. |
| `occurredAt` | date-time | |
| `action` | `auditAction` | |
| `jobId` | string | |
| `runId` | UUID v4 | When a run exists. |
| `itemRef` | string | For held-aside actions. |
| `triggerRule` | `triggerRule` | |
| `callerKind` | `callerKind` | |
| `userId` | string, 1 to 128 | Present when the caller's token was valid; absent for `unauthenticated`. |
| `reasonCategory` | `triggerRefusalReason`, or `elevation-required` for `held-aside.content-refused` | For refusals. |
| `discardReasonCategory` | `discardReasonCategory` | Required for `held-aside.discard`. |
| `discardReason` | string 1 to 500, optional | Free text for `held-aside.discard`. Kept only here, never in the run history (DEC-F012-05). |
| `elevationRef` | string 1 to 128 | For `held-aside.content-read`. |

## Caller verifier port

`CallerVerifier` returns the verified `callerKind` from a bearer token. It also identifies itself by a `kind` field, so `main.ts` can refuse a verifier that must not run in a client environment (T-21, TS-39).

| Field | Type | Notes |
|---|---|---|
| `kind` | `verifierKind`: `mock-token`, `real` | Set by the verifier itself, never read from a request. The `mock-token` verifier lives only under `tests/stand-ins/`. |

Start-up refusal: with a client environment profile, or with no profile set (treated as a client environment), `main.ts` refuses to start when the verifier's `kind` is `mock-token` or `JOB_TRIGGER_RULE` is `simulation` (research R-08).

Refusal reason on `startJobNow` (**Proposal**: research R-08 lists the three reasons without mapping them to caller kinds): no valid token gives `unauthenticated` (401). Under rule `client`, a `scenario-engine` or `test-runner` caller gives `caller-kind-not-allowed` (that kind is never allowed under the rule); a `hub-user` or `ust-support` caller, a signed-in person without the hub administrator role, gives `not-hub-administrator`. The read operations refuse a `hub-user` with `caller-kind-not-allowed`, as the contract states.

## Notification intent and recipient check

| Entity | Class | Notes |
|---|---|---|
| `NotificationIntent` | `general` for the synthetic test job's text; recipients `general-personal` | Built by a job; passed to `RecipientGuard`. Never logged. |
| Hub-user list (read through `HubUserDirectory`) | `general-personal` (SYS-001) | Never in the run history or any log (D-B1). In F-012: test hub-user list stand-in. |

## Flow and flow run (canonical, used by CON-09 and the domain)

Class `general` (SYS-007).

| Field | Type | Mapped from (copied interface; DEC-F012-03) |
|---|---|---|
| `flowName` | string `^[A-Za-z0-9-]{1,64}$` | path `flowName` |
| `runName` | string `^[A-Za-z0-9-]{1,64}$` | `name` |
| `status` | `flowRunStatus` | `properties.status` (`Running`, `Succeeded`, `Failed`, `Cancelled`) |
| `startTime`, `endTime` | date-time | `properties.startTime`, `properties.endTime` |
| `triggerName` | string | `properties.trigger.name` |
| `clientTrackingId` | string 1 to 128 | `properties.correlation.clientTrackingId` |

## Flows seed item (content type 26)

Extends the F-003 `MockSeedItem` (`data/synthetic/seed-access.ts`); schema in `contracts/flows-seed.schema.json`.

| Field | Notes |
|---|---|
| `itemId` | `FLOW-RUN-001` … `FLOW-RUN-006` |
| `kind` | `flow-run` |
| `scope`, `sensitivity` | `flows:general`, `general` |
| `responsiblePersonId` | `MOCK-BACKGROUND-SERVICE-PERSONA` |
| `permittedViewers` | `["MOCK-BACKGROUND-SERVICE-PERSONA"]` |
| `accessPlant` | `true` on exactly one item |
| `dataClass` | `general` |
| `startOffsetMinutes`, `endOffsetMinutes` | Offsets from T; re-based at mock-run creation (SYN-SEED-03) |
| `realInterfaceForm`, `mockSeedForm` | Same content: the copied run shape; structured fields only (P-02) |
| `simulatedMarking` | `true` (P-02) |

Seed envelope: `seedName: "sys-007"`, `marker: "SIMULATED DATA"`, `packId`, `packVersion`, `targetSysId: "SYS-007"`, `targetConId: "CON-09"`, `records` (six items), `faultFixtures` (two, left out of volume counts), `flows` (the two synthetic flow names and their trigger names).

## Answer-key connector-test entry

Extends F-003 `AnswerKeyRecord` for the six flow-run items: `seededBackends: ["SYS-007"]`, `expectedConnectorResults` naming IT-110 and the five fault tests with the expected shared outcome (SYN-KEY-06). Test-only; never loaded into the hub (SYN-KEY-04).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/spec.md` | G2-approved | `c5c7fc6d6cfa` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `specs/002-connector-framework-and-mock/data-model.md` | merged F-002 | `9a238cc8e872` |
| `data/synthetic/seeds/sys-007.json` | F-003 output | `e050a9c01426` |

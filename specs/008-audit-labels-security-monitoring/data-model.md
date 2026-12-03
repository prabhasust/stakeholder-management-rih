# Data Model: Audit, Labels, Security Monitoring and Privileged Access (F-008)

**Source:** spec FR-001 to FR-037, Key Entities, Data and classification. Reuses F-002 `ConnectorCall`, `ConnectorResult`, `ConnectorError`, `MockRun`, `MockPersona`, `MockRequestLog`, `FaultMode` and F-003 `PackItem`, `MockSeed`, `SeedAccessMetadata`, `AnswerKeyRecord` unchanged. The identifiers below are spelled the same way in `plan.md` and `contracts/`.

## 1. Shared value sets (one spelling everywhere)

| Name | Values | Source |
|---|---|---|
| `SensitivityLevel` | `general`, `sensitive`, `restricted` (display names are a setting; default "General", "Sensitive", "Ministerial – restricted") | FS-ACC-04; DC-04; FR-018 |
| `SecurityEventType` | `signin`, `record.read`, `record.change`, `record.export`, `access.denied`, `permission.change`, `admin.action`, `privilege.elevated`, `ai.query`, `flow.failed` | SIM 5.2 |
| `EventResult` | `allowed`, `denied`, `failed` | SIM 5.2 example (`allowed`); **Proposal** for the other two |
| `ElevationStep` | `requested`, `refused_at_submission`, `approved`, `refused`, `approval_refused_by_hub`, `lapsed`, `started`, `ended`, `ended_early`, `removal_failed` | FR-007; P-07. `unmatched` (P-06) is an event only, never a step: see section 2 |
| `PamFeed` | `requests`, `approval_attempts` (the two CON-14 lists the reconcile job reads; each has one stored cursor) | D-CUR |
| `StoreOnlyStep` | `tool_accepted` (the tool gave the request an identifier). Written to `srih_elevationstep`, never sent as an event | ADR-001 |
| `RequestOutcome` (hub) | `refused_at_submission`, `awaiting_approval`, `approved`, `refused`, `approval_refused_by_hub`, `lapsed`. **Derived** from the steps (section 2), never stored as a column | Key Entities |
| `SubmissionRefusal` | `role_not_on_list`, `over_maximum`, `tool_unavailable`. A request with a missing or malformed reason, role or minutes is answered 400 and records nothing (US1-3), so it has no recorded code | FR-002; FR-004; P-03; `tool_unavailable` is a Proposal (the request could not reach CON-14, so no access is given) |
| `HubApprovalRefusal` | `approver_in_support_group`, `approver_not_in_approver_group`, `approver_is_requester`, `approval_after_lapse` | FR-003; D-APR; R-08 |
| `ToolRequestState` (PAM mock) | `awaiting_approval`, `approved`, `denied`, `lapsed`, `ended` | SIM 5.3 (approve, deny) |
| `RemovalOutcome` | `not_due`, `done`, `failed` | FR-005; SIM 5.3 fault modes |
| `EndReason` | `expired`, `ended_early` | FR-004 |
| `AlertRule` | `mass_export`, `repeated_denials`, `privilege_elevation`, `admin_restricted_read`, `ai_permission_test_failure`, `flow_failure` | FR-013 |
| `AdminRole` (detail value) | `support_admin`, `hub_administrator` | FR-013; D-ALR |
| `PamFaultMode` | `none`, `approval_never_arrives`, `removal_fails`, `approval_check_off` | FR-030; P-09 |
| `FaultMode` | F-002: `none`, `down`, `slow`, `throttled`, `bad_data`, `duplicate` | SIM-MCK-05 |

**Mapping tool state to hub outcome:** `approved` → the hub runs its check at its own read time: `approved` if it passes, else `approval_refused_by_hub`; `denied` → `refused`; `lapsed` → `lapsed`; a request the tool never answers lapses by the hub's own clock (FR-004).

**Which clock (decision D-CLK, plan feedback 1, CHK003):** the approval's arrival time `A` is the hub's clock at the moment the reconcile job reads the approval. The tool's `decidedAt` is stored on the step as `toolDecidedAt`, evidence only; it never decides. An approval read at or after `submittedAt + requestedMinutes` is refused as `approval_after_lapse`. Because the hub reads on an interval (`reconcileIntervalSeconds`), an approval the tool took in time can be refused when the read comes late; this fails closed.

## 2. Hub entities (Dataverse tables through CON-08, ADR-001)

All four are class `security`, readable only by the compliance reviewer role (D-Q10), kept for `elevationRetentionYears` (default 7; the cursor table keeps only the latest row per feed). **Two tables are the audit record and are append-only; the other two are working state** (decisions D-STO, plan feedback 1, and D-CUR, plan feedback 2):

| Table | Role | What the hub service may do | What no hub role may do |
|---|---|---|---|
| `srih_elevationrequest` | Audit record | create, read | update, delete |
| `srih_elevationstep` | Audit record | create, read | update, delete |
| `srih_securityeventoutbox` | **Working state, not an audit record** | create, read, and update the four delivery columns only (`status`, `attempts`, `nextAttemptAt`, `lastErrorCategory`) | update any other column, delete (this feature deletes nothing; disposal is for the D-Q5 feature) |
| `srih_readcursor` | **Working state, not an audit record** (D-CUR) | create, read, and update `cursor` and `updatedAt` only | update `feed`, delete |

The outbox and the cursor table are the only exceptions to "create and read only" and are left out of the append-only tests (T-STO-01, TS-RPT-02). The audit record of every step is the step table; an outbox entry is only the delivery state of one event; a cursor row is only the place the hub stopped reading.

### `ReadCursor` — table `srih_readcursor` (working state, decision D-CUR)

| Field | Type and rule | Updatable? |
|---|---|---|
| `feed` | `PamFeed`, key; one row per feed | No |
| `cursor` | the opaque string the privileged access tool issued, 1–128 characters of `[A-Za-z0-9_.~-]`; the hub never builds, parses or compares it, and no clock is involved. Absent until the first read completes | Yes |
| `updatedAt` | hub clock, for the run team's log only; never passed to the tool | Yes |

The reconcile job passes the stored `cursor` back on the next read, or omits it on the first read. It stores the `cursor` of a response only after every page of that read has been turned into steps and queued events, so a failed read re-reads the same range. An attempt or request the tool stamped earlier than the last read, but made visible after it, is still listed because the tool's cursor orders by what it recorded, not by time. Duplicates are ignored by `eventKey`. **Stored cursor refused (decision D-CUR-400, plan feedback 3):** when the tool answers 400 to a stored cursor, the hub clears that feed's `cursor` (sets it absent), re-reads from the first page, and stores the new cursor only after the whole read is queued; items already seen are ignored by `eventKey`. The hub does not retry the refused cursor and does not report the 400 as an outage.

### `ElevationRequest` — table `srih_elevationrequest` (append-only, written once)

Every field is written when the request is accepted and never changes. Nothing about the outcome is on this row.

| Field | Type and rule | Source |
|---|---|---|
| `requestId` | UUID v4, key | — |
| `requesterId` | directory identifier of the caller, taken from the token, never the body (BE-09) | FR-002 |
| `role` | must be a `supportRoles[].roleId` in settings, except that a request refused for `role_not_on_list` records the role as sent | FR-002; D-Q6 |
| `scopesOpened`, `levelsOpened` | copied from the role at submission, so the report shows what it opened even if the setting later changes; empty when the role is not on the list | FR-008 |
| `reason` | 1–500 characters after trimming, required; stored, never sent in an event. Over 500 is answered 400 and records nothing (D-RSN) | FR-002; P-03; FR-011 |
| `requestedMinutes` | integer 1 or more; a value over `maxElevationMinutes` is recorded and refused as `over_maximum` | FR-002; FR-004 |
| `submittedAt` | hub clock | D-Q8 |

### `ElevationStepRecord` — table `srih_elevationstep` (append-only)

Each later happening is a new row. Nothing is rewritten.

| Field | Type and rule |
|---|---|
| `stepId` | UUID v4 |
| `requestId` | the `ElevationRequest` it belongs to |
| `step` | `ElevationStep` or `StoreOnlyStep` |
| `at` | the hub's clock when the step was recorded (for `approved` and `started`, the arrival time `A`; for `ended`, `A + requestedMinutes`) |
| `actorId` | requester, approver or `hub-service` |
| `detailCode` | `SubmissionRefusal`, `HubApprovalRefusal` or removal code, else null |
| `toolRequestId` | string ≤ 64, only on `tool_accepted` |
| `toolDecidedAt` | the tool's own timestamp of the approval or refusal, evidence only; only on `approved`, `refused`, `approval_refused_by_hub` |

**Derived view (computed on read by `deriveElevationView`, never stored):**

- `outcome` is set by the first terminal step in `at` order: `refused_at_submission`, `approved`, `refused`, `approval_refused_by_hub` or `lapsed`. With none of these and a `tool_accepted` step it is `awaiting_approval`. A later terminal step (for example `approval_refused_by_hub` after `lapsed`) stays in the list and sends its event, and does not change the outcome (P-14).
- `refusalCode` is the `detailCode` of the step that set the outcome, else null. `approverId` is the `actorId` of the `approved`, `refused` or `approval_refused_by_hub` step.
- `actualStart = approved.at`; `approvedEnd = approved.at + requestedMinutes`; `actualEnd = ended_early.at` if present, else `approvedEnd` once reached; `endReason`; `removalOutcome` from the `removal_failed` step, else `done` once the tool reports it, else `not_due`.
- An `unmatched` tool request has no hub request, so it has no step row and `unmatched` is not an `ElevationStep`; it is an event only (`privilege.elevated`, detail `step=unmatched`), with key `unmatched:<toolRequestId>`. The detail value `unmatched` is allowed for this event only.

### Hub check answer (FR-001, decision D-SCP)

`hasActiveElevation(directoryId, at)` returns `{ active: boolean, scopes: string[], levels: SensitivityLevel[] }`. When `active` is true, `scopes` and `levels` are the union of `scopesOpened` and `levelsOpened` over every active elevation of that person (P-05); when false both are empty. F-009 enforces them; this feature tests the returned value (US1-19, TS-ELEV-20). `openedBy` is that union as a function of its own.

### `SecurityEventOutboxEntry` — table `srih_securityeventoutbox` (working state)

| Field | Type and rule | Updatable? |
|---|---|---|
| `eventKey` | unique; `elevation:<stepId>`, `audit:<auditRecordId>`, `approval-attempt:<toolRequestId>:<attemptId>`, `unmatched:<toolRequestId>` or `<sourceFeature>:<id>`; a second insert with the same key is ignored (duplicate, not an error) | No |
| `event` | a `SecurityEvent` (section 3) | No |
| `status` | `pending`, `delivered`, `held` | Yes |
| `attempts`, `nextAttemptAt`, `lastErrorCategory` | shared error category only, no vendor text | Yes |

## 3. `SecurityEvent` (SIM 5.2 format; exactly these fields, FR-010)

| Field | Type and rule | Data class |
|---|---|---|
| `time` | ISO 8601 with offset | `security` |
| `source` | `srih-hub` for every event the hub sends, including forwarded audit events and elevation steps (US1-18) | `security` |
| `type` | `SecurityEventType` | `security` |
| `user` | directory identifier of the acting account, `[A-Za-z0-9-]{1,64}`; never a work email | `security` |
| `scope` | the record's ring-fence scope code; `hub` for an event about no business record (elevation steps, sign-in) — **Proposal** P-F008-07 | `security` |
| `sensitivity` | `SensitivityLevel` of the record; `general` for an event about no business record | `security` |
| `record` | `{ "table": string ≤ 64, "id": string ≤ 64 }`; for elevation steps `srih_elevationrequest` and the `requestId` (P-07) | `security` |
| `result` | `EventResult` | `security` |
| `detail` | grammar below | `security` |

**`detail` grammar (R-10, Proposal P-F008-06):** `pair (";" pair)*`; `pair = key "=" value`; `key ∈ {step, rows, adminRole, permissionTest, origin, auditId, flowId, action, refusal, door, requestId}`; `value` matches `[A-Za-z0-9_.:-]{1,64}`; whole string ≤ 512 characters; an unknown key or free text is refused by the event builder before it reaches the outbox. **Reason text never leaves the hub (plan feedback 3):** `reason` is not a key; a detail carrying `reason=` is refused by the event builder and by the monitoring mock (TS-EVT-03). `refusal=<code>` carries the tool's refusal code of a refused approval attempt (FR-003). Values used by the alert rules: `rows=<integer>` (`record.export`), `adminRole=support_admin|hub_administrator` (`record.read`), `permissionTest=failed` (`ai.query`), `step=<ElevationStep>` or `step=unmatched` (`privilege.elevated`), `origin=m365_audit;auditId=<id>` (forwarded audit events).

**Refusal events (FR-010, US2-13, Proposal P-17):** an `access.denied` event for a refused call carries `door=<Door>;requestId=<id>`; the builder refuses an `access.denied` detail that has one of the two and not the other. `Door` is `dataverse_api`, `sharepoint_link`, `power_bi`, `assistant`, `bff`, `connector_endpoint` or `webhook` (F-043 confirms the list). `requestId` is the identifier of the refused call (the `x-correlation-id` of the HTTP call), not an elevation request identifier. A refused change to an elevation record adds `action=modify_elevation_record`. A refused approval attempt read from the tool (FR-003, Proposed) carries `action=approve_elevation;refusal=<HubApprovalRefusal>`, with `user` the approver. Rules read none of `door`, `requestId`. `access.denied` events from refused approval attempts count toward the repeated-denials rule for the approver, like any other denial.

**Audit-to-event mapping (FR-016):** read → `record.read`; change → `record.change`; export → `record.export`; permission change → `permission.change`; administrator action → `admin.action`; `result = allowed`. **Scope and sensitivity (PR feedback 1, item 2):** taken from the hub's `document` record for the audit event's item (`driveItemId` = the audit record's `objectId`), read on the server through CON-08. There is no default. When that record cannot be read or found, `sensitivity = restricted` and the detail carries `action=restricted_record_not_found` (no such record, or the service may not see it) or `action=restricted_record_unreadable` (the store failed or the row had no usable level).

## 4. SIEM mock state (SYS-011, no seed)

| Entity | Fields |
|---|---|
| `ReceivedEvent` | the `SecurityEvent` as received, `receivedAt`, `idempotencyKey` |
| `ReceivedField` | field name, data class looked up from the event field map, `approved` (true only if the class is in the catalogue list for SYS-011) — SIM-MCK-10 |
| `Alert` | `alertId`, `rule` (`AlertRule`), `triggeringEventIndexes[]`, `raisedAt`, `channelMessage` (text the mock would post to the simulated security channel; D-Q3), `elevationRequestId` when the rule is `privilege_elevation` |
| `StatusPage` | mock version, real-interface version, counts, latest alerts with their channel messages, elevations with their start and end (FR-015) |

**Rules:** `mass_export`: `type = record.export` and `rows > exportAlertThresholdRows`. `repeated_denials`: the fifth `access.denied` for one `user` whose `time` is within ten minutes of the first of those five (inclusive window of 600 s); raised once per window. `privilege_elevation`: `type = privilege.elevated` and `step = started`. `admin_restricted_read`: `type = record.read`, `sensitivity = restricted` and `adminRole` present. `ai_permission_test_failure`: `type = ai.query` and `permissionTest = failed`. `flow_failure`: `type = flow.failed`. An event raises at most one alert per rule.

## 5. PAM mock state (SYS-012, no seed)

| Entity | Fields |
|---|---|
| `ToolRequest` | `id`, `user`, `role`, `reason` (held, never returned), `minutes`, `submittedAt`, `state` (`ToolRequestState`), `approverId`, `approverGroups[]`, `decidedAt` (the tool's clock; evidence only, the hub's clock decides), `removal` (`RemovalOutcome`). The hub reads support-group membership of the approver from `approverGroups` |
| `ApprovalAttempt` | `attemptId` (unique within the run), `requestId`, `approverId`, `at`, `accepted` (bool), `refusal` (`HubApprovalRefusal` spelling). The hub lists the refused ones through CON-14 (**Proposed**, P-16, CR-F008-04) |
| Settings | approver group, support group and their members (from the test inputs), `PamFaultMode` |

**Mock rules:** approval accepted only if the approver is in the approver group, not in the support group, not the requester, and `submittedAt <= at < submittedAt + minutes` (D-LAPSE); else the attempt is logged and refused. With `approval_check_off` every approval is accepted. A request whose window passes unapproved becomes `lapsed`. At `decidedAt + minutes` the mock removes the support group membership (`removal = done`), or with `removal_fails` sets `removal = failed`. It sends nothing to the SIEM mock (D-Q11).

## 6. Audit and labels mock state (SYS-010, seeded)

| Entity | Fields (Graph names, SIM-M365-01) | Data class |
|---|---|---|
| `AuditLogRecord` | `id`, `createdDateTime`, `auditLogRecordType`, `operation`, `service`, `userId`, `objectId`, `auditData` (`SensitivityLabelId`, `SiteUrl`) | `security` |
| `AuditLogQuery` | `id`, `filterStartDateTime`, `filterEndDateTime`, `status` | `security` |
| `SensitivityLabel` | `id`, `name`, `sensitivity` (position in the mapping) | `general` |
| `RetentionLabel` | `id`, `displayName` | `general` |
| `DriveItemLabels` | `driveId`, `itemId`, `sensitivityLabelId`, `retentionLabelName`, plus the seed item's scope, sensitivity and `permittedViewers` | `general` |

The connector maps `auditData.SensitivityLabelId` to `SensitivityLevel` through `sensitivityLabelMapping`, and `auditData.SiteUrl` to a scope through the per-scope document site setting (A-06 and OD-3 confirm both in sandbox).

## 7. Pack additions (FR-033 to FR-037; schema `contracts/pack-additions.schema.json`)

| Entity | Fields | Volume |
|---|---|---|
| `StaffAccount` (cast extension) | `personId`, `directoryId`, `persona`, `scope`, role label, `simulatedMarking` | 8 (R-13) |
| `AuditEventItem` (`PackItem.kind = "audit-event"`) | F-003 `PackItem` fields plus `operation`, `actorPersonId`, `objectItemId` | 31 (R-14) |
| `DocumentLabelItem` (`kind = "document-labels"`) | `objectItemId`, `sensitivity`, `driveId`, `itemId` | one per document item |
| `AccessPlant` flag | on seed items whose `permittedViewers` holds one of the two mock personas and not the other | exactly 20 |
| `FaultFixture` | `mock` (`sys-010`, `sys-011`, `sys-012`), `kind` (`duplicate`, `malformed`), `payload` | exactly 2 per mock |
| `SecurityEventInput` | `inputId`, `event`, `expectedAlerts[]` | one per type, plus each threshold and negative case in US2-5 to US2-7, US2-12 |
| `ElevationScenarioInput` | `inputId`, `request`, `approvalAt` offset, `approver`, `pamFault`, `expected` (`RequestOutcome`, steps, active windows) | one per US1 outcome |
| `AnswerKeyRecord` extension | `seededBackends` (`["SYS-010"]` or `[]` for SYS-011/012 inputs), `expectedConnectorResults[]` with `{ test, expected }` | one per item a connector test uses |

**Seed state transitions:** unchanged from F-003 (`draft → safety-validated → seed-derived → reconciled`). The SYS-010 seed's records are replaced; its reconciliation compares against the audit-event and document-label items instead of the 18 generic items, and SYN-CHK-15 and SYN-CHK-16 must stay green (US4-4).

## 8. State transitions

Each arrow below is a **new appended row** in `srih_elevationstep`. No row is updated. The outcome names are the derived view (section 2).

```text
Request (rows appended; outcome derived)
  submit ── missing or malformed item ─► 400, nothing appended
  submit ── role not on list or over maximum ─► request row; step refused_at_submission (detail role_not_on_list | over_maximum)
  submit ── valid ─► request row; step requested; CON-14 create
        ── CON-14 accepts ─► step tool_accepted (toolRequestId)             outcome awaiting_approval
        ── CON-14 unreachable ─► step refused_at_submission (tool_unavailable)  outcome refused_at_submission
  awaiting_approval ── tool approved, hub check passes, read at A < S + M ─► steps approved, started   outcome approved
  awaiting_approval ── tool approved, hub check fails, or read at A >= S + M ─► step approval_refused_by_hub   outcome approval_refused_by_hub
  awaiting_approval ── tool denied ─► step refused                                  outcome refused
  awaiting_approval ── now >= S + M, no approval read ─► step lapsed                outcome lapsed
Elevation (derived from approved)
  active ── now >= approvedEnd ─► step ended (then removal_failed if the tool reports it)
  active ── end early ──────────► step ended_early
Terminal outcome = first terminal step in time order; a later terminal step is kept, sends its event and leaves the outcome as it was.
```

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/spec.md` | Draft for G3 re-approval (G2 approved `729baa642f0b`) | `a94371522242` |
| `specs/002-connector-framework-and-mock/data-model.md` | F-002 | `9a238cc8e872` |
| `specs/003-synthetic-data-pack-and/data-model.md` | F-003 | `c730af6cf84c` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |

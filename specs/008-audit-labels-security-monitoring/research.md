# Research: Audit, Labels, Security Monitoring and Privileged Access (F-008)

**Status:** Ready for review (G3). Every item is labelled **Source**, **Assumption** or **Proposal**. The spec has no open `NEEDS CLARIFICATION` marker; the items below resolve the technical unknowns the plan found. Anything a person must still decide is a named decision (OD-n) with an owner and a gate; none is treated as satisfied.

## R-01 Runtime, language and packages

- **Decision:** Reuse the repository pins exactly: Node.js 24.18.0, npm 11.16.0, TypeScript 5.9.3 (strict), tsx 4.20.6, Vitest 4.0.15, ESLint 9.39.1, Prettier 3.7.4, dependency-cruiser 18.9.0, `@types/node` 24.10.1. HTTP on `node:http`, hashing and identifiers on `node:crypto`. **No new package.** **Source:** `package.json`; F-003 plan, Technical Context; technology radar v2.7.0 (TypeScript, Vitest, ESLint, dependency-cruiser).
- **Rationale:** F-002 built its mock server and connector framework on the Node standard library. A second HTTP or validation library would fork that and needs an ADR (AGENTS.md rule on new dependencies).
- **Alternatives considered:** an OpenAPI mock server package (radar: trial) — rejected, the mocks hold rules (alert rules, approval checks) that a generic stub cannot run; a JSON-schema validator package — rejected, F-002 already validates with small hand-written checks (`mocks/shared/contract-loader.ts`) that the pair can read.

## R-02 Where the hub-side rules live

- **Decision (Proposal, ADR-005):** One shared module, **`packages/security-domain/`**, holds the elevation rules, the hub's approval check, the security-event builder, the outbox rules and the ports. `services/bff` (submit, end early, access report) and `services/background` (reconcile, lapse, forward audit events, dispatch) both import it. **Source for the layout:** `governance/standards/README.md` ("packages/<name>/ Shared code"); BE-03, BE-04.
- **Rationale:** both services apply the same rules (FR-001 to FR-008). A copy in each would fork the check that FR-001 says is the only route to access.
- **Alternatives considered:** all code in `services/bff` with the background jobs importing it — rejected, one service importing another's internals; a new `services/security` service — rejected under BE-01, it adds a deployable with no requirement that needs one.

## R-03 Where the hub keeps its own elevation record and the event outbox

- **Source:** FR-005, FR-007, FR-008 need a durable, append-only record kept seven years by default. Constitution P20: Dataverse is the system of record and custom components keep no copies. Radar: "Operational store for custom services — hold; NFR-ARC-01 allows no store outside the client tenant". Catalogue SYS-006 (Dataverse) approves `security`.
- **Decision (Proposal, ADR-001; D-STO):** Four Dataverse tables, reached through the record-store connector CON-08 (the fourth, `srih_readcursor`, holds the two CON-14 read cursors, D-CUR). `srih_elevationrequest` and `srih_elevationstep` are the audit record and are append-only: a request is written once, and every later step (tool accepted, approval, refusal, lapse, end) is a new row; the outcome is derived from the rows and never updated. `srih_securityeventoutbox` is working state and may update its four delivery columns; `srih_readcursor` is working state and may update `cursor` and `updatedAt`; both are kept out of the append-only tests. `packages/security-domain` depends only on the ports `ElevationRecordStore` and `SecurityEventOutbox`.
- **Gap and decision OD-1 (decided 2026-12-01, product owner):** CON-08 and its mock belong to F-005, which is not merged in this branch. F-008 depends on F-005: the Dataverse adapter tasks are ordered last and start after F-005 is merged. Until then the simulated suite uses an in-memory adapter under `tests/support/` (test code, never shipped) that refuses update and delete on the audit tables. The `features.yml` change (add F-005 to F-008's `depends_on`) is listed for the next replanning. Until the Dataverse adapter exists the plan does **not** claim FR-005, FR-008 or NFR-INT-03 durability as met outside the simulated suite.
- **Alternatives considered:** a hub-owned database or Azure storage — rejected, radar `hold` and NFR-ARC-01; keeping the record only in the privileged access tool — rejected by FR-005 ("its own record") and D-APR.

## R-04 How each backend mock runs (SIM-MCK-01, SIM-MCK-14)

- **Decision (Proposal, ADR-002):** The three mocks are route handlers mounted on the F-002 loopback mock-control server through one new shared module, **`mocks/shared/backend-router.ts`**. Each mock's address is `http://127.0.0.1:<port>/v1/mock-runs/{runId}` plus its own prefix (`/siem`, `/pam`, `/m365`). The address is a connector setting (SIM-MCK-03), the run gives isolation and the run credential is the mock token (F-002 FR-010, FR-011). `npm run start:local` starts all of them (SIM-MCK-14).
- **Gap in F-002:** a run needs a non-empty seed (`mocks/shared/seed-loader.ts`), but SYS-011 and SYS-012 have no seed (Synthetic Data Specification v1.3 §8.3). F-008 adds an **additive** operation, `POST /v1/seedless-mock-runs`, limited to `sys-011` and `sys-012`, in its own contract (`contracts/seedless-mock-runs.openapi.yaml`) and an additive `MockRunManager.createSeedless()`. F-002's contract file and its existing operations are not changed.
- **Alternatives considered:** a separate process per mock — rejected, three more ports and start-up checks for no requirement; an empty placeholder seed for SYS-011/012 — rejected, it breaks the §8.3 exception and SYN-CHK-18 reads it as a seed.

## R-05 Time in the mocks and the hub

- **Decision:** Every time-dependent rule takes a `Clock` port (`now(): Date`). The PAM mock, the SIEM mock's ten-minute window and the hub's lapse, expiry and active check all read the injected clock. Integration tests build the mocks in-process with a fake clock and serve them on loopback; `start:local` uses the system clock. No HTTP clock operation is added. **Source:** SIM-RT-08 (the simulation sets time on the mocks), cited in spec NFR-SEC-L04 row.
- **Rationale:** US1-15 needs minute 50, 60 and 61 exactly; real waits would make the suite slow and flaky.

## R-06 The elevation clock and the lapse boundary

- **Source:** D-Q8; G2 approval note (2026-12-01): "an approval that arrives at or after the end of the requested duration is too late and gives no access".
- **Decision (D-LAPSE):** with `submittedAt` S, requested minutes M and approval time A: the approval is in time only if `S <= A < S + M`. The elevation then runs over the half-open interval `[A, A + M)`. The hub's check answers yes at time t only if `A <= t < A + M` and the elevation was not ended early at or before t. A 60-minute request approved at minute 60 has lapsed. The US1-15 wording is in the spec (`checklists/spec-changes.md`).
- **Decision (D-CLK, CHK003 option 2, product owner, 2026-12-01):** `A` is the hub's own clock at the moment the reconcile job reads the approval. The tool's timestamp (`decidedAt`) is stored as `toolDecidedAt`, evidence only. If the hub's clock has already passed `S + M`, the approval is refused as `approval_after_lapse` whatever the tool says. The cost is that a late read can refuse an approval the tool took in time; it fails closed. With the reconcile interval at 30 seconds (R-07), the loss is at most one interval.
- **Decision (D-WIN, CHK006 option 1, accepted 2026-12-01):** the clock starts at approval, so the most one request can give is 2M − 1 minutes counted from submission. FR-004 states it once; no other file repeats the figure as a rule.

## R-07 How the hub learns the outcome from the privileged access tool

- **Source:** FR-003 ("the hub offers no approval operation; it reads the outcome through CON-14"); SIM 5.3 interface has `GET /pam/requests/{id}` and no notification.
- **Decision (Proposal, ADR-004):** A reconcile job in `services/background` reads every open request through CON-14 on a fixed interval (setting `reconcileIntervalSeconds`, simulation placeholder 30). For each new approval it applies the hub's approval check (D-APR) using its own clock (D-CLK), then appends the step and queues the event. The same job lists the tool's refused approval attempts after the last cursor the tool issued (`GET /pam/approval-attempts?cursor=`; the hub stores the cursor and passes it back, and no clock is compared, D-CUR) and queues one `access.denied` event for each (**Proposed**, P-16, CR-F008-04: SIM 5.3 has no such operation, so the requirement stays Proposed until the baseline is changed). Lapse and expiry are computed from the hub's own record, so an access decision never waits for the job (FR-005).
- **Alternatives considered:** a webhook from the tool — rejected, SIM 5.3 defines none and it would add an inbound entry point to secure; reading on each access check — rejected, it puts the tool on the path of every hub read.

## R-08 Approver membership the hub can check today

- **Source:** FR-003, FR-028 (the mock reports "the approver's group membership and its arrival time, so the hub can make its own check"); D-APR.
- **Decision (Proposal P-F008-03, owner security lead, G3):** in this feature the hub checks the approver against the group names in its settings (`approverGroupId`, `supportGroupId`), using the memberships the tool reports, and also refuses any approver who is the requester. When F-009 provides directory reads through CON-01, the hub reads membership from the directory instead. The residual risk (a compromised tool could misreport membership) is in `threat-model.md` T-PAM-04.

## R-09 Delivering security events with no loss (FR-012, NFR-INT-03)

- **Decision (Proposal, ADR-004):** Every event is first written to the outbox (same store as R-03) with a unique `eventKey`. A dispatch job sends due events in batches of at most 100 through CON-13, with an `Idempotency-Key` header per batch derived from the event keys. Success marks them delivered; a retryable failure (`timeout`, `unavailable`, `throttled`) sets the next attempt after the larger of the back-off and the `Retry-After` time; there is no attempt cap, so an outage of any length loses nothing. A non-retryable failure holds the batch with status `held` and logs an operational error for a person. **Source:** IA-07, IA-08, IA-09, BE-13, BE-17; `connectors/shared/retry.ts`.
- **Format note:** the SIM 5.2 event has no identifier field and FR-010 allows no other field, so the key travels in the HTTP header, not the event.

## R-10 Shape of the `detail` field (D-ALR, FR-011)

- **Decision (Proposal P-F008-06, owner security lead, G3):** `detail` is a string of `key=value` pairs separated by `;`, keys from a fixed list (`step`, `rows`, `adminRole`, `permissionTest`, `origin`, `auditId`, `flowId`, `action`, `refusal`, `door`, `requestId`), values matching `[A-Za-z0-9_.:-]{1,64}`, total length at most 512. No free text is accepted, so record content, opinion or work details cannot enter an event. The full grammar is in `data-model.md`.

## R-11 Microsoft interfaces CON-12 copies (SIM-M365-01)

- **Decision (Proposal, ADR-003):** CON-12 and its mock copy this Microsoft Graph v1.0 subset: audit log queries (`POST /security/auditLog/queries`, `GET /security/auditLog/queries/{id}`, `GET /security/auditLog/queries/{id}/records`); retention labels (`GET /security/labels/retentionLabels`); sensitivity labels (`GET /security/informationProtection/sensitivityLabels`); applying labels to a file (`POST /drives/{driveId}/items/{itemId}/assignSensitivityLabel`, `PATCH /drives/{driveId}/items/{itemId}/retentionLabel`); reading them back (`POST /drives/{driveId}/items/{itemId}/extractSensitivityLabels`, `GET /drives/{driveId}/items/{itemId}/retentionLabel`). Errors use the Graph error body; throttling returns 429 with `Retry-After`; paging uses `@odata.nextLink`; the request identifier is `client-request-id`.
- **Update at convergence feedback 1 (2026-12-03): OD-3 is done.** A person checked each row against Microsoft's documentation; the paths and v1.0 hold for the audit query, `assignSensitivityLabel`, `extractSensitivityLabels` and the two retention label calls. The two list operations (sensitivity labels: beta only; retention labels: delegated only) are not called: both lists are settings (decisions 2 and 6). `assignSensitivityLabel` is metered (USD 0.00185 per call; decision 4). The accepted subset and permissions are in ADR-003. The text below is the original gap, kept for the record.
- **Verification gap (named decision OD-3, owners: connector engineer and security lead; condition of G4, not of G3, decided 2026-12-01; closed 2026-12-03, see above):** these paths, their version (v1.0 or beta), their permissions and whether `assignSensitivityLabel` is a metered API were written from the agent's knowledge, not checked against current Microsoft documentation (the Microsoft Learn connection was not authorised). Each fact stays marked **Confirm** in ADR-003. The catalogue rule says limits come from current vendor documentation. A person confirms each row of ADR-003 against Microsoft Learn before G4 is approved; a change goes into the contract before tasks.
- **Change notifications:** none of these resources is assumed to send change notifications, so the mock sends none (SIM-M365-03). Listed under "what the mock leaves out" for sandbox confirmation.

## R-12 Least permission for CON-12 (FR-025, NFR-SEC-A06, NFR-SEC-A11)

- **Update at convergence feedback 1 (2026-12-03), replaces the proposal below:** audit read: application `AuditLogsQuery-SharePoint.Read.All` and `AuditLogsQuery-Entra.Read.All`; labels: delegated `Files.ReadWrite.All` and `Files.Read.All`, on behalf of the signed-in user; no `Sites.Selected`, no `RecordsManagement.Read.All`, no `InformationProtectionPolicy.Read.All`, no application file permission. The four entries are approved in the register (OD-2). See ADR-003.
- **Superseded proposal (ADR-003 first draft):** application permissions, because the job runs with no user: `AuditLogsQuery.Read.All` (read audit), `RecordsManagement.Read.All` (list retention labels), `InformationProtectionPolicy.Read.All` (list sensitivity labels) and `Sites.Selected` with a per-site grant to the document sites only (apply and read labels), in place of `Files.ReadWrite.All` or `Sites.ReadWrite.All`. None is in `graph-permission-register.yaml`; its rule `application_permissions_need: "ADR + security lead + client approval"`. The register entries are drafted in `change-requests.md` CR-F008-02 for the security lead. Until approved, `check_graph_scopes.py` fails any code that names them, so the connector code refers to them only through the register-approved names after approval (OD-2, decided 2026-12-01: approval is needed before any code that requests the permission, at G4; owner security lead).

## R-13 Cast for the pack additions (FR-034, FR-037)

- **Source:** FR-034 needs "the two UST support administrators", approvers, a compliance reviewer and a hub administrator (SIM 6.2). The F-003 cast (`data/synthetic/persons/cast.json`) has three people and none of these personas.
- **Decision (Proposal P-F008-01, owner data designer, by G3):** the generator adds **role-only staff accounts** to the cast: fixed identifiers and role labels (for example `STAFF-UST-SUPPORT-01`, display "Support administrator 1"), no invented personal name, built from fixed values with no AI-written content (FR-037; WVR-002 does not cover F-008). Name screening (decision 5) runs over them and has nothing to flag. Counts follow SIM 6.2 for the personas this feature uses: UST support administrator 2, approver 2, compliance reviewer 1, hub administrator 1, plus 2 engagers who act as event users. **Alternative:** wait for F-048 (local pack at full size) — rejected, F-008's tests need them now.

## R-14 Content and size of the audit and labels seed (FR-033, FR-036)

- **Source:** content type 25 "matches the events played"; §9.6 access plants 20 and fault fixtures 2 per mock; §8.4 CON-12 row "content type 25; the sensitivity of each document". The baseline gives no audit-event volume (Synthetic Data Specification open item D12).
- **Decision (Proposal P-F008-05, owner data designer, by G3):** for each of the 18 F-003 pack items the generator emits one read audit event, and further events by a fixed rule on the item number n, counted from 1: a change when n is divisible by 3 (6 items), an export when n is divisible by 6 (3), a permission change when n is divisible by 9 (2), and an administrator action for items 1 and 10 (2). That gives 18 + 6 + 3 + 2 + 2 = **31 audit events**; plus one label record per pack item of kind `document` and per audit-plant document. Exactly **20** of the seed items are access plants. Each mock has exactly **2** fault fixtures (one duplicate, one malformed) listed in `data/synthetic/answer-key/faults.json` and left out of the counts. A test counts each of these in the produced files (author self-check, implement list).

## R-15 Settings the feature adds (P-08)

- **Decision (Proposal; values are placeholders, marked as such):** `maxElevationMinutes` 240 (PLACEHOLDER, A-02); `supportRoles` two placeholder roles; `approverGroupId` `placeholder-elevation-approvers`; `supportGroupId` `placeholder-ust-support`; `elevationRetentionYears` 7 (D-Q10); `exportAlertThresholdRows` 500 (NFR-SEC-D05); `sensitivityLabelMapping` general, sensitive, restricted to three placeholder label identifiers; `retentionLabels` two placeholders (A-03); `reconcileIntervalSeconds` 30; `securityMonitorAddress`, `privilegedAccessAddress`, `auditLabelsAddress`; per-connector `mode`. They are read from a JSON file named by `SRIH_SECURITY_SETTINGS` and validated at start. The simulation file is proposed under `infra/profiles/proposed/` for a person to place under `environments/` (human-owned). SIM 10.2 says "Nothing else differs", so CR-F008-01 asks for the seven new rows.

## R-17 How a forwarded audit event is labelled, and how long a replayed key is kept (PR feedback 1, items 2 and 8)

- **Decision (reviewer, PR feedback 1):** no forwarded audit event is labelled `hub`/`general` by default. The classifier reads the record's scope and sensitivity on the server through CON-08, by the Microsoft 365 item id (`driveItemId` on the `document` table). A record that cannot be read or found is labelled `restricted`, and the detail code (`action=restricted_record_not_found` or `action=restricted_record_unreadable`) says so. **Alternative rejected:** a `general` default with a later correction, because an event already sent cannot be taken back.
- **Why `action`:** the detail grammar of data-model.md section 3 has no key for this and a new key would be a grammar change; `action` already names what the hub did. **Proposal**, for the security lead to confirm.
- **ASSUMPTION (no approved source):** the BFF keeps a reply for a repeated Idempotency-Key for 24 hours (`idempotencyWindowSeconds`, default 86,400). The reviewer asked only for entries "older than their window"; the figure is mine.

## R-16 Connector limits for CON-13 and CON-14

- **Source:** the client has not named either product (SIM §16 Q6; NFR N5, N24). `validateTargetLimits` in `connectors/shared/types.ts` refuses a connector with no limits.
- **Decision (Proposal, owner security lead, replaced when the products are named):** simulation values: time-out 5 000 ms per call, retry limit 3 inside one call, back-off base 500 ms with jitter, circuit breaker open 30 000 ms, rate limit 10 requests per second, processing location recorded per environment. CON-12 uses the same time-out and back-off and honours Graph `Retry-After`. The 10-second slow mode is longer than the 5-second time-out, so a slow call is reported as `timeout` and retried later with no loss.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/spec.md` | Draft for G3 re-approval (G2 approved `729baa642f0b`) | `a94371522242` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `dced54234737` |
| `specs/002-connector-framework-and-mock/plan.md` | F-002 plan | `03b84aa6cf4f` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 plan | `6b43422e2c4f` |
| `package.json` | repository pins | not hashed; versions quoted in R-01 |

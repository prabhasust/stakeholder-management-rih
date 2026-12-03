# Research — F-006 Access model (Phase 0)

**Ready for review (G3).** Each item: the question, the **Decision** of this plan (a **Proposal** until G3 approves it, unless a person has already decided it), the rationale and the alternatives. **Observed** marks a fact checked in this checkout on 2026-12-03. Every open choice carries a `DEC-F006-nn` id, owner and gate (plan.md, "Decisions and waivers").

No `NEEDS CLARIFICATION` is left in the Technical Context: each was resolved below.

## R-01 Where the access decision runs, and how it relates to the store's own enforcement

**Question.** FR-003 and FR-011 ask for one access decision used by every surface. F-005 already makes the record store (and its mock) enforce scope, clearance and column security as the signed-in user (F-005 ADR-001). Where does F-006's decision live?

**Decision (Proposal, DEC-F006-03).** One pure, network-free module, **`packages/access-model/`** (new shared module), holds the whole rule: role rights per action and record-kind class (FR-004 to FR-006), visibility by scope and clearance (FR-008, FR-009), hidden fields (FR-010), the link-scope rule (FR-014), the scope-change rule (FR-013), the self-grant rule (FR-031), the impact preview (G2 note 3) and the receipt (FR-038). The BFF (`services/bff/src/access/`) and the background service both call it; nothing else decides access in the hub.

Two layers, both required, never one in place of the other:

1. **The hub decides first** (BE-09, FR-003): role and action are judged in the BFF before any call to CON-08; a request with no role or a refused action never reaches the store.
2. **The store still enforces** scope, clearance and column security as the signed-in user (F-005 ADR-001, NFR-SEC-A11). The BFF also applies `packages/access-model` to every row the store returns (visibility and hidden fields), as a second check, and uses the same facts to decide what to log (FR-016) and to build receipts. A row the store returned but the hub rule refuses is dropped and counted as a defect (`access.mismatch` diagnostic, payload-free); it is never shown.

**Rationale.** BE-09 needs the role and action check in the service; P20 and NFR-SEC-A11 keep reading as the user; FR-016 and FR-038 need the hub to know why a row is restricted or refused. A pure module meets BE-22 (domain rules tested with no network) and RD rules (one place to read).

**Alternatives.** (a) Rely on the store only: cannot refuse an action the store permits for the platform role (FS §2.2 nuances such as "own" and "cannot approve own draft"), cannot log or give receipts. (b) Decide in the BFF only and read as a service identity: forbidden (P6, NFR-SEC-A11). (c) Put the rule inside `services/bff`: the background service would need its own copy (breaks FR-011, Story 6 scenario 1).

## R-02 Where the ring-fencing settings and group mappings live

**Question.** FR-012 needs settings the hub administrator changes with no code release, logged with old and new value; D2 says they hold only group mappings and ring-fencing rules; G2 note 2 asks that F-006 extend F-010's names `identity.hubGroupRoles` and `services/bff/src/auth/hub-roles.ts` (`rolesHeldBy`) and not create a second mapping.

**Observed.** F-010 is not on this branch: there is no `hub-roles.ts`, `rolesHeldBy` or `identity.hubGroupRoles` anywhere outside `G2.yaml`. F-004's environment profile holds `identity.hubGroupIds` and its schema (`specs/004-sign-in-with-entra/contracts/environment-profile.schema.json`) refuses any extra property. F-005's canonical model has a `Setting` table (`srih_setting`, `key` matching `^[a-z][a-zA-Z0-9.]*$`, `value` up to 4,000 characters, scope `hub-wide`, written only by an administrator, DEC-F005-01).

**Decision (Proposal, DEC-F006-01).** The settings are **rows of the existing `srih_setting` table** in the record store, one row per key, `value` a JSON document validated by `contracts/access-settings.schema.json`:

| Key | Holds | FR |
|---|---|---|
| `identity.hubGroupRoles` | group id → role identifiers (FR-033) | FR-001, FR-012 |
| `identity.hubGroupScopes` | group id → scope (`network`, `retail-facing`) | FR-012 |
| `identity.hubGroupClearances` | group id → (scope, sensitivity level): the owning team for that scope and level | FR-009, FR-012 |
| `access.ringFencedScopes` | scopes that count as ring-fenced for logging | FR-016 (Q1) |
| `access.hiddenFields` | `table.field` names masked without the column profile | FR-010 |
| `access.columnProfileRoles` | role identifiers that hold the column profile | FR-010 (Q3) |
| `access.sensitivityLevels` | ordered level keys (default `general`, `sensitive`, `restricted`) | FR-009 (FS-ACC-04 "Setting") |

The names are F-010's (`identity.hubGroupRoles`) extended with the two siblings G2 note 2 asks for. F-006 creates `services/bff/src/auth/hub-roles.ts` with `rolesHeldBy(tokenGroups, settings)`; F-010 uses it and creates no second one. F-004's `identity.hubGroupIds` stays in the environment profile, unchanged, as the "is this a hub group" gate that runs first (F-004 FR-034).

**Why a store row and not the environment profile.** FR-012 asks that the **hub administrator** change the rules through the hub, without a release, with a log entry naming old and new value; a profile is deployed with the service and the hub cannot log who changed it. A `srih_setting` row keeps the system of record in Dataverse (P20), already has change history (F-005 FR-028) and is already "written only by an administrator" (DEC-F005-01).

**Read per request, no cache** (IA-12): FR-012 says a change takes effect on the next request; the BFF reads the seven rows once per request (one list call, filtered by key) as the signed-in user. A read that fails, or a row that is missing or does not validate, is **fail closed** (FR-028, R-09).

**Merge order with F-010 (decided in plan feedback 1, item 12).** F-010 is ahead of F-006 and creates `identity.hubGroupRoles` and `hub-roles.ts`, keyed by the F-006 role identifiers with the shape `[{ groupId, roles }]`. If F-006 builds first, it creates exactly that shape and file name, so the merge has nothing to reconcile. Any difference in a merged F-010 file is a stop for the tech lead. Owner: tech lead; gate: before G5.

**Alternatives.** Environment profile (cannot be changed or logged by the administrator); a new settings table (P3: `srih_setting` already exists for this purpose); Entra ID group attributes (hub settings would live outside the hub's store and need Graph write permission).

## R-03 Where the access log is kept

**Question.** FR-015 to FR-017: an append-only log of class `security`, written with a trusted time, changed by no hub role, read only by the compliance reviewer, kept at least seven years (A-07).

**Decision (Proposal, DEC-F006-02, ADR-002).** A **new Dataverse table `srih_accesslogentry`** in the canonical model (table 26), reached through CON-08 like every other table. Its security, which the real Dataverse solution sets (F-005 DEC-F005-02 feature) and the records mock copies (new rule RS-15):

- **only the BFF's backend service identity may create** an entry (**Decision**, plan feedback 1, item 2: logging never depends on the caller's rights, so a user with no role, or no hub group, is logged too; DEC-F006-20, ADR-002 option D, now chosen and narrowed to create-only); no role, the service identity included, may **update** or **delete** one (NFR-DAT-02, SC-28); only the compliance reviewer may **read** (FR-017). The acting user is the separate column `srih_actinguser`, set by the BFF from the verified token only. This is the one place the BFF does not act as the signed-in user for a write (the other is the count-only impact query, R-12);
- `createdon` (time) and `createdby` (the writer, the service identity) are **set by the store**, never by the caller (NFR-SEC-L04); a field sent for either is refused (RS-08);
- the entry is `hub-wide`, `general` for scope purposes so the reviewer can read entries about every scope; its **data class** is `security` (class is per field, F-005 CHK003).

**Rationale.** Same store, region and security model as the records (P9, P20); store-set time and author; no new service (P3, cost-model §3).

**Alternatives.** Dataverse audit (cannot hold the receipt, count, `adminRole=` or log-read entries; FS O14 unconfirmed); Azure Log Analytics (new service, new permission model, new residency entry); a file or in-memory log (not durable, not seven years).

## R-04 Which reads are logged, and the unit of an entry

**Decision (from the spec, Q1 option B and D5).** The BFF logs one entry per request when the reply returns at least one record that is `restricted`, or in a scope listed in `access.ringFencedScopes`, or at least one opinion field. It decides this from the rows the store returned and the settings, with `packages/access-model` (`loggedReadOf(rows, user, settings)`), and writes one entry carrying the identifiers of those records (capped, R-05), their count, the opinion field names, and `adminRole=<id>` when the user holds `hub_administrator` or `support_admin` (FR-035).

**Write before reply.** The entry is written **before** the reply is sent; if the write fails, the reply is not sent and the caller receives `503 log_unavailable` (FR-017). Nothing of the record leaves the BFF.

**Identifiers per entry (DEC-F006-07, changed by plan feedback 1, item 4, CHK002 option B).** `recordIds` holds at most 100 identifiers (the store's page cap for search, F-005). A reply with more than 100 logged records is written as **linked entries**: `partCount` entries, each with at most 100 identifiers, all sharing the request id, action, outcome, receipt and acting user, each carrying the request's total `recordCount`. So every id is held and "who saw what" finds a record that was the 101st id of a request. There is no `truncated` flag. The parts are written in order before the reply; if one fails the reply is `503 log_unavailable`, nothing is returned, and the parts already written stay (the log is append-only), recognisable by a `partCount` larger than the parts present, so the log over-reports and never under-reports. The log table's `recordIds` is a multi-line text column of up to 100 × 40 characters.

**Recorded values are checked first (plan feedback 1, item 10; AM-15).** `recordTable` and `recordIds` come from the caller on a refused read. Each is tested against the table-name pattern `^[a-z][a-z0-9_]{0,63}$` and the uuid pattern before it is written; a value that does not match is written as the fixed token `invalid:<length>` (the number of characters sent). This stops a caller putting text, a field value or an injected key into the log through a refused read. The receipt is `scope` in every case.

## R-05 When the log cannot be written, and the repair gap

**Decision (spec FR-017, D5; how the gap is held is this plan's Proposal, DEC-F006-08).**

- Normal running: the action that needs the entry does not complete; the caller is told (`503 log_unavailable`, problem `log_unavailable`).
- The hub administrator's repair of unreadable or incomplete settings (FR-028): the setting row is saved; the BFF keeps the unwritten entry in an in-process **pending list** (at most 50 entries, metadata only) and writes it on the next successful log write, with `detail` `lateWrite=true`. The durable backstop, which survives a restart: when the compliance reviewer asks for "who saw what" over a period, the BFF also reads the change history of the `srih_setting` rows for that period (F-005 `readChangeHistory`, metadata only) and lists every settings change with no matching log entry as an entry with `outcome` `gap`. So a missing entry is always flagged, even if the process restarted before the late write.
- Review worth-fixing item 1 (G2 note 1), narrowed by plan feedback 1, item 3 (AM-16): **during a repair, FR-012's owning-team check and the administrator-mapping check still apply, and FR-031 (no self-grant) still applies except for one narrow exception.** The repair may only (1) restore the last saved valid version of the settings (from the `srih_setting` change history, F-005 FR-028), or (2) map the repair administrator group to `hub_administrator`. Nothing else is accepted in repair mode. Every repair writes an `access.repair` log entry and sends the SIM 5.2 security event `admin.action` with `repair=restore` or `repair=map-repair-group` in `detail` (tasks feedback 1 item 2: no new event type), so a repair is never silent. The SYS-011 mock raises the single-event alert `access_repair` on it; this feature adds the rule to F-008's mock (tasks feedback 2 item 5; T115, T116).
- **Queue (plan feedback 1, item 11; AM-14).** The same in-process queue (at most 50 metadata-only entries) holds the entry of a **general read** (logged only because of a ring-fenced scope or an opinion field, no `sensitive` or `restricted` record in the reply) when its write fails, and the entry is retried; a full queue fails closed (503). A sensitive or restricted read, an export, a change and a scope change never use the queue: they fail closed at once. **Residual (named in threat-model §5, owner security lead):** queued entries are lost if the process restarts before they are written. The reply has already gone, so this is the one case where a read can complete with no durable entry; it is limited to general reads and to at most 50 entries, and the platform's own audit (F-008, CON-12) is the second record.

**Alternatives.** Queue entries durably in the BFF (a second store, against P20 and P3); block the repair (contradicts D5).

## R-06 Security events through the `SecurityEventSender` port

**Observed.** There is no `SecurityEventSender` type on this branch; `packages/security-domain/` (F-008's) does not exist, though `.dependency-cruiser.cjs:28` already has its rule. F-043's `mocks/ring-fence-probe/test-only-siem.ts` matches `access.denied` on structured fields (`identityId`, `door`, `requestIdentifier`); its comments say F-008 adds door and request id to the event format.

**Decision (Proposal, DEC-F006-06).** F-006 depends on the port; it does not build the sender. It names the port it calls in its own contract (`contracts/access-model-port.md` §5): `SecurityEventSender.send(event): Promise<void>`, where `event` has exactly the SIM 5.2 fields (`time`, `source`, `type`, `user`, `scope`, `sensitivity`, `record`, `result`, `detail`) and nothing else. Until F-008 merges, the BFF is given a **test-only in-memory sender** (`tests/stand-ins/test-security-event-sender.ts`), never a product default. When F-008 merges, its port replaces this declaration: whichever lands second imports the other's type, and the tech lead sequences it. The port is called **after** the log entry is written; a failed `send` is a payload-free diagnostic and never undoes or blocks the entry (FR-034).

**Door identifiers (FR-035).** Every `access.denied` detail is `door=<DoorId>;requestId=<request id>` using F-043's `DoorId` (**Observed**, `data/synthetic/simulation-cast.ts:13-15`: `records-interface`, `document-links`, `reports`, `assistant`, `backend-for-frontend`, `connector-endpoints`, `webhook-entry-point`). BFF refusals use `backend-for-frontend`. The background service's refusals have no matching `DoorId`; **Proposal (DEC-F006-09)**: add `background-service` to `DoorId` (additive; F-043's door registry and probe report keep working, tested). Owner tech lead, G3.

## R-07 Changing a record's scope or sensitivity, in one step

**Question.** FR-013, FR-014: only an S&E lead, in one step, cascading to children and links, nothing half-changed. F-005's RS-13 refuses every such change from any writer.

**Decision (Proposal, DEC-F006-04, ADR-003).** A **bound action** on the store, `srih_ChangeScopeAndSensitivity` (Dataverse custom action pattern; the mock copies it as `POST /{set}({id})/Microsoft.Dynamics.CRM.srih_ChangeScopeAndSensitivity`), is the **only** way to change scope or sensitivity. It takes the record version (`If-Match`), the new scope and level, and applies to the record, every child (rule `child-of`) and every link (rule `link-stricter`) in **one transaction**, re-setting each link by the F-005 link rule, and returns the counts of children and links re-set. **The action also writes the `scope-change` access log entry inside the same transaction** (the BFF passes the request id and detail): if the entry cannot be written, the whole change rolls back, so FR-017's "no entry, no action" holds with no compensating call. RS-13 stays for every other write (a plain `PATCH` of scope or sensitivity is still refused). The new mock rule is **RS-14**.

**Documents of a moved record (plan feedback 1, items 8 and 13).** F-005 gives Document `no-parent`, so the action does not move a Document; moving the file is F-007. In the same transaction the action creates one held `IncompleteMove` row for every Document the record links to (table `srih_incompletemove`, data-model §13, ADR-006, DEC-F006-21). A Document reply carries `moveStatus: moving` while a held row exists, and is visible only to users who can see both the old and the new scope, so a move never widens visibility. F-007 completes the row. **Residual (threat-model §5, owner F-007, carried to the next replanning):** until F-007 moves the file itself, the file in SharePoint still sits where it was; the hub metadata row is protected, the file is F-007's.

The BFF checks the S&E-lead rule first (FR-013: role `se_lead`; holds the record's current scope and the target scope; cleared to both the old and new level in those scopes; the record has no parent and is not a link). The store's action is restricted to the S&E lead's platform role (sandbox check FR-037). CON-08 gains one port operation `changeScopeAndSensitivity`.

**Rationale.** "Nothing left half-changed" needs a transaction; the connector has only single-record calls (F-005 CHK042), so a BFF-orchestrated cascade could stop half way. A custom action is the platform's transactional unit (MS guardrails); placing it is the Dataverse solution feature's work (DEC-F005-02), as for the other rules. **[Confirm]** the custom-action shape against the vendor documentation before the first sandbox run, like F-005 DEC-F005-15.

**Alternatives.** BFF loops over children and links (not atomic); lift RS-13 for `PATCH` (no cascade, a child could end more visible than its parent).

## R-08 One user set, derived from the identity seed (D4)

**Observed.** `sys-001.json` holds 43 `hub_user_active` accounts, 12 groups (ten role groups, the probe group, "SIM Others") and 97 memberships, but no scope or clearance group. `seeded-users.ts` is hand-written (6 users, single clearance, no roles). `simulation-cast.ts` (F-043, on this branch) is script-built with its own roles and scope strings (`stakeholder:engagement` and others). `staff-accounts.ts` (F-008) is not on this branch.

**Decision (Proposal, DEC-F006-05, ADR-004).** The generator (`data/synthetic/directory/generate-directory.ts` and `config/directory.json`) gains **eight groups**: two scope teams (`SIM Network team`, `SIM Retail-facing team`) and six owning teams (one per scope and level). It places each account in them so that every case of FR-020 exists (A-04). A new generator step `derive-seeded-hub-users.ts` derives `data/synthetic/generated/seeded-hub-users.json` from `sys-001` plus the settings, and **`seeded-users.ts` becomes a loader of that file** (no hand-written user). `simulation-cast.ts`'s people are matched to seeded hub users (`personaId` → `hubUserId`) and its `scope` values are mapped to the four-value vocabulary by the reconcile step; a test fails if any of the three sets holds a user or scope the identity seed does not (FR-019). F-008's `staff-accounts.ts` (now merged) is reconciled to the identity seed by the generator: each staff account takes its directory account and its scope from a seeded hub user holding its role (**Decision**, tasks feedback 2 item 3; data-model §11; T026, T034).

**Counts (D4).** The pack records `simAccountCount: 39` (SIM §6.2), `synAccountCount: 45` (SYN §5.3), `seededHubAccountCount: 43` (**Observed**) and marks each account beyond the SIM §6.2 numbers with `outsideSim62: true`. None is dropped.

**Pack version.** 2.3.0 (set by F-008, merged on this branch) → **2.4.0** (new item kinds and answer-key sections; F-005 ADR-004's rule). All 24 seeds are re-derived in the same `npm run generate` (FR-023).

## R-09 Fail closed when the settings are unreadable or incomplete (Q6)

**Decision (from the spec; mechanism is this plan's).** `readAccessSettings()` returns either `{ kind: "complete", settings }` or `{ kind: "unusable", reason }`. "Complete" means all seven rows exist, each validates against `access-settings.schema.json`, every `opinion` field of the canonical model is in `access.hiddenFields`, every `(scope, level)` pair has exactly one owning-team group (FR-009), and at least one group is mapped to `hub_administrator` (AM-08, CHK025). On `unusable`: every business request is refused `403 not_allowed` with receipt `role` (no role can be worked out); the hidden-field set is every `opinion` field; no role holds the column profile; only `GET/PUT /api/access/settings` stays open, and only to a user whose token carries the **repair administrator group**. When `identity.hubGroupRoles` itself cannot be read, the hub cannot tell who the administrator is from the settings, so **Proposal (DEC-F006-10)**: one environment-profile value, `identity.repairAdministratorGroupId`, names the directory group allowed to repair; it is used only while the settings are unusable, and it must also be one of `identity.hubGroupIds`. This is an additive change to F-004's environment-profile schema (ADR-001 records it). Owner security lead; G3.

**What repair may do (plan feedback 1, item 3; AM-16).** Repair mode is the one place the no-self-grant rule has an exception, and the exception is two operations only: restore the last saved valid version of the settings, or map the repair administrator group to `hub_administrator`. Any other change in repair mode is refused, including a change that is otherwise harmless. The first operation cannot grant anything the last valid settings did not already grant; the second grants the repair group exactly the one role the repair needs and is also what makes AM-08's "at least one administrator group" true again. Every repair writes `access.repair` and raises a security event that F-008's single-event rule alerts on.

## R-10 Counts, facets and cursors (Q7)

**Decision.** The store computes totals, `Count`, paging and the change-feed cursor over visible rows only (F-005 RS-09, **Observed** in `mocks/record-store/search.ts`). The BFF never adds a count of its own over unfiltered data. A filter or sort that names a field in the user's hidden-field set is refused `400 bad_request` naming the parameter (not the value), before any call (FR-029). Export counts are the number of rows after visibility and masking.

## R-11 Areas for the allowed-areas answer (FR-007)

**Decision (Proposal, DEC-F006-11).** No source lists which screens each role sees. An **area** is shown when the user's roles grant `view` on the area's record-kind class (data-model §3). The areas are the FS §9.4 screens S1 to S21 plus `access-log` (the compliance reviewer's log and "who saw what"; F-008 adds the access report). The answer is derived from the role rights, never stored, so it cannot drift from FR-004. Owner product owner; G3.

## R-12 Impact preview (G2 note 3, accepted into scope)

**Decision (DEC-F006-12, as changed by plan feedback 1, item 9).** A pure function `previewSettingsImpact(current, proposed, users, recordCounts)` in `packages/access-model` returns, for a proposed settings change, **totals only**: users who gain access, users who lose access, records that become visible to at least one more user, records that become hidden from at least one user. No breakdown by scope or level, no identifier, name or content. It is exposed as `POST /api/v1/access/settings/impact` to the hub administrator.

- **Record counts** come from **count-only queries** (`$count` per `(scope, sensitivity)`, rule RS-17) made by the backend service identity, because the administrator holds no business-record right and a count as that user would be over zero visible rows. No row, column or identifier is read. The BFF sums the cells to the two record totals before replying; the per-cell counts never leave the BFF.
- **User counts** come **only from the seeded hub users in simulated mode**. In production the user count is **not built yet** and `usersGainingAccess` and `usersLosingAccess` are `null` (contract and DEC-F006-12 say so). The preview **never calls the directory** (D2, FR-032).
- The route never returns a record or a user.

## R-13 Receipts (FR-038) and the record field of a refused read (review item 6)

**Decision.** A receipt is one of `role`, `action`, `scope`, `sensitivity`, `field`. A refused read of a record the user may not see, **whether out of scope, above clearance or nonexistent, has receipt `scope`**: FS §2.2 defines "Scope" as "the user's ring-fence scope and sensitivity clearance", so one dimension names both and none distinguishes them. The entry's `record` field holds **the table and identifier as the caller sent them**, for all three cases alike, so the entry is identical in kind and value (G2 note 1, review item 6). A value that does not match the table-name or uuid pattern is written as `invalid:<length>` (AM-15, item 10) and the receipt is still `scope`, so a malformed request cannot be told from the other three by its receipt. The internal refusal reason (`out_of_scope`, `below_clearance`, `not_found`) exists only inside `packages/access-model` for tests (NFR-002) and is never written or returned.

## R-14 The platform match check (FR-037)

**Decision.** A script `scripts/access/check-platform-match.ts` reads the hub's settings and compares them with (a) in simulated mode, the records mock's description of its owning teams and secured columns (labelled early warning), and (b) in sandbox mode, run by a person, the Dataverse business units, teams, column security profiles and the Conditional Access policy the hub assumes, through the sandbox suite's own read-only access. Each difference is reported by name; "not run" is never shown as a pass (SC-019). The sandbox part needs no new Graph scope: it is run by a person with their own administrative tools, not by the hub (**Proposal**, owner security lead, before the first sandbox run).

## R-15 F-012's administrator checks (FR-025)

**Observed.** F-012's background service decides by `callerKind` from the verified token (`services/background/src/domain/job.ts:15`, `trigger-policy.ts:9-14`, `held-aside.ts:162-167`); the test role check (`tests/stand-ins/test-role-check.ts`) is used only in `tests/unit/stand-ins.test.ts:37`.

**Decision.** The background service gets a port `AccessDecisionSource` (in its `domain/ports/`), implemented with `packages/access-model` and the same settings read (R-02). Manual trigger, send-back and discard are `edit` on the `configuration` class (A-09) and are allowed only to `hub_administrator`. F-012's US1 scenario 3, US2 scenario 8 and SC-008 role parts are re-run against it; the test role check is removed from them. The audit-log and elevation stand-ins stay until F-008.

## R-16 The records mock's copy of the rules

**Decision (Proposal, DEC-F006-13).** The records mock keeps its **own** copy of the rules (SIM-MCK-16: "a working copy of the rules"), extended: personas carry groups; the mock reads the same settings rows from its seed (`sys-006` gains the seven `srih_setting` rows) and works out roles, scopes and per-scope clearance with its own code in `mocks/record-store/access-rules.ts`; it adds RS-14 (scope change action) and RS-15 (access log table rights). It does not import `packages/access-model`. **Why two copies**: the mock stands in for the real store, which enforces with its own security model; a shared module would make a bug in the hub rule invisible in the mock. The answer key is the single oracle both must match (parity test T-PAR-01).

## R-17 Technology

No new dependency, service or product. TypeScript 5.9.3 on Node.js 24.18.0, Vitest 4.0.15, `ajv` 8.17.1 and `yaml` 2.8.0 (already approved, F-005 ADR-003). Nothing outside the technology radar.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `specs/006-access-model/review/plan-feedback-1.md` | 2026-12-03 | `54e980eac309` |
| `governance/approvals/006-access-model/G2.yaml` | 2026-12-03 | `292454e2105e` |
| `specs/006-access-model/reviews/spec-review.md` | Pass 2 | `1458ef32dc71` |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `specs/005-record-store-connector-and/plan.md` | F-005 | `412609e38497` |
| `specs/005-record-store-connector-and/data-model.md` | F-005 | `867e12f0f8bb` |
| `specs/004-sign-in-with-entra/plan.md` | F-004 | `bf37ec6834ed` |
| `specs/043-scenario-engine-and-simulation/data-model.md` | F-043 | `94997d5bb2bd` |
| Code observed (not hashed): `services/bff/src/auth/*`, `mocks/record-store/*`, `mocks/shared/persona.ts`, `data/synthetic/*`, `services/background/src/*`, `mocks/ring-fence-probe/*`, `.dependency-cruiser.cjs` | HEAD `c90b7c2` | — |

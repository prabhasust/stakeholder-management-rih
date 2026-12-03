# Specification Analysis Report — 006-access-model

**Ready for review.** Re-run on 2026-12-03 after tasks feedback 6. The critical count is under "Metrics". Feedback 6 fixes each of the six alias profiles to one role and moves `sys-001`'s eight team groups into T031's commit. Its four items are applied exactly as decided (see "Findings of tasks feedback 6"). Feedback 5 changes the design for the `SEED-USER-00n` callers: the ids stay as aliases instead of every reader being rewritten. Its four items are resolved as decided (see "Findings of tasks feedback 5"). The earlier rounds' resolutions still hold, except that B4's `seededPersona` lookup is replaced. No Proposal is left for the approver.

Stage: analyze (B07). Prepared by the agent for human review. This pass also applied the feedback, so `tasks.md` and the plan lines the feedback names were edited (see `review/impact.md`).

## Checks run (Observed, this session)

| Check | Result |
|---|---|
| `check_traceability.py --feature 006 --stage tasks` | TRACEABILITY PASSED: no requirement without a task, no task without a trace ID, no ID missing from the spec |
| `check_gate.py --baseline` | GATE CHECK PASSED |
| `check_gate.py --feature 006 --gate G3` | FAILED, **stale by design**: the seven plan documents changed by tasks feedback 1 and 2 (`plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `threat-model.md`, `contracts/access-bff.openapi.yaml`, `contracts/access-model-port.md`), re-approved at this gate as the feedback states, and an eighth, `contracts/record-store-access.openapi.yaml`, changed by tasks feedback 4 item 4. `test-strategy.md` and ADR-004 changed too, but are not in G3's hashed list |
| Importers of `data/synthetic/seeded-users.ts` (`grep -rl seeded-users`) | Eight files: `hub-records.ts`, `records-answer-key.ts`, `seed-access.ts`, `mocks/record-store/server.ts`, `mocks/shared/persona.ts`, `tests/support/records-fixtures.ts`, `tests/unit/records-answer-key.test.ts`, `tests/unit/records-seed-counts.test.ts`. All change in T031 |
| Test files naming a `SEED-USER-…` id (`grep -rl SEED-USER tests`; `grep -rl SEED-USER-00 tests`) | 38 and 37 files. The 38th, `records-seed.test.ts`, matches only by pattern (line 29). Outside `tests/`, `scripts/start-local.ts:119` calls `createRun("SEED-USER-004")`. With the alias table (feedback 5), 28 of the 37 and `start-local.ts` pass an alias through `createRun`, `as`, `call`, `issueCredential`, `run.tokens` or `changeUserAccess` and do not change. Six change one expression each (T031 (e)), two change in T031 (d), and one is rewritten by T027 |
| What the aliases do not cover (read in this session) | Two comparisons of an alias with a viewer list the loader now builds from `hubUserId`s (`record-store-identity.test.ts:34`, `records-mock-operations.test.ts:125`). Five literal hub user ids of old rows (`records-samples.ts:8`, `person-shape.test.ts:46`, `record-store-replies.test.ts:50`, `records-mock-operations.test.ts:20`, `record-model-behaviour.test.ts:90`); `sys-006.json` holds no `systemuserid` row, so the mock does not check these today. `mock-shared-extensions.test.ts` lines 14 to 25 (six users, one `clearance`). `records-seed.test.ts:29` (pattern) |
| `changeUserAccess` callers; `findSeededUser` callers; `hasOpinionColumnProfile` outside the generated pack | One caller, `record-store-identity.test.ts:68`, which passes one `clearance` level. `findSeededUser` is called from `persona.ts`, `run-manager.ts:116,172` and `server.ts:184`. `hasOpinionColumnProfile` appears in 7 files, all named in T031 (b) and (d) |
| Roles the F-005 tests need once T046 judges role rights (data-model §3) | `SEED-USER-004` creates, edits and archives; 001 creates and archives (`records-mock-operations.test.ts`); 002 edits another user's issue (`record-store-conflict.test.ts`). All three hold `se_lead` (tasks feedback 6 item 1; `data_steward` is no longer an option). 003 holds `engager`. 005 only reads and holds `executive`, a business-view role outside `access.columnProfileRoles`, so its column profile is false, as in its old row. 006 reads only configuration and sees no interaction, so it holds `support_admin`. Its column profile becomes false (it was true); only `mock-shared-extensions.test.ts:24` pins it, in the test T031 (d) rewrites. A user matches a profile when its role set includes the profile's role. The alias profiles in T031 (c) state these roles |
| `tsconfig.json` `include` and `package.json` scripts | `tests/**/*.ts` is type-checked, so the test files that read `personaId`, `clearance` or `hasOpinionColumnProfile` must change with the loader (T031). The script is `type-check`, not `typecheck` |
| `AccessLogEntryCreate` in `contracts/record-store-access.openapi.yaml` | Before this pass it had `additionalProperties: false` and no `srih_accesslogentryid`, so item 4's create would have been refused; the property is now declared and required |
| F-008 outbox keys (`grep enqueueSecurityEvent(`) | All server-side: `elevation:${stepId}`, `unmatched:${id}`, `approval-attempt:…`, `audit:${record.id}`, `bff-refusal:${newId()}` |
| Users of F-008's staff `directoryId` values `DIR-SIM-…` outside `staff-accounts.ts` | None (so reconciling them to `sys-001` ids changes no hard-coded test value) |
| Constitution on this branch | **1.2.0**, hash `37cd950b5362`, equal to `governance/approvals/project/G1.yaml` (approved 2026-12-03) |
| SHA-256 of every source in the `tasks.md` "Sources used" table | All match the current files |
| F-008 merged code read for the facts the tasks now rely on | `outbox.ts` (`enqueueSecurityEvent`), `security-event.ts` (builder accepts the ten SIM 5.2 types only), `end-early.ts` (requester only), `elevation-routes.ts` (role identifiers), `staff-accounts.ts` |
| `sys-001.json` counts | 43 `hub_user_active` (the 2 board report readers among them), 1 `no_hub_group`, 1 `disabled_leaver`, 25 `gov_sim_mailbox` |
| `grep -rl ust_support_admin` over code, data, mocks and tests | Nothing found |
| Business terms against `governance/harness/glossary.yaml` | Not possible: template entries only (L3) |
| Spectral lint of contracts | Not run (G3 decision 6) |

## Earlier findings and how each is resolved

| ID | Was | Resolution (decision) | Where |
|---|---|---|---|
| C1 | P6 under 1.1.1 did not allow the service identity | Constitution 1.2.0 in force (item 0). P6 row cites 1.2.0 and lists each use | `plan.md` P6 row; T002, T103 |
| H1 | `access.repair` not a SIM 5.2 type | `admin.action` with `repair=restore` or `repair=map-repair-group`; log entry stays `access.repair` (item 2). SC-016 still counts four types (T085 asserts it) | data-model §1, AM-16, §9; port §5; BFF contract; T013, T066, T076, T085 |
| H2 | FR-009 record owner uncovered | Records mock owner = owning team; T055 grant and refusal; T078 `findOwnerMismatches`; T107 hand-off (item 3) | data-model §10; T055, T058, T078, T107 |
| H3 | F-004 contract change unrecorded | DEC-F006-10 approved, schema 1.2.0 (item 4) | `plan.md` F-004 paragraph, DEC-F006-10; T073; G4 pack |
| M1 | End-early roles undefined | F-008's merged rule: requester only, all others refused (item 7) | T092, T097 |
| M2 | Seeded-user count | 44 entries; the 2 board report readers are inside the 43 (item 5) | data-model §11; `plan.md` Scale; T024 |
| M3 | T100 never seen to fail | Fails first with an outbound-call fixture (item 6) | T100 |
| M4 | SC-016 F-008 clause | Evidence from F-008's merged code, cited in T111 (item 9) | T111 |
| L1 | 10 vs 11 refusal reasons | T099 names `not_found` (R-13) as the 11th (item 10). The spec line is unchanged | T099 |
| L4 | T069 plants one difference | Also a column-profile difference (item 10) | T069 |
| — | Fault modes (item 8) | `countRecords` timeout and throttled (T010, T067); `changeScopeAndSensitivity` timeout and throttled, not retried, outcome unknown (T010, T068, T075, T077) | |
| — | Layering (item 10) | T004 also refuses `node:tls`, `undici` and global `fetch` | T004 |
| — | F-005 tests (item 1) | T027 rewrites `access-plants.test.ts` and `records-mock-access-decision.test.ts` with a grant and a refusal per assertion; T002 records the planned change; T035 no longer claims they are unchanged | T002, T027, T035, T046 |

## Findings of tasks feedback 2 and how each is resolved

| ID | Was | Resolution (decision) | Where |
|---|---|---|---|
| B1 | Outbox key `access:<requestId>:<partNumber>` took the caller's `x-request-id`, so a repeated id could make F-008's outbox drop a new event as a duplicate | Key `access:<logEntryId>:<partNumber>` from a server-generated id per entry; `requestId` in `detail` only; failing test: two refused reads with the same `x-request-id` give two outbox entries (item 1) | data-model §9; threat S-36; plan threat summary and DEC-F006-06; test-strategy T-EVT-02; T012, T013, T021, T022 |
| B2 | Files that import `seeded-users.ts` not named | All eight named with what changes, now all in T031 (feedback 3 and 4 item 1, below); the test rewrites are a planned change (T002), each assertion keeps its grant and refusal, and the Q8 composite-link assertion is re-pointed to the both-scope seeded user (item 2) | T002, T031, T035, T046 |
| B3 (was P-C) | F-008's staff accounts only reported, not reconciled | FR-019 MUST applied: `createStaffAccounts(seededHubUsers)` takes each `directoryId` and `scope` from a seeded hub user holding the role; the reconcile step fails on any user or scope the seed does not hold; `f008-pack.test.ts` updated on purpose; F-008's alert-rule tests keep passing (item 3). *Reviewer note in T034 on keeping `none` for "no team scope"* | data-model §11; research R-08; ADR-004; plan DEC-F006-05; T002, T026, T034 |
| — | `accountCounts.seeded` | Counts the 43 `hub_user_active` only; the `no_hub_group` account is the 44th entry and not in it (item 4) | data-model §11; T024 |
| N2 | No alert on a repair | Single-event rule `access_repair` added to F-008's SYS-011 mock and to F-008's contract enums, with a test (item 5) | threat S-32; research; architecture repair sequence; test-strategy T-ALR-01; T115, T116 |
| N1 | No owner rule for `hub-wide` and `network-and-retail-facing` records | Open item for the next replanning (item 6) | data-model §10; T055, T111; `review/impact.md` |
| — | T085's type set | Scripted events hold no repair, so the set is exactly the four of SC-016; a separate case sends one repair and expects `admin.action` (item 7) | T085 |
| P-A, P-B | Proposals | P-A accepted (adapter over `enqueueSecurityEvent`); P-B accepted, 2.4.0, and the second of F-006 and F-007 to merge takes 2.5.0, reconciled by the coordinator (item 8) | plan DEC-F006-05, -06; data-model §11; ADR-004; T022, T035 |

## Findings of tasks feedback 3 and 4 and how each is resolved

| ID | Was | Resolution (decision) | Where |
|---|---|---|---|
| B4 | T031 changed the loader, while the mock readers, the tests that pin the loader's fields, and 34 tests naming `SEED-USER-00n` changed later or not at all, so type-check and tests failed between T031 and T046 | Everything that reads the loader changes in T031. *Superseded by feedback 5:* the `seededPersona(profile)` lookup is replaced by the alias table, and only the callers the aliases do not cover change. T031 regenerates the pack at 2.3.0, so type-check, generate and every F-005 and F-008 test pass at the end of T031; T035 sets 2.4.0 only; T046 keeps the groups and roles that need T035 (item 1) | T002, T026, T031, T035, T046 |
| — | Scope-change event key | `access:<LogEntryId>:1` from the bound action's reply; failing test: two scope changes with the same `x-request-id` give two events (item 2) | data-model §9; test-strategy T-EVT-02; T068, T077 |
| — | F-008 contracts | `pack-additions.schema.json` and `security-monitoring-mock.openapi.yaml` named as a planned change; F-008's G3 for them re-approved at F-006's code gate (item 3) | T002, T116; G4 pack |
| — | Entry id | The connector writes the BFF's `logEntryId` as `srih_accesslogentryid`; the overlay contract declares it on create (item 4) | data-model §8; `record-store-access.openapi.yaml`; port §4; T010, T011, T012, T019, T021 |
| — | Staff scope `none` | Confirmed as the absence of a scope; T034's reviewer note replaced by the decision; N1 to replanning (item 5) | T034 |

## Findings of tasks feedback 5 and how each is resolved

| ID | Was | Resolution (decision) | Where |
|---|---|---|---|
| B5 | T031 removed the six `SEED-USER-00n` ids, so 42 files had to change, and `scripts/start-local.ts` was not named | The six ids stay as stable alias ids. Each one resolves, through a generator-built table, to one seeded hub user whose role, scopes, clearance and column profile match the old row. `findSeededUser` looks up a `hubUserId` or an alias. Tests check that every alias resolves to exactly one user with the expected access, and that `SEED-USER-999` is still refused with "Unknown synthetic persona" (item 1) | data-model §11; T002, T026, T031 (b), (c); T035 |
| — | `UserAccessChanges.clearance` | Accepts one level, applied to every scope held and to `hubWideClearance`, or the per-scope form. `record-store-identity.test.ts:68` is unchanged. Both forms are tested, each with a grant and a refusal (item 2) | T026, T031 (b) |
| — | T031 (e) and T046 too wide | T031 (e) now covers six files, one expression each. T046 changes no test that names an alias. Each file is named (item 3) | T031 (d), (e); T046 |
| — | Search before ticking | `SEED-USER-00`, mock `personaId` lookups and `hasOpinionColumnProfile` are searched, and the results recorded in `implementation-notes.md` under "T031 search" (item 4) | T031 (g) |
| B6 (self-check) | From T046 the mock refuses business records to users with no business `view` role. F-005's two independent visibility rules still judged by scope and clearance only, so `records-canary.test.ts` and `record-store-access.test.ts`, which iterate every seeded user, would fail (**Inferred**) | T046 applies the same business-view rule in `tests/support/records-fixtures.ts` and `data/synthetic/seed-access.ts`, each with its own code, and re-derives the answer key. No seed changes | T046; same-file order |

## Findings of tasks feedback 6 and how each is resolved

| ID | Was | Resolution (decision) | Where |
|---|---|---|---|
| B7 | Profiles 001, 002 and 004 allowed `se_lead` or `data_steward`. 005 held `engager`, which is in `access.columnProfileRoles`, so no seeded user could match its column profile false. 006's column profile true cannot be held by a `support_admin`. "Matches" was not defined | 001, 002 and 004 hold `se_lead`. 005 holds `executive`, with `network`, `sensitive` and column profile false. 006 holds `support_admin`, with no scope, `hubWideClearance` `general` and column profile false. The change from true is harmless: only `mock-shared-extensions.test.ts:24` pins it, and T031 (d) rewrites that test. A user matches when its role set includes the profile's role and the other values are equal (item 1) | T031 (c); data-model §11 |
| — | No account was placed for an alias profile | The directory generator places at least one account per alias profile, as test configuration (A-04) (item 2) | T029 |
| — | A missing profile showed only as the generator's stop at T031 | A failing test in T024 checks that each alias profile has a matching seeded user. A fixture directory missing the 005 account fails, naming `SEED-USER-005` (item 3) | T024, T031 |
| — | `sys-001`'s eight team groups were committed only at T035 | `sys-001` is regenerated with the eight team groups in T031's commit at 2.3.0. T035 raises the version to 2.4.0 without changing membership (item 4) | T031 (f), T035, T046; data-model §11 |

## Findings in this pass

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| N3 | Cross-feature change | LOW | T034, T116 | F-006 now changes three files of merged F-008 on purpose (`staff-accounts.ts` and its test, the SYS-011 rule list, F-008's two contract enums) | Recorded by T002 as planned changes; T034 and T116 require F-008's tests to pass. No decision needed |
| L3 | Register | LOW | `governance/harness/glossary.yaml` | Template entries only | Glossary owner; not blocking |
| L5 | Sources | LOW | `spec.md` "Sources used" | `review/spec-feedback-2.md` not listed (G2 carry-in 1e) | Next spec change |

## Coverage summary

All 40 requirements (FR-001 to FR-038, NFR-001, NFR-002) have at least one task, and each has a test task numbered lower than its build task. FR-009 is now fully covered (T055, T058, T078, T107). SC-001 to SC-019 each map to a test task; SC-019 stays "not run" until a person runs sandbox mode (T107).

**Requirements without tasks**: none. **Unmapped tasks**: none.

## Constitution alignment (1.2.0)

- **P6**: PASS under 1.2.0 P6. Every use is listed in the plan's P6 row: create-only access-log entries, the count-only impact query, and F-008's outbox through its own builder. The first two are refused to user tokens (T010, T011, T081). The outbox write is F-008's existing use, reached only through its builder; F-006 adds no identity for it.
- **P7**: PARTLY, as the condition accepted at G3. 1.2.0's fail-closed rule is met: missing settings grant nothing (AM-10), and a record with no readable scope or level reaches nobody and is recorded as `access.mismatch` (T051).
- **P10**: T100 now fails first (M3 resolved).
- All other principles: no conflict found.

## Metrics

- Total requirements: 40 (38 FR, 2 NFR); success criteria: 19
- Total tasks: 116 (T001 to T116); none added or removed by tasks feedback 3, 4, 5 or 6
- Coverage: 100% (40 of 40)
- Ambiguity count: 0
- Duplication count: 0
- **Critical Issues Count: 0**

## Next actions

1. The G4 approver re-approves the seven plan documents changed by tasks feedback 1 and 2, and `contracts/record-store-access.openapi.yaml` changed by tasks feedback 4 item 4 (G3 stale by design; `data-model.md` §11 also gains the alias paragraph of feedback 5 item 1, and the alias match rule and the `sys-001` timing of feedback 6 items 1 and 4), and decides G4.
2. Then `/speckit-implement` may start at T001.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2, sentences re-approved at G3 | `96fd3dc3aafd` |
| `specs/006-access-model/plan.md` | G3, lines changed by tasks feedback 1 | see `tasks.md` Sources used |
| `specs/006-access-model/tasks.md` | Draft for G4 | see G4 pack |
| `specs/006-access-model/data-model.md` | G3, lines changed by tasks feedback 1 | see `tasks.md` Sources used |
| `specs/006-access-model/review/tasks-feedback-1.md` | 2026-12-03 | `21b160f9cc00` |
| `specs/006-access-model/review/tasks-feedback-2.md` | 2026-12-03 | `91ab3cad6d4b` |
| `specs/006-access-model/review/tasks-feedback-3.md` | 2026-12-03 | `f459a4460309` |
| `specs/006-access-model/review/tasks-feedback-4.md` | 2026-12-03 (same text as feedback 3) | `d6bd9bbc9885` |
| `specs/006-access-model/review/tasks-feedback-5.md` | 2026-12-03 | `860e90ecdf5e` |
| `specs/006-access-model/review/tasks-feedback-6.md` | 2026-12-03 | `d7e85caf4326` |
| `tests/unit/mock-shared-extensions.test.ts` | F-005 on this branch (line 24 pins 006's column profile) | `116ce3ae837b` |
| `mocks/shared/persona.ts`, `mocks/record-store/server.ts`, `mocks/shared/run-manager.ts`, `scripts/start-local.ts` | on this branch | `11b7a1fe4e53`, `ed2e18a4ab44`, `5f8dc9c4a4a6`, `19095a57edbf` |
| `specs/006-access-model/contracts/record-store-access.openapi.yaml` | G3, `AccessLogEntryCreate` changed by tasks feedback 4 item 4 | see `tasks.md` Sources used |
| `mocks/sys-011-security-monitoring/state.ts` | F-008, merged | `4ae47b3217da` |
| `data/synthetic/seeded-users.ts` | pack 2.3.0 | `3760d8b40e71` |
| `.specify/memory/constitution.md` | 1.2.0 | `37cd950b5362` |
| `governance/approvals/project/G1.yaml` | 2026-12-03 | `095302a8ac86` |
| `governance/approvals/006-access-model/G3.yaml` | 2026-12-03 | `fa2f1ca6e0b7` |
| `governance/baseline/integration-simulation-spec.md` | SIM v1.5 (§5.2 event types) | `8c40d051c99b` |
| `packages/security-domain/src/events/outbox.ts` | F-008, merged | `c26baa7368b9` |
| `packages/security-domain/src/elevation/end-early.ts` | F-008, merged | `edcb7aa1ea4e` |
| `data/synthetic/staff-accounts.ts` | F-008, merged | `e33a1ae76058` |
| `data/synthetic/seeds/sys-001.json` | pack 2.3.0 | `1a281cd18c12` |

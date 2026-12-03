# Impact of spec gate feedback 1 on other artefacts

**Ready for review.** Written 2026-12-03 when applying `spec-feedback-1.md`. Lists what the changes to `spec.md` and `clarifications-pending.md` touch beyond this feature's spec.

## This feature

| Artefact | State | What it must do |
|---|---|---|
| `plan.md`, `data-model.md`, contracts, checklists for plan, `tasks.md` | Not yet written | Build from the revised spec. Nothing to repair |
| `checklists/requirements.md` | Updated | Counts and marker figures now match the spec (FR-001 to FR-038, SC-001 to SC-019, 90 coverage rows) |
| `governance/packs/006-access-model/G2-pack.md` | Regenerated | Hashes, counts and question list match the files as left |

## Other features and files (to be changed by their own feature, not here)

| Where | Change needed | Decision |
|---|---|---|
| F-008 (plan, handoff section c, `staff-accounts.ts`) | Replace placeholders `ust_support_admin` and `compliance_reviewer` with the fixed identifiers of FR-033; send `record.read`, `record.export`, `access.denied` and `permission.change` through `SecurityEventSender`; read `adminRole=` and `door=...;requestId=...` as FR-035 defines. Not on this branch, so not checked here (A-10) | D3, D4 |
| F-043 (`simulation-cast.ts`, FR-024 probe) | Derive or reconcile the cast to the identity seed; match `access.denied` on `door=` and `requestId=` | D3, D4 |
| F-012 | Its three hub administrator job actions are `edit` on configuration (A-09); its role-part scenarios pass against this feature's rule | FR-025 |
| F-004 | Extended, not replaced: groups claim read as in `hub-groups.ts`, `auth-decision.ts`. Its connector specification (D11) gains the group-to-role, group-to-scope and group-to-clearance mapping | D2 |
| F-005 | None to its spec. The composite scope `network-and-retail-facing` and `mocks/record-store/access-rules.ts` are followed, not changed | D1 |
| F-009 | Carries leaver timing: a removed membership takes effect when the token is next issued | D2 |
| `data/synthetic/` generator and all 24 seeds | One user set from `sys-001`, scope vocabulary as D1, marked accounts beyond SIM §6.2, new pack version, seeds re-derived | D4, FR-019, FR-023 |
| Brief of F-006 (`features.yml`, `docs/roadmap.md`; human-owned or outside this stage) | The convention from F-008 spec gate feedback #2 is carried by FR-016 and FR-035: a `record.read` entry or event puts the actor's administrator role in `adminRole=` | D3 |

## Not applied, with the reason

- Receipts for every allowed read (feedback proposal, in scope as written): carried only on entries the log already holds, so FS-ACC-08's split with Microsoft 365 audit stays. **Reviewer note** is in FR-038 and Story 4 scenario 14.

## Spec gate feedback 2 (2026-12-03)

`spec-feedback-2.md` restates the decisions and items of feedback 1. Each was re-checked against `spec.md`; the spec needed no new requirement, so the table above still holds. What was stale was `governance/packs/006-access-model/G2-pack.md`, which still described the first draft (Q10 default A, 82 coverage rows). It is rewritten, with new hashes.

## Plan gate feedback 1 (2026-12-03)

**Ready for review.** `plan-feedback-1.md` decides four blocking findings, four open items and six worth-fixing items. The spec changed in three sentences (FR-012, FR-017, FR-031; `checklists/spec-changes.md`), so G2's approval of `spec.md` is stale by design and is re-approved with G3.

### This feature

| Artefact | State | What changed |
|---|---|---|
| `spec.md` | Edited (3 sentences) | FR-012 administrator-mapping refusal; FR-031 hidden-field and ring-fenced widening, and the repair exception; FR-017 bounded-queue exception for a general read |
| `plan.md`, `research.md`, `data-model.md` | Edited | Hub-wide clearance; service identity writes the log; AM-13 to AM-16; linked entries; paged export; impact preview; held moves; DEC-F006-19 to -21; merge order with F-010 |
| `contracts/*` | Edited | BFF: export paging, `actingUser`, linked-entry fields, `invalid:<length>` patterns, nullable user totals, repair; store overlay: service-identity create, count-only read, `DocumentsHeld`; port: repair mode, queue, service context |
| `architecture/ADR-002` (revised), `ADR-006` (new) | Edited, added | Writer is the service identity; held move table |
| `threat-model.md`, `test-strategy.md`, `privacy-assessment.md`, `cost-model.md`, `ring-fencing-residency.md`, `connector-impact.md`, `quickstart.md` | Edited | Threats S-26 to S-35, L-07 to L-09, residuals; tests T-VIS-03, T-CAN-02, T-SET-06 to -08, T-SCH-06, T-LOG-10 to -14, T-FC-03, -04, T-RCP-03, T-IMP-02, T-EXP-01 to -03 |
| `checklists/*` | Edited | 14 items ticked with the decision; `open-items.md` rewritten; `spec-changes.md` lists the 3 lines |
| `docs/architecture/architecture.md` | Edited | Sequences 1 to 5 gain the service identity, queue, linked entries, repair, impact preview, paged export, held move |
| `governance/packs/006-access-model/G3-pack.md` | Rewritten | New hashes, changes since last approval, merge order |
| `pipeline/proposed/F-006-layering-rule.md` | New | DEC-F006-18 rule text for a person |
| `tasks.md` | Not yet written | Build from this plan: tasks must include the service-identity operations (T-LOG-11), the canaries (T-CAN-02) and the F-004 change requests |
| `contracts/access-answer-key.schema.json` | Not edited | It already allows `expectedLogEntries` and `refusalCases`; the generator adds the two hub-wide canaries, the no-role refusal entry and the 101-id case as data (data-model §11). Check at the first schema validation that no new field is needed |

### Other features and files (changed by their own feature or a person, not here)

| Where | Change needed | Decision |
|---|---|---|
| F-004 environment-profile schema (merged) | Optional `identity.repairAdministratorGroupId`; app registration emits only assigned groups (CHK030) | DEC-F006-10; change requests for the architect at G3 |
| F-005 canonical model and `table-rules.ts` | Tables 26 `srih_accesslogentry` and 27 `srih_incompletemove`; rule `append-only-log`; the Dataverse application user for the service identity | DEC-F006-02, -20, -21; Dataverse solution feature (DEC-F005-02) |
| F-007 | Completes held moves (`completeMove`); confirms the `IncompleteMove` field names; moves the file; owns the CHK035 residual risk | DEC-F006-21; next replanning |
| F-008 | Accepts `access.repair` as a fifth event type and alerts on it with its single-event rule; reads the new log fields | AM-16 |
| F-010 | Already ahead; F-006 creates exactly `identity.hubGroupRoles` `[{ groupId, roles }]` and `hub-roles.ts` if it builds first | DEC-F006-01; tech lead before G5 |
| `.dependency-cruiser.cjs` (human-owned) | Layering rule text in `pipeline/proposed/F-006-layering-rule.md` | DEC-F006-18 |
| `docs/roadmap.md` (human-owned or next replanning) | Add the F-007 residual risk and DEC-F006-17 to the next replanning | Plan feedback 1, item 8 |

## Tasks gate feedback 1 (2026-12-03)

**Ready for review.** `tasks-feedback-1.md` decides items 0 to 11. The feedback names plan and data-model lines to change, so G3's approval of the plan documents is stale by design and is re-approved with G4. `spec.md` is unchanged, so G2 stays valid.

### This feature

| Artefact | What changed | Item |
|---|---|---|
| `tasks.md` | T001 (e), T002, T004, T010, T013, T022, T024, T026, T027, T028, T034, T035, T046, T051, T055, T058, T059, T066 to T069, T073, T075 to T078, T085, T092, T097, T099, T100, T103, T107, T109, T111; coverage, same-file chain, open results, sources. Still 114 tasks | 0 to 11 |
| `plan.md` | Constitution Check cites 1.2.0 (P6 row lists each use; P7 fail-closed rule); summary item 4 event types; F-004 change request approved (schema 1.2.0); F-008 merged facts; DEC-F006-05, -06, -10, -20; CHK024; Scale (44 seeded users); pack 2.4.0; sources | 0, 2, 4, 5; P-A, P-B |
| `data-model.md` | §1 event types; AM-16; §9 `type`; §10 owning team; §11 count (44); seeds 2.4.0 | 2, 3, 5; P-B |
| `contracts/access-model-port.md` §5, `contracts/access-bff.openapi.yaml` (`changeAccessSetting` description) | `admin.action` replaces `access.repair` as the event type | 2 |
| `research.md`, `test-strategy.md` (T-FC-03, T-GEN-04), `threat-model.md` (S-32), `privacy-assessment.md`, `quickstart.md`, `architecture/ADR-004`, `docs/architecture/architecture.md` (repair sequence) | Repair event type; pack 2.4.0; 44 seeded users | 2, 5; P-B |
| `analysis.md`, `governance/packs/006-access-model/analysis-report.md` | Re-run: 0 critical | 0 |
| `governance/packs/006-access-model/G4-pack.md` | Rewritten | 4 |

### Other features and files (changed by their own feature or a person, not here)

| Where | Change needed | Decision |
|---|---|---|
| F-004 `environment-profile.schema.json` | Optional `identity.repairAdministratorGroupId`, schema 1.2.0, built by F-006 T073; coordinator reconciles with F-010's 1.1.0 at merge | Item 4 |
| F-008 monitoring rules (`mocks/sys-011-security-monitoring/rules/`) | No rule alerts on `admin.action` with `repair=` (**Observed**). Replaces the earlier row "F-008 accepts `access.repair` as a fifth event type", which no longer applies | Item 2; follow-up for F-008 |
| F-008 `staff-accounts.ts` | Scope labels `none`, `hub`, `stakeholder:*` are not the four-value vocabulary; F-006 reports them and does not rewrite the file | P-C; F-008 or next replanning |
| F-005 tests `access-plants.test.ts`, `records-mock-access-decision.test.ts` | Rewritten by F-006 T027 to the seeded-user model, a grant and a refusal case kept for each assertion | Item 1 |
| Pack version | F-008 holds 2.3.0; F-006 moves to 2.4.0 | P-B; tech lead |

## Tasks gate feedback 2 (2026-12-03)

**Ready for review.** `tasks-feedback-2.md` decides three blocking findings and items 4 to 8. The seven plan documents changed by feedback 1 and 2 are re-approved at G4, as the feedback states. `spec.md` is unchanged, so G2 stays valid. The rows for F-008 above (monitoring rules follow-up; `staff-accounts.ts` reported only) are **replaced** by the rows below.

### This feature

| Artefact | What changed | Item |
|---|---|---|
| `tasks.md` | T002, T012, T013, T021, T022 (event key; T022 now depends on T021), T024, T026, T031, T034, T035, T046, T055, T085, T109, T111; **new T115 and T116** (repair alert); coverage, same-file chain, parallel list, open results, sources. 116 tasks | 1 to 8 |
| `data-model.md` | §9 outbox key; §10 owner rule open for the next replanning; §11 F-008 staff accounts, `seeded` excludes the 44th entry; seeds 2.4.0 and the 2.5.0 rule | 1, 3, 4, 6, 8 |
| `plan.md` | Threat summary: two rows (event key, repair alert); DEC-F006-05 (P-B accepted, 2.5.0 rule, staff accounts); DEC-F006-06 (P-A accepted, event key); rollback restores F-008's staff accounts and six rules | 1, 3, 5, 8 |
| `threat-model.md` | S-36 added (caller-chosen event key); S-32 control and test name the `access_repair` alert | 1, 5 |
| `research.md`, `architecture/ADR-004`, `test-strategy.md` (T-EVT-02 event key, T-ALR-01), `docs/architecture/architecture.md` (repair sequence) | Repair alert, staff-account reconcile, pack rule, event key | 1, 3, 5, 8 |
| `analysis.md`, `governance/packs/006-access-model/analysis-report.md` | Re-run: 0 critical; P-C dropped; N1 an open item; N2 closed | all |
| `governance/packs/006-access-model/G4-pack.md` | Rewritten | all |

### Other features and files (changed on purpose by this feature, or owed elsewhere)

| Where | Change | Item |
|---|---|---|
| F-008 `data/synthetic/staff-accounts.ts`, its callers `generate-pack.ts` and `test-plants.ts`, and `tests/unit/f008-pack.test.ts` | Reconciled to the identity seed by F-006 T034; recorded in `implementation-notes.md` (T002) | 3 |
| F-008 SYS-011 mock (`mocks/sys-011-security-monitoring/rules/`, `state.ts`, `SPEC.md`) and F-008 contracts (`security-monitoring-mock.openapi.yaml` rule enum, `pack-additions.schema.json` `expectedAlerts` enum) | New single-event rule `access_repair`, built by F-006 T116 | 5 |
| Tests and files that import `seeded-users.ts` (`hub-records.ts`, `records-answer-key.ts`, `seed-access.ts`, `mocks/shared/persona.ts`, `mocks/record-store/server.ts`, `tests/support/records-fixtures.ts`, `tests/unit/records-answer-key.test.ts`, `tests/unit/records-seed-counts.test.ts`) | Changed by F-006 T031, T035, T046; grant and refusal kept per assertion; the Q8 assertion re-pointed to the both-scope seeded user | 2 |
| Pack version | F-006 2.4.0; F-007 also targets 2.4.0; the second to merge takes 2.5.0; the coordinator reconciles | 8 |
| Next replanning (`docs/roadmap.md`, human-owned) | Open item: owner rule for `hub-wide` and `network-and-retail-facing` records (N1) | 6 |

## Tasks gate feedback 3 and 4 (2026-12-03, same text)

**Ready for review.** `tasks-feedback-4.md` repeats feedback 3. One blocker (T031 ordering) and items 2 to 5 are applied. `spec.md` is unchanged. The seven plan documents are re-approved at this gate, as the feedback states; `contracts/record-store-access.openapi.yaml` is now an eighth, changed by item 4.

### This feature

| Artefact | What changed | Item |
|---|---|---|
| `tasks.md` T031 | Every reader of the loader and every test naming a `SEED-USER-00n` user changes in T031: the three generator files, the two mock readers and `access-rules.ts` field reads, a new test-support lookup `seededPersona(profile)`, the five tests that pin the loader's fields, and 34 further F-005 and F-008 test and support files whose `SEED-USER-00n` literals become `seededPersona` lookups. T031 regenerates the pack at 2.3.0, so type-check, generate and every F-005 and F-008 test pass at the end of T031. The earlier reviewer note (tests could not pass until T035) is removed: it no longer holds. `npm run typecheck` corrected to `npm run type-check` (`package.json`) | 1 |
| `tasks.md` T026, T035, T046, T002 | T026 tests the persona lookup (grant and refusal). T035 no longer rewrites test files; it sets 2.4.0 and re-derives the 24 seeds. T046 keeps only the groups and roles that need T035. T002 records the moved planned change | 1 |
| `tasks.md` T068, T077; `data-model.md` §9; `test-strategy.md` T-EVT-02 | Scope-change event key `access:<LogEntryId>:1` from the bound action's reply; failing test: two scope changes with the same `x-request-id` give two events | 2 |
| `tasks.md` T002, T116; G4 pack | F-008's `pack-additions.schema.json` and `security-monitoring-mock.openapi.yaml` named as a planned change, re-approved at F-006's code gate | 3 |
| `tasks.md` T010, T011, T012, T019, T021; `data-model.md` §8; `contracts/record-store-access.openapi.yaml` (`AccessLogEntryCreate` gains required `srih_accesslogentryid`, which `AccessLogEntryRow` inherits); `contracts/access-model-port.md` §4 comment | The connector writes the BFF's `logEntryId` as the entry's `srih_accesslogentryid`; the mock keeps the id sent. Without the contract line the create would be refused as an undeclared property | 4 |
| `tasks.md` T034 | Reviewer note replaced by the decision: scope `none` is the absence of a scope | 5 |
| `analysis.md`, `analysis-report.md`, G4 pack | Re-run and rewritten | all |

### Other features and files

| Where | Change | Item |
|---|---|---|
| F-005 and F-008 tests naming `SEED-USER-00n` (38 files, listed in T031; one rewritten by T027) | `SEED-USER-00n` literal → `seededPersona(<profile>)`; nothing else changes in the 34 files of T031 (e); assertions keep grant and refusal in the five of T031 (d) | 1 |
| F-008 contracts `pack-additions.schema.json`, `security-monitoring-mock.openapi.yaml` | Additive `access_repair` enum value (T116); F-008's G3 for them re-approved at F-006's code gate | 3 |
| Next replanning | N1 (owner rule) | 5 |

## Tasks gate feedback 5 (2026-12-03)

**Ready for review.** There was one blocking finding, the same pattern as feedback 3. It is fixed by changing the design: the `SEED-USER-00n` ids stay as aliases, so the callers do not each have to change. `spec.md` is unchanged. The eight plan documents are re-approved at this gate, as the feedback states. `data-model.md` §11 gains one paragraph that names the alias file.

### This feature

| Artefact | What changed | Item |
|---|---|---|
| `tasks.md` T031 (c), (b) | The `seededPersona` test lookup is dropped. In its place is an alias table: `data/synthetic/seeded-user-aliases.ts` holds six profiles (role, scopes, per-scope clearance, `hubWideClearance`, column profile, matching the old rows). The generator resolves each profile to the lowest matching `hubUserId` and writes `generated/seeded-user-aliases.json`; it fails naming the alias if no user matches. `findSeededUser` accepts a `hubUserId` or an alias. `createRun` issues tokens under both kinds of id. A user-access change is keyed by the resolved `hubUserId`. `hubUserIdOf` resolves aliases | 1 |
| `tasks.md` T031 (b) | `UserAccessChanges.clearance` accepts one level (applied to every scope held and to `hubWideClearance`) or the per-scope form. `hasOpinionColumnProfile` becomes `holdsColumnProfile` there (no caller passes it) | 2 |
| `tasks.md` T031 (d), (e) | Narrowed. (d) In `mock-shared-extensions.test.ts`, only the first test changes; `records-seed.test.ts` changes only at line 29. (e) Six files, one expression each: two alias-versus-`hubUserId` comparisons (`record-store-identity.test.ts:34`, `records-mock-operations.test.ts:125`) and the old rows' literal hub user ids (`records-samples.ts:8`, `person-shape.test.ts:46`, `record-store-replies.test.ts:50`, `records-mock-operations.test.ts:20`, `record-model-behaviour.test.ts:90`). The other 28 files and `scripts/start-local.ts` are not changed | 3 |
| `tasks.md` T031 (g) | Before T031 is ticked, a search for `SEED-USER-00`, mock `personaId` lookups and `hasOpinionColumnProfile` is run and recorded in `implementation-notes.md` | 4 |
| `tasks.md` T026 | New failing tests. `seeded-user-aliases.test.ts` checks that each alias resolves to exactly one seeded user with the expected access, and that `SEED-USER-999` is still refused with "Unknown synthetic persona". `record-store-user-access-changes.test.ts` covers both `clearance` forms, each with a grant and a refusal | 1, 2 |
| `tasks.md` T046 | Narrowed: no test that names an alias changes. Found by the self-check (**Inferred**): once the mock judges role rights, the two independent visibility rules (`tests/support/records-fixtures.ts` `expectedViewers`, `data/synthetic/seed-access.ts` `userMaySee`) must apply the same business-view rule, or `records-canary.test.ts` and `record-store-access.test.ts` fail. Both are named in T046, and the answer key is re-derived (no seed changes) | 3 |
| `tasks.md` T002, T035, same-file order, Sources used | T002 records the feedback 5 decisions. T035 says aliases are re-derived at 2.4.0. `seed-access.ts`, `records-fixtures.ts` and `answer-key.json` are added to the same-file order | 1 to 4 |
| `data-model.md` §11 | One paragraph on seeded-user aliases | 1 |
| `analysis.md`, `analysis-report.md`, G4 pack | Re-run and updated | all |

### Other features and files

| Where | Change | Item |
|---|---|---|
| F-005 and F-008 tests naming `SEED-USER-00n` | Replaces the feedback 3 and 4 row above. The 28 files that only pass an alias through do not change. Six change one expression each (T031 (e)), two change in T031 (d), and `records-mock-access-decision.test.ts` is rewritten by T027 | 1, 3 |
| `scripts/start-local.ts` | Not changed: `createRun("SEED-USER-004")` resolves through the alias | 1 |
| F-005 `tests/support/records-fixtures.ts`, `data/synthetic/seed-access.ts` | Change again in T046: a user with no business `view` role sees no business record | 3 |

## Tasks gate feedback 6 (2026-12-03)

**Ready for review.** One blocking finding (pass 5 of the independent review), fixed exactly as the feedback decides. `spec.md` is unchanged. The eight plan documents are re-approved at this gate, as the feedback states. `data-model.md` §11 changes in two sentences.

### This feature

| Artefact | What changed | Item |
|---|---|---|
| `tasks.md` T031 (c) | Each alias profile names one role: `se_lead` for 001, 002 and 004 ("or `data_steward`" dropped), `engager` for 003, `executive` for 005 (a business-view role outside `access.columnProfileRoles` that only reads; profile false), `support_admin` for 006 (no scope, `hubWideClearance` `general`, profile false). 006's column profile changes from the old row's true; this is harmless, because no test needs it and only `mock-shared-extensions.test.ts:24` pins it, in the test T031 (d) rewrites. "Matches" means the user's role set includes the profile's role and the other four values are equal | 1 |
| `tasks.md` T026 | The alias-table assertion uses the same match rule (role set includes the profile's role) | 1 |
| `tasks.md` T029 | The directory generator places at least one account for each of the six alias profiles (test configuration, A-04) | 2 |
| `tasks.md` T024 | New failing test: each alias profile has a matching seeded user after generation (grant), and a fixture directory without the 005 account fails naming `SEED-USER-005` (refusal). T031's test line now lists this part | 3 |
| `tasks.md` T031 (f), T035, T046 | `sys-001` with the eight team groups and memberships is regenerated and committed in T031 at 2.3.0. T035 raises the version to 2.4.0 without changing membership. T046 reads the `sys-001` that T031 committed | 4 |
| `tasks.md` header | One sentence recording feedback 6 | all |
| `data-model.md` §11 | Alias paragraph: the match rule and 006's column profile false. Seeds paragraph: `sys-001`'s groups are committed at 2.3.0 (T031) and carried unchanged into 2.4.0 | 1, 4 |
| `analysis.md`, `analysis-report.md`, G4 pack | L18 and pack §5 row 1 restated; "Findings of tasks feedback 6" added | all |

### Other features and files

| Where | Change | Item |
|---|---|---|
| F-005 `tests/unit/mock-shared-extensions.test.ts` | Already rewritten in T031 (d); its rewritten first test now expects 006's column profile false | 1 |
| `data/synthetic/seeds/sys-001.json` | Changes in T031's commit (2.3.0), not first in T035 | 4 |

## Convergence feedback 1 (2026-12-03): security-event format, restart decision

F-006 adopts F-008's merged security-event format unchanged (option 1 of OI-F006-IMPL-01). F-008's code and contracts do not change for this decision (T116's already-planned `access_repair` rule stays, now keyed on `action=repair_restore|repair_map_group`).

| Where | Change | Rule |
|---|---|---|
| `data-model.md` §1, §7 AM-16 | Repair detail `action=repair_restore` / `action=repair_map_group` | 2 |
| `data-model.md` §8 | Log `detail` keys: `count` and `repair` replaced by `action`; values within F-008's pattern | 2 |
| `data-model.md` §9 | Rewritten: F-008's builder; `result` allowed/denied/failed; F-008's detail keys (`rows`, `refusal`, `action`); `user` the object id; one event per scope with the most restrictive sensitivity; record rules incl. settings row id and malformed target; key `access:<logEntryId>:<partNumber>:<scope>`; builder refusal is a defect | 1–6 |
| `contracts/access-model-port.md` §5 | Uses F-008's `SecurityEvent`; sender returns `inserted`/`duplicate`; builder refusal surfaces | 1–6 |
| `contracts/access-bff.openapi.yaml` | `changeAccessSetting` description: repair `action=` values | 2 |
| `plan.md` DEC-F006-06, DEC-F006-10, scope item 4, security section, risks, review item 1a | Record of the decision; repair values | all |
| `threat-model.md` S-32 | Repair event and alert values | 2 |
| `test-strategy.md` T-FC-03, T-ALR-01, T-EVT-02, new T-EVT-03 | Repair values; scope key; new test that every event passes F-008's builder and reaches the outbox | 2, 4, 6 |
| `implementation-notes.md` (new) | Decision record and the task-text overrides (T009, T013, T022, T039–T041, T066, T068, T076, T077, T085, T115, T116) | all |
| `tasks.md` | Not changed (ticks only); the overrides above are in `implementation-notes.md` | — |

G3 approval is stale for `plan.md`, `data-model.md`, `threat-model.md`, `test-strategy.md` and the two contract files; a person re-approves them at the code gate.

## PR feedback 1 (2026-12-04): revise round 1

**Needs input.** Every point is addressed in code, tests or a Reviewer note. The decision record is `implementation-notes.md` § "Revise round 1 — pr feedback 1". The downstream impacts are below. Nothing is committed.

### This feature

| Artefact | What changed | Item |
|---|---|---|
| `services/bff/src/access/` | `access-controlled-records.ts` is split into seven files: `access-request`, `record-facts`, `access-logging-steps`, `access-reads`, `access-changes`, `access-scope-change`, plus `access-log-view`. Search logs its kept hits per table (T118). A partial export adds `refusal=`. A create names the new id once it exists. The change feed reads each changed record as the user | 3, 9, review |
| `services/bff/src/server.ts`, `api/idempotent-replies.ts` (new) | Idempotency-Key is required on the settings PUT, the scope change and the log export, with replay for 24 hours (contract `IdempotencyKey`) | review |
| `services/bff/src/api/*` (scope-change, log routes, export) | New routes for T077, T080 to T089 | 1 |
| `data-model.md` §8, `contracts/access-bff.openapi.yaml` | Detail key `refusal` added (item 9). G3 is stale for these; a person re-approves them at this gate | 9 |
| `contracts/access-answer-key.schema.json` | packVersion 2.4.0 (T035) | 1 |
| `tasks.md` | Ticks only: 34 tasks this round, 110 of 124 in all | 1 |
| `change-requests.md` (new) | CR-F006-01 (restore), CR-F006-02 (RS-14), CR-F006-03 (contract edits, accepted on conditions) | 7 |

### Other features and files

| Where | Impact | Who acts | Item |
|---|---|---|---|
| F-004 `environment-profile` schema, F-010 profile schema | `schemaVersion` 1.2.0 = 1.1.0 plus optional `identity.repairAdministratorGroupId` (DEC-F006-10). The fixtures stay at 1.1.0, so F-004's and F-010's tests are unchanged | F-004 and F-010 owners: note the new version | C |
| F-005 `records-seed.schema.json`, F-048 `local-pack.schema.json` and `plants.schema.json`, the connector's default contract | CR-F006-03: hub user uuids replace `SEED-USER-###`, which is not additive. Accepted on two conditions. Condition 1 is met. Condition 2 needs the owner to say which reading of "unchanged" they meant | F-005 and F-048 owner (decision 8) | 7 |
| F-005 tests | In this round only `records-mock-access-decision.test.ts` (T027) and `tests/support/records-fixtures.ts` (T046's business-view rule) changed. Eleven F-005 test files differ from the base because of tasks-gate decisions in rounds 2 and 3 | F-005 owner | 7 |
| F-005 `records-mock-description.test.ts`, F-005/F-008 `records-mock-rules.test.ts` | Unchanged. T093/T098's version and rule-list cases are `it.todo` until CR-F006-02 is decided | Architect, F-005 owner (decision 11) | — |
| F-008 RS-14 | The id is used twice (F-008 table privileges, F-006 bound action). CR-F006-02 proposes moving F-006's rules to the next free ids. Nothing is renamed yet (T121) | Architect (decision 7) | — |
| F-007 `data/synthetic/seeded-users.ts` `SEEDED_USERS`, `mocks/document-store/access-rules.ts` | `SEEDED_USERS` is exported again, built from the alias profiles. The document mock reads per-scope clearance. F-007's tests pass unchanged | F-007 owner: note | B |
| F-010 `config/directory.json`, directory generator | No `alsoInGroups`. The six alias ids now resolve to single-role accounts. The team groups are `hubGroup: false`. F-010's tests pass unchanged | F-010 owner: note | A |
| F-043 `npm run probe` | Exit 1 `incomplete`: hub doors are `door-not-present` when no backend runs, and the document doors pass. **Inferred**: not caused by F-006 | F-043 owner | — |
| F-019, P-02 | BRU-003 (P-02) and FS-ACC-06 (F-019) stay without a test in F-006 (T111). They are carried by those features | F-019, P-02 owners | — |
| Coordinator | The five allowed failures (`records-seed-version`, `records-offline`, `local-start-simulation` ×2, `local-start-f008`) need the GEN-009 seed review record `governance/approvals/004-sign-in-with-entra/directory-review-GEN-009.yaml`, written by a person | Identity owner, coordinator | D |
| Document `moveStatus` | No Web API contract carries it, so T068/T074/T075 stay open. Either add the column to the overlay contract or derive it in the BFF | Architect (decision 9) | — |
| Sandbox on-behalf-of | `storeTokenFor(claims)` would become `storeTokenFor(claims, userAssertion): Promise<…>`. That needs an ADR and a G3 CR before sandbox | Architect (decision 17) | — |
| Security scan | No command exists. Carried to G7 with the product CI | Tech lead | 8 |

## PR feedback 2 (2026-12-04): revise round 2

**Ready for review.** Every point of `pr-feedback-2.md` is addressed. The record is `implementation-notes.md` § "Revise round 2 — pr feedback 2". Nothing is committed.

### This feature

| Artefact | What changed | Item |
|---|---|---|
| `services/bff/src/server.ts`, `api/access-settings-routes.ts`, `api/access-report-export.ts`, `api/access-report-export-route.ts` | A repeated Idempotency-Key is decided again against the current settings before the kept reply is given; a refusal is logged as usual | 1 |
| `services/bff/src/api/scope-change-route.ts` | Refuses every caller 403 with one refusal entry until F-049, before any store call | 6 |
| `services/bff/src/access/access-log.ts` | `hold` after a partial write holds only the unwritten parts | 3 (decision 20) |
| `services/bff/src/access/access-reads.ts` | Search drops `nextCursor` when the page dropped a hit | decision 14 |
| `architecture/ADR-001` to `ADR-006` | Status accepted | decision 5 |
| `change-requests.md` | CR-F006-04; decisions 6, 7 and 8 recorded | 5, decisions |
| `tasks.md` | T066, T067, T068, T074, T075, T076, T093, T098, T121 `[-]` (moved to F-049); T106 `[-]` (scan carried to G7); T085, T088, T111 ticked | 4, 5, 7 |
| Tests | New: replay refusals (export, settings, scope change), the partial-write hold, the search cursor, the scope change refusal suite. The scope change's success suites are `describe.skip` for F-049. EV-007's expectations follow the refusal | 1, 3, 6 |

### Other features and files

| Where | Impact | Who acts | Item |
|---|---|---|---|
| Roadmap | New feature F-049 "Access settings restore, scope change and impact" carries FR-012 (impact totals), FR-013, FR-014, FR-026 (mock rules), FR-031 (restore), FR-032, AM-16 (restore), SIM-MCK-17, and decisions 6, 7, 9, 10, 11, 16, 17, 18, 19, 21, 22 | Product owner, at the next replanning | 5 |
| F-012 `services/background/src/api/routes.ts:54-61` | Keeps Idempotency-Key replies and gives them with no new decision, the same pattern as blocking 3. Not changed (outside this round's list) | F-012 owner | 1 (observation) |
| F-005, F-048 | CR-F006-03 condition 2 read as "unchanged since the tasks gate" (decision 8) | — | decision 8 |
| Coordinator | The five allowed failures still need the GEN-009 review record | Identity owner, coordinator | 2 |

## PR feedback 3 (2026-12-04): revise round 3

### This feature

| File | Change | Item |
|---|---|---|
| `services/bff/src/api/access-report-export.ts` | `refusalBeforeExportReplay` decides before the body check; `decideExporter` takes only the logged query (`"unreadable"` for a body that failed its check) | 1 |
| `services/bff/src/api/access-settings-routes.ts` | `refusalBeforeSettingsReplay` decides before the input check; `changeRoleDecisionOf` for input that failed its check | 1 |
| `idempotent-replies.ts`, `server.ts`, `access-report-export-route.ts`, `implementation-notes.md` | Comments and notes say: decided first, then the input is checked, then the kept reply | 2 |
| Tests | `access-report-export` (refused repeat with the same body and with an undeclared property; allowed repeat with an undeclared property → 400), `access-settings-routes` T-SET-10 (refused repeat with no If-Match; allowed repeat with no If-Match → 400) | 1 |

No spec, plan, contract, data model, task, generator or seed changed.

### Other features and files

| Where | Impact | Who acts | Item |
|---|---|---|---|
| F-049 contract wording | `IdempotencyKey` "is not logged twice" applies to allowed repeats; a refused repeat is logged on every repeat (decided in pr feedback 3) | F-049 | decision |
| F-012 `services/background/src/api/routes.ts:54-61` | Unchanged; the round 2 observation stands | F-012 owner | — |

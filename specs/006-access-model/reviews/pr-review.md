# Independent review: pr gate

Pass: 1
Feature: 006-access-model. Reviewed: the working tree of `sdd/F-006` against `HEAD` (`022941b`). Nothing from build rounds 1 to 6 or the convergence run is committed. Followed `governance/prompts/reviews/E06-code-review.prompt.md` (v2.4.0) and the "Implement" list of `prompts/author-self-check.md`.

Blocking findings: 9

## Stale approvals and protected files (listed first, as the review prompt asks)
- `check_gate.py --feature 006 --gate G4` (**Observed**) reports G3 STALE for `data-model.md`, `plan.md`, `threat-model.md`, `contracts/access-bff.openapi.yaml`, `contracts/access-model-port.md` and `contracts/record-store-access.openapi.yaml`. These are the plan documents that convergence feedback 1 and T001/T103 told the implementer to update. The approver re-approves them at this gate.
- G4 is STALE because `tasks.md` is no longer ticks only: the convergence run appended `## Phase 10: Convergence` (T117–T124). The approver re-approves it at this gate.
- `governance/approvals/006-access-model/G4.yaml` differs from `HEAD`. Its `notes` text is a person's build-round approval ("Approved for a build round … under WVR-001"). It is not treated as an agent edit and is not raised.
- No other human-owned file is changed: `AGENTS.md`, `.github/**`, `prompts/**`, `governance/{harness,standards,baseline,decisions,scripts}/**` and `.dependency-cruiser.cjs` are all unchanged (**Observed**, `git status`).

## Blocking
1. **The build is not complete. 48 of 124 tasks are open, and the pack itself says "Blocked".** Source: `tasks.md`, 76 `[X]` and 48 `[ ]` (**Observed**, counted); `governance/packs/006-access-model/G5-pack.md` line 3. These requirements have no built behaviour that a caller can reach:
   - FR-013 and FR-014, scope and sensitivity change: T064, T068 and T074–T077 are open, so there is no route and no RS-14 bound action.
   - FR-018 and FR-030, reading and exporting the log: T080, T083, T084 and T089 are open, so there is no `/api/v1/access-log/*` route.
   - FR-023 and SC-010, pack 2.4.0: T035 is open. `data/synthetic/generated/pack.json` still says `"packVersion":"2.3.0"` (**Observed**).
   - FR-026, SIM-MCK-16 and SIM-MCK-17, the mock's settings-driven RS-09 and RS-10: T046, T056, T058, T093 and T098 are open.
   - FR-037, the platform match script: T069 and T078 are open.

   A G5 approval now would merge a feature whose stories 3, 4 and 5 are partly or entirely missing.
   Fix: do not pass G5. Merge the base (F-010, then F-007), run T035 and T046, build the remaining tasks, and bring the pr gate back.

2. **The test suite fails, including tests of features that are already merged.** **Observed** `npm test`: 3,442 tests, 22 failed in 11 files, 9 skipped. The failures include:
   - F-005 `tests/integration/records-seed-version.test.ts` ("starts a run from each seed without error") and `tests/integration/records-offline.test.ts`;
   - F-048 `tests/integration/local-start-simulation.test.ts` (2) and F-008 `local-start-f008.test.ts`;
   - F-004 `tests/integration/all-hub-users-sign-in.test.ts`;
   - F-006's own failures: T-ACC-04 ×10, generator-access-pack ×2, the restore, the T045 counter, the T100 grant and the T081 bound action.

   The F-004, F-005, F-008 and F-048 failures are regressions caused by this branch's regenerated identity seed and pack, which have no GEN-005 seed review.
   Fix: write the seed review record for the regenerated generation (a person does this), finish T035, T045 and T046, and show zero failures. A known failure is still a failure at G5.

3. **The type check fails.** **Observed** `npm run type-check`: `tests/unit/records-mock-access-decision.test.ts(7,10): error TS2305: … has no exported member 'canSeeRecord'`. AGENTS.md requires all five checks to pass before a task is done.
   Fix: T046 (export `canSeeRecord` from `mocks/record-store/access-rules.ts`).

4. **`services/bff/src/access/access-controlled-records.ts:360-376` (`search`) writes no log entry.** Search drops the hits the hub may not show. It never calls `logReturnedRows`, so a search that returns restricted, ring-fenced or opinion-bearing hits leaves no entry and sends no `record.read`. This breaks FR-016 and FR-017 and Story 4 scenario 1. It is also a ring-fencing gap: search is one of the six FR-008 routes. The gap is already found as convergence C2 / T118, and it is still open.
   Fix: T118. Read the facts of each kept hit, pass the kept hits through `loggedReadOf`, write the entry before the reply, and add a failing test first.

5. **`services/bff/src/api/access-settings-routes.ts:162`: the repair log entry uses a `detail` key that data-model §8 forbids.** The code writes `repair=${repair}`, which gives `repair=map-repair-group` or `repair=restore`. Data-model §8 (`detail` row) allows only `adminRole`, `door`, `requestId`, `lateWrite`, `mode` and `action`, with `action=repair_restore` or `action=repair_map_group`. AM-16 says the same. Implementation-notes row T009 records the same decision (convergence feedback 1, rule 2).

   The event at line 174 is right (`repairAction`), but the log entry is wrong. The test pins the wrong value too: `tests/security/access-fail-closed-and-repair.test.ts:100, 116, 128, 136` expects `repair=map-repair-group` and `repair=restore`. So the test passes on behaviour that contradicts an approved decision.
   Fix:
   - change line 162 to `action=repair_map_group` or `action=repair_restore`;
   - change the test names and assertions to match;
   - add a test that every entry's `detail` keys belong to the §8 list.

6. **`services/bff/src/api/access-settings-routes.ts:128-148` (`saveNormalChange`): a settings change that fails to save leaves an `allowed` entry and no `failed` entry.** The entry is written with `outcome: "allowed"` before `saveRow`. If the save then gives a conflict or the store is unavailable, the route returns 409 or 503, and the log still holds an allowed `settings-change` that never happened. Record changes do write a `failed` entry in this case (`access-controlled-records.ts:263`, `withChangeLogged`). So the log contradicts itself between the two paths, and SC-006 ("exactly the entries the answer key expects") cannot hold for a failed settings save.
   Fix: write `{ ...entry, outcome: "failed" }` when `saveRow` does not save, the same as `withChangeLogged`, and add a failing test (a stale `If-Match` gives 409 and a `failed` entry).

7. **Approved contracts of other features are changed with no change request.** **Observed**, `git diff HEAD`:
   - `specs/005-record-store-connector-and/contracts/records-seed.schema.json`: the `permittedViewers` and `responsiblePersonId` patterns no longer accept `SEED-USER-###`. This is a breaking change, not an additive one.
   - `specs/048-local-data-pack-at/contracts/local-pack.schema.json` and `plants.schema.json`.
   - `specs/004-sign-in-with-entra/contracts/environment-profile.schema.json`. Its additive property was approved at G4 (DEC-F006-10), so it is listed only for completeness.
   - The two F-008 contracts (T116). These are approved additive, and F-008 re-approves them at this gate.

   AGENTS.md says schema and public API changes need an ADR and a G3 change request. The approval records hold none for the F-005 and F-048 edits. This is convergence C6 / T122, and it is still open.
   Fix: raise CR-F006-03 and get the F-005 and F-048 owners to accept it before G5, or revert those edits.

8. **No security scan has run in any round.** `package.json` has no scan command (convergence C7 / T123). AGENTS.md lists the scan as one of the five checks that must pass before work is done. T106 (the threat map S-01..S-36, L-01..L-09) depends on it.
   Fix: the tech lead names the scan command (T123), then T106 runs it and maps the threats.

9. **There is no "How to read this change" note.** `specs/006-access-model/implementation-notes.md:7-9` reads "_Filled by T114._", and T114 is open. E06 check 7 and RD-29 require the note for the pull request. The diff is far above the RD-27 target of 400 changed lines: 92 tracked files, +2,296/−578, plus about 75 new files. Without the note, the human on the pair cannot meet RD-30.
   Fix: T114. Give the reading order and the decisions worth a second look: the AM-16 restore, the RS-14 id, the door value, and the adapter reusing BFF modules.

## Worth fixing
- **`access-controlled-records.ts:374-375`, the search count.** `count: found.value.count - dropped` subtracts only the hits dropped from this page from the store's total. If the store's total covers more pages, it can include records the user may not see (FR-029, SC-013). Count over visible records only, or leave the total out when any hit was dropped. Add a test with a mismatch on a later page.
- **`access-controlled-records.ts:369-373`, one store read per search hit (N+1).** Each hit costs one `readRecord` call (`factsFor`). On a full page this multiplies calls to the store. ADVISORY under the performance standard; the T101 report does not cover search. Ask for facts in one list call by ids.
- **`access-controlled-records.ts:394-406`, mixed exports.** An engager's export over records they own and records a colleague owns quietly leaves out the colleague's rows. No refusal entry is written for them. A refusal is logged only when every row is refused. Story 1 scenario 6 and FR-015 ("any refused request … logged") leave it undecided whether a partial export counts as a refusal of the rows left out. A person should decide. Either way, the export entry should say that rows were left out.
- **`access-controlled-records.ts:250-265`, a create's entry names no record.** For `create`, `recordIds` is empty, because the entry is written before the store returns the new id, and no later entry adds the id. Story 4 scenario 4 says the entry "names … the record". Write the new id into the `failed` or success follow-up, or record this as a decision.
- **`access-controlled-records.ts:263`, the `failed` entry's write result is ignored.** If writing the `failed` entry itself fails, nothing records it. At least write a `log_unavailable` diagnostic (RD-23).
- **`access-controlled-records.ts` is 447 lines, and `forCaller` is one closure of about 260 lines holding 12 inner functions.** This breaks RD-04 (300 lines per file) and RD-03 (40 lines per function), and the closure carries changing state (`requestSettings`, `requestUser`). Split the logging steps (`logReturnedRows`, `withChangeLogged`, `refuse`) into their own module, or give the PR a reason (RD-03).
- **`services/background/src/adapters/access-decision-source.ts:7-8` imports from `services/bff/src/access/`.** No layering rule forbids it (G5 pack item 5), but it couples two deployable services. The architect decides whether to move the reader and the refusal writer into `packages/`.
- **Test fail-first evidence is missing for several tasks:** the T066 repair parts and T081 (mutation run only), T067's null-totals case, and T091 (Inferred). This is constitution P10 (convergence C1 / T117). The tech lead decides each one at this gate. They are not listed as blocking separately, because finding 1 already holds the gate.
- **Ring-fencing coverage is a fraction of SC-003.** **Observed**: `tests/security/access-ring-fencing-pack.test.ts:32-39` takes canaries only from the `CANARY-N2-*` phrases of `sys-006.json`, excluding `RSK-HUB`. That gives 12, plus the 19 records-seed canaries that the G6 pack says pass. SC-003 names 52: 40 pack canaries and 12 N2. `plants.json` holds 40 `canaryId` entries, and no F-006 route test runs them. The pack names T035 as the blocker. When it lands, the pack canaries must be added to this test.
- **No commits exist for any task.** AGENTS.md and RD-27 ask for one task per commit, `T### [FR-###] …`. G4 note 6 says the coordinator commits. So this is not the implementer's fault, but the history the person reviews at merge will not show task boundaries. The coordinator should commit per task where they can.
- **Pack hygiene.** `G5-pack.md` still opens with the round 5 "What you are approving" table, and the round 6 addendum sits above it. It also says "No independent E-review was run". Replace it with one current pack when the pr gate is retaken.

## Counts checked against the specification (Observed)
| Item | Specified | Produced |
|---|---|---|
| Seeded hub users | 44 (G4 note 3; T031) | 44 `hubUserId` in `generated/seeded-hub-users.json` |
| Answer-key users × record kinds | every user, every kind (SC-009) | 44 users, 17 kinds, 5,175 action outcomes |
| Access plants | CON-08 plants | 4 (`ACCESS-013`…`016`) in `access-answer-key.json` |
| Pack canaries + N2 canaries | 40 + 12 = 52 (SC-003) | 40 in `plants.json`, 12 N2 in `sys-006.json`, but only N2 and the 19 records-seed canaries are exercised (see Worth fixing) |
| Pack version | 2.4.0 (FR-023, SC-010) | 2.3.0 |
| Refusal reasons with a case | all of Story 1 scenario 16 (SC-015) | `access-refusal-coverage` passes, 11 reasons (per the pack; test passed in this run) |

## Assumed defaults for the approver
The spec's defaults Q1–Q9 are marked `(assumed - pending review)`. None contradicts an approved source in the code reviewed. The approver confirms them by approving.

| Q | Default applied | Where the code applies it |
|---|---|---|
| Q1 | Log restricted reads, ring-fenced-scope reads and opened opinion fields | `loggedReadOf`; not applied to search (Blocking 4) |
| Q2 | Only an S&E lead changes scope or sensitivity | `scope-change.ts` (unit only; route not built) |
| Q4 | Engager edits and exports only their own records | `role-rights.ts` `own` grants |
| Q6 | Fail closed on unusable settings | `access-controlled-records.ts:192`; `access-settings-routes.ts:113` |
| Q7 | Counts over visible records only | export and list; search total (Worth fixing) |
| Q8 | Log reads are logged | not built (T089) |
| Q9 | No administrator self-grant | `settings-change.ts`, tested in `access-fail-closed-and-repair` |

## Checked and found sound
- **Checks (Observed this session):**
  - `npm run build`: "foundation: all placeholders build-accepted".
  - `npm run lint`: no errors printed.
  - `check_residency.py`: passed, 0 region problems.
  - `check_graph_scopes.py`: passed, 0 problems.
  - `check_traceability.py --feature 006 --stage implement`: failed on BRU-003, FS-ACC-06, FS-ACC-07, FS-ACC-08, FS-RPT-05 and NFR-RF-05, as the pack states.
- **`packages/access-model`: pure, plain data, and fail closed.**
  - `canSee` refuses a record with no scope or no level.
  - The composite scope needs both team scopes, each cleared.
  - `decideAction` keeps the fixed order: no role, then visibility, then own draft, then the rights table. It never branches on a role name.
  - `ROLE_RIGHTS` gives the administrator, reviewer and support administrator no business right (D5).
- **The decision uses the verified token only.** `AccessCaller` carries the token's object id and groups. Routes with no body refuse one, and the query string is refused (`server.ts`). `access-injection.test.ts` passes, apart from the T045 counter.
- **The access log.**
  - The service identity writes it, append only.
  - Ids are made by the BFF.
  - Table and id values are reduced to their length when malformed (AM-15).
  - Fields are copied one by one (BE-20).
  - The held queue is capped at 50 and holds general reads only (`isGeneralReply`).
  - A change is not sent to the store when its entry cannot be written.
  - `access-log-integrity` gives 58 of 59.
- **Masking.** Hidden fields are set to null on read, list, changes and export, and a filter on a hidden field is refused. `access-hidden-fields` passes.
- **Events.** They go through F-008's builder via `enqueueSecurityEvent`. Builder refusals are rethrown, and an unreachable outbox is a diagnostic only. The `access_repair` alert rule matches `action=repair_restore` and `action=repair_map_group` on `admin.action`.
- **Background service.** Job actions are decided by `decideAction` on a hub-wide general configuration target. Unusable settings are refused, and refusals are logged with `door=background-service`.
- **Store-side guard.** A plain update cannot change scope or sensitivity: the mock's RS-13 refuses it (`mocks/record-store/record-rules.ts:92`).
- **Policy.** No secret, no browser code, no Graph scope, and no live connector setting in the diff. The fixtures use synthetic `0e5a1000-…-5…` ids and `test-only-token-*` strings.

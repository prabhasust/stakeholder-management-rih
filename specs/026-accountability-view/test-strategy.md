# Test strategy (D07) — F-026 Accountability view

**Ready for review.**

## Rules

- **Test first (constitution 1.6.0 P10).** Each TS row becomes a task that writes the failing test and runs it, and
  records that failing run (command and failure seen) as **Observed** evidence before the code is written. A test
  written after its code, or never seen to fail, is reported as a P10 gap, never as a pass.
- **Answer key, counted.** All data comes from the pack (2.17.0, T = 2026-12-01) and
  `data/synthetic/answer-key/accountability-answer-key.json` (FR-019), with no hand-written fixture. A test that checks
  seeded records takes its expected results from the answer key, never from values typed into the test, a made-up
  record or the generator's own rules. It counts the answer-key cases it ran and fails when that count is zero.
- **Today is T.** Door tests pass `now` = T (Canberra) to the services, as F-021's do, so the answer key's `…AtT`
  values apply.
- **Served when started.** Every door and the screen are reached through the system started by the one start command
  (`tests/helpers/started-system.ts` `startSystem`; `npm run start:local`). Every door is run by the access probe.
- **Faults.** The five modes of `mocks/shared/fault-modes.ts` (`down`, `slow` with a 10-second delay, `throttled` HTTP
  429 with `Retry-After`, `bad_data`, `duplicate`), set through the records mock's fault switch in `startSystem()`.
- **Mocks are early warning, not proof** (NFR-003, NFR-INT-11). Sandbox runs are a person's (`quickstart.md` §4).
- **Run limits.** WVR-E2E-01: full suites once, in the G5 round; related tests and the feature's own browser specs
  every round. WVR-PERF-01: quick speed checks only.

## Test list

| ID | Requirement | Level | File | What a caller observes: pass | Fails first because / fail | Data |
|---|---|---|---|---|---|---|
| TS-01 | P5, FR-017, RDC-01 to RDC-12 | contract | `tests/contract/accountability-bff-contract.test.ts` | The contract parses with its `$ref`s resolved; every operation meets RDC-01 to RDC-12; every reply of TS-02 to TS-15 validates against its schema, undeclared properties refused | No contract file is loaded by the test yet / any RDC miss or schema failure | contract |
| TS-02 | FR-017, P10 served-when-started; FR-011 | system | `tests/system/accountability-served.test.ts` | Through `startSystem()`, each of the three doors answers 200 for `engagerGeneral`, and `/accountability` is served by the web app; the served-contract check lists the F-026 contract | Route kind missing: 404 / any door not reached through the start path | answer key `views` (default) |
| TS-03 | FR-010, FR-017, SIM-MCK-16, IT-109 | system | `tests/system/access-probe-accountability.test.ts` | The probe runs `accountability-list`, `-board`, `-owners` as every seeded user: 0 records outside the user's scope or clearance | Door ids not registered / any record outside | all seeded users |
| TS-04 | FR-006, FR-010, FR-014, FR-015; Story 4 sc. 1 to 3, 5; NFR-RF-01, IT-30 | security | `tests/security/accountability-ring-fence.test.ts` | For `engagerGeneral` and `retailEngager`, `ACV-CANARY`, `ACV-RESTRICTED` (for `engagerGeneral`), `ACV-HIDDEN-ONLY`, `ACV-SOFTDEL`, `ACV-ARCHIVED` are absent from rows, cards, column totals, the list total, owner choices and applied filters; the canary phrase appears nowhere in any reply; S3 gives the same reply as a stakeholder with no items (empty, no number) | Surfaces not registered / any absent case present, any number including one | `views`, `absentCaseIds`, canary phrase |
| TS-05 | FR-002, FR-003, FR-007 (rules) | unit | `tests/unit/accountability-rules.test.ts` | For each of the 22 cases, `open`, `dueState` and `boardColumn` at T equal the answer key; a commitment due T is not overdue, T+7 is due soon, T+8 is neither (via F-021's rule); an issue with status `pending` is open; the commitment and risk paths do not call `issueIsOpen` | Module missing / any value differs | `items` |
| TS-06 | FR-001, FR-004, FR-014; Story 1 sc. 1, 2, 4, 5 | system | `tests/system/accountability-list.test.ts` | For each list view in the answer key: rows (ids, in order), owner group order, pinned sub-group of each row, `total`, and the default holding open items only, equal the answer key; no reply has a per-owner number | Door not built: 501 / any difference | `views` with `arrange=owner` |
| TS-07 | FR-005; Story 2 sc. 1 to 6 | system | `tests/system/accountability-filters.test.ts` | Each filter alone, owner with stakeholder, stakeholder with role, each `status` value, the organisation of S1 and S2, retired role `Former Liaison`: rows equal the answer key; `ACV-TWO-PEOPLE` and `ACV-TWO-ROLES` appear once; `ACV-NO-LINK` never under a stakeholder; `stakeholder` without `stakeholderKind` is 400 naming `stakeholderKind` | Filters not applied / any difference | `views` |
| TS-08 | FR-006, FR-010; Story 2 sc. 2, 7 | system | `tests/system/accountability-dropped-filters.test.ts` | A request naming S1 as `retailEngager`, a random uuid, a hidden owner and an unknown role: same status and same body except `droppedFilters`; the other filters still apply; owner choices equal the answer key and never hold `retailOwner` for a Network tester; the same request repeated after the tester's access settings change (F-006 settings door) follows the new access (P7) | Hidden and unknown answer differently / any hidden name in the reply | `refusals`, `ownerChoices` |
| TS-09 | FR-007, FR-009, FR-014; Story 3 sc. 1, 3, 4; DEC-F026-01 | system | `tests/system/accountability-board.test.ts` | Board columns and cards equal the answer key for each filter; under `all-open` the Closed column has 0 rows and total 0; under `all` it is filled; `ACV-COM-CANC` is on no column; a column of more than 25 (`COM-PAGE-*`) returns 25 rows and the right total; `arrange=column&column=<c>` returns that column's items in board order; `column` without `arrange=column` is 400 naming `column` | Door not built / any difference | `views` door `getAccountabilityBoard` |
| TS-10 | FR-008; Story 3 sc. 5 | system | `tests/system/accountability-read-only.test.ts` | POST, PUT, PATCH and DELETE to each of the three paths and to `/api/v1/accountability/{caseId}` answer 404 `not_found`, and a store snapshot before and after is identical | A route claims a write / any status other than 404, any store change | `refusals` |
| TS-11 | FR-011; Story 1 sc. 7; SC-006 | integration + e2e | `tests/integration/accountability-navigation.test.ts`, `tests/e2e/accountability-access.spec.ts` | The six roles see "Accountability" under Engagement; `admin` does not, and a direct visit shows the shell's refusal; each door answers `admin` 403 `not_allowed` | Item `built: false` / any role mismatch | `testers` |
| TS-12 | FR-012; Story 4 sc. 4, 5 | integration | `tests/integration/accountability-logging.test.ts` | For each tester, the access log holds an entry for each restricted item the view returned, matching `logged`; `ACV-RESTRICTED`'s row carries `sensitivity: restricted`; a log write failure gives 503 `log_unavailable` and no rows | Reads not through F-006 / a missing or extra entry, rows shown without the entry | `logged` |
| TS-13 | FR-013; NFR-002 | unit + lint | `apps/web/src/features/accountability/*.test.tsx`; F-050's token lint | Rows and cards show type, status, overdue and sensitivity as icon plus word; dates as "27 Nov 2026"; the word "scope" absent; no colour, size or spacing literal in the folder | Components missing / any literal, any colour-only signal | rendered answer-key rows |
| TS-14 | FR-014, FR-015, FR-016; Story 1 sc. 8 | unit + e2e | `apps/web/src/features/accountability/AccountabilityPage.test.tsx`; `tests/e2e/accountability-states.spec.ts` | Total and column headings in words; owner headings and pinned sub-headings hold no digit; the empty state is one sentence and "Clear filters", identical for "nothing exists" and "nothing visible" (S3); dropped-filter and cut-short lines as UI-07 | Words missing / a digit in an owner heading, differing empty states | `views` |
| TS-15 | FR-016, FR-017; Story 1 sc. 9; IT-121, SIM-MCK-05 | system | `tests/system/accountability-faults.test.ts` | For each door and each fault mode, the reply equals `connectorTests` (503 `unavailable` for down, slow and bad data; 429 with `Retry-After` for throttled; 200 with no item twice for duplicate); the screen shows UI-07's words and "Try again" | Faults not mapped / any other status or a duplicate row | `connectorTests` |
| TS-16 | FR-018, FR-020; SC-008 | integration | `tests/integration/accountability-pack.test.ts` | The pack holds the 22 cases (6 issues, 10 commitments, 6 risks) as listed; two builds are byte-identical; the seed matches the pack's items and counts; safety checks pass (cast people only, two simulation domains, no barred identifier, simulated marking); `npm run reconcile` passes; every agent-written title is in the writing audit and screened; the generation log shows the answer key before the items | Generator step missing / any count, hash, check or order wrong | pack, answer key, writing audit |
| TS-17 | FR-019 | integration | `tests/integration/accountability-answer-key.test.ts` | The answer key validates against `accountability-answer-key.schema.json`; every case of FR-018 has an entry; `views` covers each filter alone, the named combinations and each status; the key is not in any seed or mock fixture | Key missing / schema failure, a case missing, the key found in a seed | answer key |
| TS-18 | NFR-002; Story 3 sc. 7 | e2e | `tests/e2e/accountability-keyboard.spec.ts` | Keyboard alone reaches every filter, row, column and card with a visible focus ring; arrow keys move on the board; no drag handle; axe finds no WCAG 2.1 AA violation on S-1, S-2, S-3 | Page not built / any violation, an unreachable control | answer-key default view |
| TS-19 | FR-013, P21; Story 3 sc. 8; SC-010 | e2e (pictures) | `tests/e2e/accountability-screenshots.spec.ts` | Pictures of UI-08's screens, viewports, themes and states from the started system; the six FR-013 pictures in the G5 pack; each compared with `design/design-system.md` and each difference fixed or recorded | Page not built / a missing picture or an unrecorded difference | answer-key views |
| TS-20 | NFR-001; Story 1 sc. 10 (quick check, WVR-PERF-01) | performance | `tests/performance/playwright.accountability.config.ts`, `accountability-pages.perf.ts` | A few loads of the list and the board within 3 s, and of three filtered views (stakeholder S1, organisation of S1, role Regulator) within 5 s, in simulated mode on the Local pack; a planted 4-second store delay makes the check fail | Config missing / any load over budget; the planted delay not caught | Local pack |
| TS-21 | NFR-003 | system | `tests/system/accountability-offline.test.ts` | The F-026 suites run with network access off and no tenant setting, and pass | — / any outbound call | — |
| TS-22 | FR-008; Story 1 sc. 5, 6; Story 3 sc. 6 | unit + e2e | `AccountabilityRow.test.tsx`; `tests/e2e/accountability-open-record.spec.ts` | A commitment row and card open `/my-commitments/{id}`, a risk `/risks/{id}`; an issue is not a link while no `issues` page is registered, and becomes one when a test registers it | Links missing / an issue link to a missing page | answer-key ids |
| TS-23 | CR-F026-01 | unit | `apps/web/src/shared/records/PinnedGroups.test.tsx` | With `showCount={false}` a heading holds no digit; a group with count 0 is not drawn; F-021's commitments-list tests pass unchanged | Prop missing / a digit shown, F-021 changed | — |
| TS-24 | NFR-001, NFR-PERF-10 | system | `tests/system/accountability-store-calls.test.ts` | Store calls per door stay within data-model §8 for the default view, stakeholder S1, the organisation of S1 and role Regulator | Calls not counted / over budget | answer-key views |

Order of work: TS-01 first (P5). Then TS-16 and TS-17 (data), TS-05 (rules), TS-02, TS-03 and the door tests, then the
screen tests, then TS-19 and TS-20.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/026-accountability-view/spec.md` | G2-approved | `8278dd7878a7` |
| `.specify/memory/constitution.md` | 1.6.0 (P10 answer-key rule) | `b181f3125d7d` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/decisions/WVR-E2E-01-full-test-runs.md` | in force | `6a84320bc91a` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | approved 9 Dec 2026 | `c9a8d9e1eefe` |

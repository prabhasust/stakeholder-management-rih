# Implementation notes: F-030 One-click Briefing Pack

Labels: **Observed** = run in the job named. **Inferred** = reasoned, not run. **Not run** = not run.

## How to read this change
Status is **partial**. T018 to T020, the meetings read and every other task are built and ticked, except **T001, T036 and T040**, left unticked:
- T001 and T040: "full suite: coordinator gate suite" (owner ruling 6, pr-feedback-2). The coordinator runs all files in 8 shards with the secret scan at the next gate and checks each failing file against the base. Their other rows are written below.
- T036: `npm run probe` prints `result=incomplete`, so it does not pass (see "Checks run in this job").

Read in task order; each task is one step in `tasks.md`, with its test named on its line.

- **Server, `services/bff/src/briefings/`.** `caps.ts` (one table of limits) → `seal.ts` (sign, open, cut to fit) → section builders and `pack-build.ts` → `generate-door.ts` → `ai-lines.ts` (candidates → CON-11 call as the user → the seven checks → N1 → rows) → `ai-log-rows.ts` (rows written by F-020's log writer) → `ai-line-deps.ts` (what the pipeline is given) → `ai-line-door.ts` (confirm, edit, remove) → `ai-line-rebuild.ts`, `sealed-rebuild.ts` (review and export read the sealed lines again as the user) → `review-door.ts`, `export-door.ts`, `export/briefing-export-content.ts` → `meetings-door.ts` (uses only the body-free calendar read) → `pack-view.ts`.
- **Web, `apps/web/src/features/briefings/`.** `briefing-registrations.tsx` → `BriefingScreens.tsx` → `BriefingsPage.tsx`, `PackPage.tsx` → `FilterForm.tsx`, `PackDocument.tsx`, `SidePanel.tsx`, `PreviewDialog.tsx`. `api/briefing-client.ts` is the only code that calls the backend; `hooks/useBriefingPack.ts` holds the pack in memory; `hooks/keep-ai-words.ts` keeps the AI wording the page already holds. Shared parts: `shared/theme-components/{DocSectionNav,CitationLink,AiDraftRow}.tsx`. Wiring: `Shell.tsx`, `App.tsx` (`BriefingSessionProvider`), `navigation-catalogue.ts`, `QuickLinkRow.tsx` (`recordKind`).
- **Record store and calendar.** `mocks/record-store/ai-suggestion-log-rule.ts` (RS-28a for the briefing targets, CR-F030-04); `connectors/outlook-calendar/` (the body-free read, CR-F017-BRIEF).
- **Why the service decides "Reviewed" through a seal.** Nothing of a pack is stored, so the signed seal is the only record that a person saw these lines; review and export re-read as the user and keep only the lines the seal holds. **Why the caps are one table:** `caps.ts` is read by the builder, the seal and the doors, so a limit changes in one place. **Why `restricted` marking and `isNoMoreRestricted` were added:** a pack can draw on a restricted record, and the file must carry that level (F-027, F-006 CRs).
- **Files outside `briefings/` that changed:** `api/problem.ts` (six new problem kinds), `server.ts` (the briefing routes, a `file` reply, `too_large`), `reports/export-content.ts`, `reports/pdf/`, `mocks/ring-fence-probe/door-registry.ts`, `mocks/assistant/*`, `connectors/assistant/*`, and tests that list problem kinds or surfaces.
- **Still red on purpose:** nothing. `tests/contract/briefing-served.test.ts` passes now that every route exists.

## Wording notes and change requests
- **CR-F030-FR012 (spec wording note, owner ruling 1, DEC-F030-03 option A).** FR-012's words "written as the signed-in user under their create right" are read as "attributed to the signed-in user and written after their create right is checked". The row is written by F-020's existing log writer (the listed create-only service identity). `spec.md` text changes only at the next spec revision. CR-F030-04 (RS-28a gains the briefing targets) and ADR-F030-04 are approved on that basis. No user-token write to `srih_aisuggestion`; no OI-11 schema change. The N1 rule on the row's sources stays.
- **CR-F017-BRIEF (owner ruling 2, OI-F030-MEETING-BODY option B).** F-017's calendar connector gains a body-free event read (no `body` or `bodyPreview` selected), used only by the briefing meetings door. Capture and every other caller keep the current read; F-017's tests stay green. Also recorded in `connectors/outlook-calendar/SPEC.md` ("As built").
- **ASSUMPTION (N1, meeting pack):** the N1 target for a meeting pack is the first invitee.
- **Deviation to flag (contract gap).** The seal holds ids and digests, never wording, so an action or review reply cannot carry AI text from the seal. Built as placeholder-and-merge: the reply names the line, and the web hook `keep-ai-words.ts` keeps the words it already holds. `contracts/briefing-bff.openapi.yaml` is not changed. **Open for the owner:** accept this, or amend the contract.
- **`MSG-AI-UNAVAILABLE`** now says the pack is from records and AI can be tried again later (a real assistant fault). This differs from the interim wording of the earlier rounds; web and BFF texts and the `pack-states` test match. For a person at G5 against `contracts/briefing-page-ui.md` §4.
- **Reviewer note (test order, T018 to T020).** The new AI suites were written first, but a failing-first run was not kept for each. The N1 rule was checked by a mutation (rule removed, test failed, reverted). A person should weigh this at G5.
- **Reviewer note (test order, T030 to T033).** The pages were written before their component tests, so the 27 component tests were not seen failing. They found three page defects, fixed.
- **Reviewer note (F-006 Problem contract).** Left as it is. F-030 checks its six new kinds against its own contract (`tests/unit/outcome-unknown-problem.test.ts`). For the owner at G5.

## Base values (T001, Observed)
- `packVersion` in `data/synthetic/config/pack.json`: `2.30.0` at the base (last change commit `08958894`, F-015). No other feature has taken `2.31.0`, so F-030 uses `2.31.0`; 25 seed files (24 `sys-NNN` plus `sys-001-changes.json`).
- F-018 calendar switch: `CALENDAR_MATCHING_SWITCHED_ON = false` in `services/bff/src/capture/calendar-matching-switch.ts` (ships off). F-022: no `specs/022-*` folder.
- DEC-F030-03: decided by the owner, option A (above). DEC-F030-19: caps stay as the interim, every cut said in words (open for the owner). DEC-F030-04: the FR-030 Engager export minimum is met through Fiona's `relationship_owner` right, which is not Engager coverage.

### Test users
| Name | Persona key | `hubUserId` | Status |
|---|---|---|---|
| Approver (sixth user, T021 and T030) | `approver` (first of two) | `0e5a1000-0000-5000-8000-45edfd1e94a5` (alias `SEED-USER-005`) | Observed |
| Approver (second, not used) | `approver` | `0e5a1000-0000-5000-8000-117c13b77750` | Observed |
| Fiona, Satoshi, Asha, Thuy, Yumi | the data-model §13 keys map to ids in `data/synthetic/config/briefing-plan.json` (`users`) | in the plan file | Observed (T010) |
| Calendar owners | `calendarUsers` in the plan: opted-in `EVO-007`, not-opted-in `EVO-006` | in the plan file | Observed (T010) |

### Base commands (T001)
| Command | Result |
|---|---|
| `npm run build`, `lint`, `validate`, `reconcile` | ✔ |
| `npm run type-check` | ✔ (after base fix `3c8af098`) |
| `npm run generate` | ✔ (`srih-local-pack 2.30.0`, 4,034 records) |
| `npm run probe` | ran; `result=incomplete` (recordDoors, assistantDoor not tested) |
| `npm test` | full suite: coordinator gate suite. Earlier shard run (Observed, round 1): 83 failing files, none an F-030 test; none run on the base, so "not caused by F-030" is Inferred. |

## First failing run
| Task | Test | Failing run |
|---|---|---|
| T002 | T-CTR-02 | The checker is run on a copy of the OpenAPI file with one property planted without `x-data-class`. It reports `specs/030-one-click-briefing-pack/contracts/briefing-bff.openapi.yaml: components.schemas.SealOnly.properties.plantedWithoutClass`, the only finding. The shipped file passes. |
| T003 | T-CTR-03 (a) to (c) | `npx vitest run tests/contract/briefing-port.test.ts`: 14 failed of 14. |
| T003 | T-START-01 | `npx vitest run tests/contract/briefing-served.test.ts`: 7 failed, 1 passed of 8 (routes did not exist). |
| T005 | T-MODE-02, T-SEAL-02, N1 unit cases | `npx vitest run tests/unit/briefings`: 17 failed, 2 passed of 19. |
| T007 | T-SEAL-01 to T-SEAL-05 | `seal.test.ts` and `briefing-seal.test.ts` both failed to load (no `seal.ts`, `caps.ts`). |
| T009 | T-PACK-01 to T-PACK-04 | counts 14 failed of 14; seeds 12 failed, 4 passed; isolation 2 failed, 7 passed (the passes check things already true). |
| T012 | T-GEN-01 to T-GEN-07, T-HIST-01, T-FENCE-01 to -04, T-ACC-01, T-TRACE-01, T-REV-03, T-GATE-01, T-SPEED-01 | the six files before any route existed: 11 failed, 3 passed, 15 skipped of 29. |
| T018 to T020 | AI lines, log rows, faults | no failing-first run kept (see the reviewer note above); N1 mutation seen failing. |
| CR-F017-BRIEF | selected fields, no body text | no failing-first run kept for the body-free read; the new tests assert the request selects no `body` or `bodyPreview` and that mock body text reaches no reply, log line or access log. |

Spectral (`npx spectral lint`) and `gitleaks`: **not run** (not installed here); T035 hands both to a person for G5.

## Plan documents updated (a person re-approves G3 for them at G5)
- T035 to T039: `docs/architecture/architecture.md` (§31, E12-6 lines, the meetings and AI-line flows), `specs/030-one-click-briefing-pack/{sandbox-handoff,run-book,quickstart,release-notes,nfr-verification-plan}.md`, `specs/017-outlook-mail-and-calendar/contracts/outlook-calendar-graph.openapi.yaml` and `connectors/outlook-calendar/SPEC.md` (CR-F017-BRIEF). `package.json` gained `test:e2e:shots-briefing`.
- T004 (CR-F030-01, owner F-019, additive): `contracts/assistant-briefing-lines.schema.json` (new), `assistant-copilot-studio.openapi.yaml` (1.3.0), `assistant-port.md` (1.4.0), `assistant-seed.schema.json`, `connector-specification.md`, `mock-specification.md`; code `connectors/assistant/port.ts`, `assistant-connector.ts`.
- T006 (CR-F030-02, -03, -06, additive): F-006 `packages/access-model/visibility.ts` (`isNoMoreRestricted`); F-019 `services/bff/src/assistant/ai-enabled-fields.ts` (`briefing-pack.body`); F-027 `services/bff/src/reports/export-content.ts` (`restricted` marking).
- T011: `specs/003-…/mock-seed.schema.json` and `specs/020-…/ai-capture-seed.schema.json` gain optional `briefingLines`; the pack version literal moved to 2.31.0 in the places F-015's bump touched. **A person must write** `governance/approvals/004-sign-in-with-entra/directory-review-GEN-034.yaml` and `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R24.yaml` (human-owned).

## Not built and handed on
- The message guard (FS-R2-21) and outbound AI drafting (FS-R2-15): Release 2. `check_traceability.py` lists both as "without tests" for that reason only.
- A saved pack (FR-019, OI-12); documents as sources (OI-F030-03).
- The issue page and its **Open source** links: F-022. Pages for interactions, commitments and risks: F-016, F-021, F-023 (until then "No page yet").
- NFR-AI-07: F-036. NFR-AI-09: F-034. NFR-AI-11 and -12: a person at G7. FS-ACC-10: F-009. The tagged PDF: before G7.
- Not met: Story 5 scenario 6(b) (G02-B, DEC-F030-04); the edge case "A very long pack" (DEC-F030-19, caps interim).
- Nothing is set live and no tenant is signed in to (NFR-INT-02).

## Blocked tasks
None.

## Decisions taken by default
- ASSUMPTION (T010): generator `.ts` files sit in `data/synthetic/` beside `activity-*.ts`; only `briefing-plan.json` is in `config/`. Row numbers start at 30001 (F-034 uses 20001 to 20015). The opted-in calendar owner is `EVO-007`, the not-opted-in one `EVO-006`; Asha's `calendarOptIn` follows the seeded file (true). The key reads time frames as 42, 91, 182, 365 and 730 days, applies the 500-link read cap in row order after visibility, and allows `export` only with create and export grants and a visible subject.
- ASSUMPTION (T011): earlier-feature tests that count rows were adjusted in the way earlier bumps did (`tests/support/register-pack.ts` leaves F-030's rows out, and the listed pack tests set them aside); `seeds-before.json` re-recorded; the reports seed is compared by the record each row follows. F-030's items sit just before F-015's role lens items in `pack.items`.
- ASSUMPTION (T003): the candidate-source request limit is **400** and the citation limit per line **10**, as the contract files say (T003's text says 500; `connector-and-mock-changes.md` §6 says 20). A person should correct those texts at G5. The schema cannot say "a cited source is one of the candidates"; that is tested in the mock and the BFF.
- ASSUMPTION (T008): `sealPack` cuts one line at a time from the section with the most lines (the later on a tie), counts each in `notShown`, and signs again; `unavailable` if nothing fits. The signature covers `"v1." + base64url(payload)`.
- ASSUMPTION (T012): the key's key-contact sources take the **newest** link of each role; dates in the key are in T terms and shifted like the records mock.
- ASSUMPTION (T013): the issue chooser shows the 50 newest issues the user may open. Review and export answer `409 seal_not_valid` for a bad seal and `403 seal_not_yours` for another user's.
- ASSUMPTION (T016): the assistant mock maps the token's user to the seed's `userAlias` through `briefing-plan.json`; anyone else gets no entry (fail closed).
- ASSUMPTION (T023): the file leaves the door as a `file` outcome; the export writes one log entry (action export, door `briefing-export`) and no read entry. In review and export a line the seal does not hold is left out and counted in `notShown`; a line no longer built is `lines-dropped-access`; changed wording is `lines-changed` (`position-changed` in Approved positions). A reviewed pack reviewed again keeps its first reviewer and date.
- ASSUMPTION (T027): a meeting pack whose invitees match nobody has a placeholder subject source (the caller's own id, scope `network`, level `general`); only ids reach the seal. The meetings list calls F-018's `currentDecision`, which may write one "off" row for a user with no opt-in (F-018's rule). `some-invitees-not-covered` is set when the event has more addresses than people rebuilt from the seal.
- FIX: `recordsSeed()` and `linkRows()` in the test support are cached, so `interaction-pack-items.test.ts` runs in about 4 s, not 80 s.
- NOTE: the 15 `apps/web/src/**/*-types.ts` files regenerated by `npm run generate:api-types` (one line each, `privacy_sign_off_required`) are base drift, outside F-030. They go in their own commit "chore(base): regenerate api types for privacy_sign_off_required", not in a task commit.

## PR feedback round 2: current state (2026-12-16 / 17)

### What was built
- **T018 to T020** (see CR-F030-FR012 above). Row id is a v5 uuid over packId, lineId, action, sequence; rows are never updated. Tests: `tests/unit/briefings/ai-lines.test.ts`, `tests/integration/briefing-ai-lines.test.ts`, `briefing-ai-faults.test.ts`, `tests/security/briefing-ai-log.test.ts`. T-AI-02 (a denied source) is covered at unit level only, because an integration test cannot make a candidate become denied.
- **Meetings.** The constant-off switch (`meeting-subject-switch.ts`) and the test-only start option are removed. F-018's switch and the user's opt-in must both be on for any calendar call; a real and a missing event give the same 404. Tests: `tests/integration/briefing-meetings.test.ts`, `tests/security/briefing-meetings.test.ts`, `tests/integration/outlook-calendar-read.test.ts`. `briefing-ai-interim.test.ts` is deleted (the interim gate is gone).
- **Lazy loading.** The AI-line and meeting code load lazily; the guard stays at 180,000.

### Checks run in this job (Observed)
- `npm run build`, `npm run lint` (token-use 0 findings), `npm run type-check`: pass.
- `npx vitest run briefing outlook-calendar bundle-size ai-suggestion --maxWorkers=3`: 49 files, **423 tests**; the first run had one failure, `pack-states.test.tsx` "fr_031 Preview" (the preview now holds one "AI draft" label per AI line as well as the status line, so `getByText` found several). The test now uses `getAllByText`; the file then passed (14 of 14). This run includes the F-030 files, F-017's calendar connector and read tests, the record-store AI log tests, `briefing-speed` and `briefing-offline`.
- **Bundle (`bundle-size.test.ts`, run explicitly):** first load **179,878** bytes gzip against 180,000 (122 left); both tests pass.
- **T034 (one pass, no load run):** the speed test passed over the seven record subjects (budget 120,000 ms) and the offline test passed with every connection to another host refused. Meeting, review and export routes are not timed: a gap for G5 (NFR-PERF-06 is [Proposed]; no real-timing claim).
- `check_residency.py`: pass (0 region problems, 12 unrecorded locations). `check_graph_scopes.py`: pass (0 problems).
- **T036:** `npm run probe` prints `result=incomplete` (recordDoors, assistantDoor not tested; webhookDoor not run), so T036 is **unticked**. Stand-in, not a pass: `tests/system/access-probe-records.test.ts` (every record door as every seeded user, with the briefing doors) passed 4 of 4 earlier in this feature's round 2 job, not re-run now.
- **Threat-model rows to tests:** S-30-01, -02, -17 `briefing-seal`, `seal.test.ts`; S-30-03, -04, -16 `briefing-review`, `briefing-fence`; S-30-05, -10, -11, -15 `briefing-export`; S-30-06 `briefing-fence`, `briefing-generate`, `briefing-history`; S-30-07, -08, -09, A-30-01, -02, -05 `ai-lines.test.ts`, `briefing-ai-lines`, `briefing-ai-faults`, `briefing-ai-log`; S-30-12, A-30-03 `pack-text-only.test.tsx` and the browser spec; S-30-13 `briefing-limits`; S-30-14, P-30-05 `briefing-meetings`; P-30-01, -02 `briefing-generate`, `briefing-fence`; P-30-04 `briefing-export`; C-30-01, -02, A-30-04, -06 `briefing-assistant-mock`, `briefing-port`; C-30-03 `sandbox-handoff.md`.
- **Failures not caused by a F-030 file, not run on the base:** `tests/contract/local-pack.test.ts` (`dateOffsetDays: above 0` on four items; fails on committed data, Inferred); `tests/contract/record-store-interactions.test.ts` two fault-mode cases time out at 30 s, also alone (cause not found; Inferred unrelated); `tests/unit/activity-no-literals.test.ts` (`feed.css`, last changed by base commit `4d6d1dfb`).
- **Browser (Observed, earlier in round 2):** `briefing-pack` and `briefing-a11y`: 26 passed. The smoke set and the picture run: **not run** this job.
- **Not run:** `npm test` in full and `npm run test:e2e` in full (ruling 6: coordinator gate suite); `npx vitest run --changed main` (killed by the environment in earlier rounds); `gitleaks` and Spectral (not installed; for a person or CI).
- T039: documents were updated for the AI lines and the meetings read; the quickstart's UI scenarios were stood in for by the browser specs (**Inferred**), not walked by hand.

### Commits and shared files
- **No commits were made.** Ruling 9 asks for one commit per task and a separate types commit; `prompts/apply-feedback.md` says not to commit, and I followed it. The driver or a person makes the per-task commits (message `T### [FR-###] summary`) and the separate types commit.
- `test-results/`: seven tracked files were deleted by test runs; they are restored to their committed state in this job. No run output is added.
- Test values: no test or synthetic file holds a credential-like value (seal key fixture `Buffer.alloc(32, 1)`; fake tokens are obvious).
- Shared code outside F-030 (`lazy-*-client.ts`, `activity-session.tsx`, `apply-tokens.ts`, `App.tsx`) and its owners: listed in `review/impact.md` and in the G5 pack, for those owners to accept at merge.

## Implement re-run (2026-12-16)
- Progress: T001, T036 and T040 re-checked and left unticked. No code changed. `tasks.md` was not edited by this run.
- Observed: `npm run build`, `lint` and `type-check` pass. `npx vitest run briefing outlook-calendar bundle-size ai-suggestion --maxWorkers=3`: 49 files, 423 tests pass. `check_residency.py` and `check_graph_scopes.py` pass.
- T036: `npm run probe` still prints `result=incomplete` (recordDoors and assistantDoor `not-tested`, webhookDoor `not-run`; document, outlook and public-source doors pass). The cause is outside F-030's files, so the task stays open.
- T001 and T040 need the full `npm test` and `npm run test:e2e`. WVR-E2E-01 leaves those to the coordinator gate suite, so they were not run.
- `check_traceability.py --feature 030 --stage implement` fails only for FS-R2-15 and FS-R2-21. Both are Release 2 and out of scope by design (spec.md traceability table).
- Gate check: G3 is STALE for `quickstart.md` and G4 is STALE for `tasks.md`. These are the stale cases AGENTS.md allows; a person re-approves them at G5.

## Implement re-run 2 (2026-12-16, Observed)
- Progress: T001, T036 and T040 re-checked, left unticked. No code changed. `tasks.md` not edited by this run (its existing edits are the owner-ruling changes that unblock T018 to T020; they are the reason G4 is STALE).
- `npm run build`, `lint`, `type-check` pass. `npx vitest run briefing outlook-calendar bundle-size ai-suggestion --maxWorkers=3`: 49 files, 423 tests pass. `check_residency.py` and `check_graph_scopes.py` pass.
- `npm run probe`: `result=incomplete` (recordDoors and assistantDoor `not-tested`, webhookDoor `not-run`); T036 stays open.
- `check_traceability.py --feature 030 --stage implement`: fails only for FS-R2-15 and FS-R2-21 (Release 2, out of scope by design).
- Not run: full `npm test`, `npm run test:e2e` (coordinator gate suite, WVR-E2E-01), `gitleaks`, Spectral (not installed).

## PR feedback round 3 (2026-12-17)

### What changed and why
- **Ruling 1, earlier features unchanged.** The 31 earlier files failed because F-030's briefing rows (`PACK-<TABLE>-3nnnn`, among them the volume person's 200 risks, 200 commitments and 400 interactions) were loaded into every started records mock, so earlier lists, feeds, exports, totals and answer keys saw them. The rows stay in the pack and in `seeds/sys-006.json`; the records mock now leaves them out of a run unless it is told to keep them (`briefingRows` option, `mocks/record-store/server.ts`, off by default). On: the local system (`SRIH_BRIEFING_ROWS` not `off`, `scripts/local-system/system-definition.ts`), the standalone start (`scripts/start-local.ts`) and `startSystem` in a test file whose path holds "briefing" (`tests/helpers/started-system.ts`, or `briefingRows: true`). No earlier test, expectation, answer key or store-call budget was edited. This is a change to the record-store mock (F-005/F-020's) and to a shared test helper: listed for the owners.
- **Ruling 1, `local-pack.test.ts`: NOT fixed; needs the owner (Reviewer note).** The four calendar events (`BRF-CAL-01` to `-04`, 3 to 5 days after T) have `dateOffsetDays` +3 to +5. The F-048 pack schema (`specs/048-local-data-pack-at/contracts/local-pack.schema.json`, `dateOffsetDays` maximum 0) refuses that, and spec FR-030 and US2 scenario 3 fix "3 days after T". I tried day offset 0 with the days in `startOffsetMinutes`: it passes the pack schema but breaks the F-017 calendar seed schema (`startOffsetMinutes` maximum 1439), so `outlook-seeds` and `seed-routing` failed, and I reverted it. Both schemas are earlier features' approved contracts; spec and schema conflict (A4 rule 4), so I did not choose. Options for the owner: (a) raise the pack schema's `dateOffsetDays` maximum (a change to F-048's contract), (b) put the meetings at T or earlier and change the spec's "3 days after T", (c) allow a larger `startOffsetMinutes` in F-017's calendar seed schema. Recommended: (a), the smallest and the only one that keeps the spec and the 14-day upcoming window. Until then `tests/contract/local-pack.test.ts` fails with four `dateOffsetDays: above 0` errors (the same as in round 2; the file passes on the base).
- **Ruling 2, role lens.** The six briefing read doors carry `x-srih-role-lens` in `contracts/briefing-bff.openapi.yaml`, with a reason each. For the owner to confirm: `generateBriefing` and `exportBriefing` and `listBriefingIssues` are `not-a-list` (one pack, one file, a pick list; the pack has its own roles filter `roleIds`, so F-015's lens is not applied), and `actOnAiLine`, `markBriefingReviewed` and `listBriefingMeetings` are `no-six-type-records`. The behaviour is unchanged. `role-lens-coverage`, `role-lens-answer-key`, `role-lens-earlier-filters` and `role-lens-lists` pass.
- **Ruling 3, reminder job.** `commitment-served` now passes with no change to a job. Its run was active only because the same started system held F-030's rows; no F-030 job, schedule or setup starts a run (Inferred from the pass and from reading `services/bff/src/server.ts`, which adds none).
- **Ruling 4, secret scan.** `tests/security/briefing-meetings.test.ts`: the made-up event id is now `test-event-not-real`. gitleaks was not run here (not permitted in this job).
- **Ruling 5, first load.** Measured after the merge: **178,067** bytes gzip against 180,000 (1,933 left). The limit is not raised.
- **Ruling 6.** `test-results/` is in its committed state (no change in `git status`). The comment in `tests/integration/briefing-history.test.ts` (and one in `briefing-generate.test.ts`) no longer names the missing `briefing-history-causes.test.ts`; the causes are in `briefing-ai-faults.test.ts`. T-AI-02's alert path (SYS-011) is tested at unit level only (`tests/unit/briefings/ai-lines.test.ts`); no route test proves it end to end (said in the G5 pack).
- **Ruling 8, commits.** None made. For the close-out: one commit per task, message `T### [FR-###] summary`, and a separate commit for the generated types. This round's changes belong to a "PR feedback 3" commit.

### Observed results (this job)
- `npm run build`, `lint`, `type-check`, `check_residency.py`, `check_graph_scopes.py`: pass.
- `npx vitest run briefing record-store-archive commitment-served role-lens-coverage`: all pass. `record-store-archive` was fixed by the mock change.
- The 31 files of ruling 7 together (first run after the mock change): 29 passed; `local-pack` still fails (above) and `record-store-archive` was fixed.
- `tests/contract/record-store-interactions.test.ts` read the seed through `tests/support/register-store-harness.ts`, which listed the briefing rows the mock no longer holds; `seedRowsOf` now leaves them out. Its two `applyChangeSet associate and disassociate` fault cases (`bad data`, `duplicate`) still time out at 30 s, also alone; that was already so in round 2 and I did not find the cause (not compared with the base). `access-answer-key` hit its 5 s limit once under load and passes alone.

### Results block for ruling 7 (Observed, this job)
- **Each of the 31 files alone** (`--no-file-parallelism`, one file at a time, run before the calendar-offset attempt was reverted): 30 of 31 files pass; `local-pack` was then passing only because of the offset change that I reverted (see ruling 1), so it fails again.
- **All 31 together, with the seven slow files** (`access-canary-sweep`, `access-probe-accountability`, `reports-live-recheck`, `reports-ring-fence`, `reports-drill`, `reports-figures`, `reports-role-filter`): 36 of 38 files passed. Two failed: `relationship-access-log` (2 tests; passes alone and in the later run, so load, not data) and `reports-figures` (7 tests; real, below).
- **`reports-figures` was F-030's too.** F-027's reports seed and answer key were derived from the whole records seed, so they counted the briefing rows (85 high risks where F-027's figures are 4). `data/synthetic/generate-pack.ts` now derives the reports seed and key from the records seed without the briefing rows. `npm run generate` was re-run; the files that changed are `seeds/sys-008.json` and `answer-key/reports-answer-key.json` only.
- After that: the seven slow files, `relationship-access-log`, `reports-export`, `reports-log`, `tests/unit/briefings` and `briefing-contracts`: 26 files, 208 tests, all pass.
- `tests/fixtures/briefing-web/replies.json` is rewritten by the web tests (new ids and dates each run); it was put back to its committed content after the last run, so no run output is added.
- Not run: full `npm test`, `npm run test:e2e`, the browser smoke set, gitleaks, Spectral. The seven slow files were not compared with a base checkout (none here); they pass on this branch. The records and reports seed change was not re-checked by the full `briefing` pattern after the reports change (only `tests/unit/briefings` and `briefing-contracts`).

### Files changed this round
`mocks/record-store/server.ts`, `mocks/record-store/briefing-rows.ts` (new), `scripts/local-system/system-definition.ts`, `scripts/start-local.ts`, `tests/helpers/started-system.ts`, `tests/support/register-store-harness.ts`, `data/synthetic/briefing-items.ts` (a comment only), `data/synthetic/generate-pack.ts` and the regenerated files above, `contracts/briefing-bff.openapi.yaml`, `tests/security/briefing-meetings.test.ts`, `tests/integration/briefing-history.test.ts`, `tests/integration/briefing-generate.test.ts`.

How to read this round: start at `mocks/record-store/server.ts` (the `briefingRows` option), then `tests/helpers/started-system.ts` (`isBriefingTestFile`), then the `generate-pack.ts` change.

## Implement re-run 3 (2026-12-17, Observed)
- Progress: T001, T036 and T040 re-checked, left unticked. No code changed this run. `tasks.md` not edited.
- Gate check: G3 STALE (`quickstart.md`, `contracts/briefing-bff.openapi.yaml`) and G4 STALE (`tasks.md`): the stale cases AGENTS.md allows; a person re-approves them at G5.
- `npm run build`, `lint`, `type-check` pass. `check_residency.py` (0 region problems, 12 unrecorded) and `check_graph_scopes.py` (0 problems) pass.
- `npx vitest run briefing bundle-size role-lens local-pack --maxWorkers=3`: 68 files, 66 pass, 2 fail:
  - `tests/contract/local-pack.test.ts`: the known `dateOffsetDays: above 0` conflict (see round 3 note; owner decision needed, options a, b, c there).
  - `tests/system/role-lens-call-budget.test.ts` (`nfr_001 ... confirmInteraction`): 13 store calls against a budget of 10; fails alone too. F-030 changed no file under `services/`, `packages/` or `mocks/` other than briefing paths and the record-store mock option against the base, so the count is not from F-030 service code. I did not compare it with a base checkout (none here) and did not raise the budget (ruling 1). **Not attributed**: for the coordinator to run on the base.
- `npm run probe`: `result=incomplete` (recordDoors, assistantDoor `not-tested`; webhookDoor `not-run`; document, outlook and public-source doors pass; pack 2.35.0). T036 stays open.
- `tests/fixtures/briefing-web/replies.json` is rewritten by the web tests and shows as modified; the restore command needed approval and was not run. A person restores it (`git checkout -- tests/fixtures/briefing-web/replies.json`) before commit.
- Not run: full `npm test`, `npm run test:e2e`, the browser smoke set (coordinator gate suite, WVR-E2E-01), `gitleaks`, Spectral (not installed).

## Fix-failures attempt (2026-12-17, Observed)
- `.sdd-verify/verify.log` is a full `vitest run` with no summary line (about 114 failing tests, many 5 s timeouts under full-suite load, in earlier features' files). Not re-run in full (WVR-E2E-01).
- Re-ran alone, `--no-file-parallelism`: `local-pack`, `role-lens-call-budget`, `record-store-interactions`. Four tests still fail, all already recorded above and needing a person:
  - `local-pack.test.ts`: pack schema `dateOffsetDays` max 0 against spec FR-030 (+3 to +5). Options a, b, c in the round 3 note.
  - `role-lens-call-budget.test.ts`: confirmInteraction 13 calls against a budget of 10; not attributed to F-030, needs a run on the base.
  - `record-store-interactions.test.ts`: two `sim_mck_05` fault cases time out at 30 s; cause not found, not compared with the base.
- No code or test changed. Each fix needs a design decision (earlier features' contract or budget).

## PR feedback round 4 (2026-12-18, Observed unless marked)

Supersedes round 3 ruling 1 (the `briefingRows` switch is gone).

### What changed
- **Ruling 1.** Removed the `briefingRows` option and `mocks/record-store/briefing-rows.ts`; `started-system.ts`, `system-definition.ts`, `start-local.ts` and `register-store-harness.ts` no longer special-case F-030's rows. They are in every run.
- **DEC-F031-PACK-01.** `data/synthetic/generate-pack.ts` no longer strips briefing rows from the reports seed/key. Earlier keys keep their earlier ids: reports seed rows and writing-audit run numbers count F-030 rows on their own from 30001; reports filter cases are chosen from earlier records only; the risk key lists F-030's risks and links. F-030's own volume data changed so earlier boards and registers list earlier rows first: volume commitments are due 600+ days after T, volume risks are rated 1x1, volume links use the Owner role. `npm run generate` re-run.
- **Guard.** `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts` compares every earlier answer key and the reports seed with a gzip copy of its base in `tests/fixtures/base-keys/`. It allows only F-030 ids added, numbers that changed, hashes and the pack version. All 30 tests pass. **Reviewer note:** one allowance is mine, not the ruling's: a list capped at a fixed length (a 25-row board column) may lose earlier rows from its end when F-030 rows join it. Owner to accept or refuse.
- No earlier test was edited.

### Results (this job)
- Pass alone: guard, `access-ring-fencing-pack`, `activity-ring-fence`, `interaction-canary-sweep`.
- `risk-ring-fence`: 5 of 6 pass; `fs_acc_03` times out at 5 s (about 5.0 to 5.2 s; the page of risks is larger now). Not a leak.
- `access-canary-sweep`: the sweep test hit its 600 s limit (about 25 s per user over 44 users). Not a leak found; speed needs an owner decision.
- `reports-export-ring-fence`: did not finish in 500 s alone.
- **Not run:** `access-probe-accountability`, `reports-ring-fence`, `reports-live-recheck`, `record-store-interactions`, the other 31 files of round 3 with all rows present, and all of them together. Other earlier keys (commitment, relationship, activity, role lens) may need F-030's records added as the risk key did; unchecked.
- `local-pack.test.ts` left red (ruling 3, OI-F030-LOCAL-PACK): `BRF-CAL-01` to `-04` have `dateOffsetDays` +3 to +5; F-048's schema allows at most 0.
- build, lint, type check, scan: not run this round.

## PR feedback round 4, continued run (2026-12-18, Observed)
- Gate check: G3 STALE (`quickstart.md`, `contracts/briefing-bff.openapi.yaml`) and G4 STALE (`tasks.md`): the stale cases AGENTS.md allows; a person re-approves at G5.
- Ran `access-probe-accountability` and `reports-ring-fence` one after the other (`--no-file-parallelism`). The command hit the 30-minute background limit and was stopped, with no result for either file. I did not restart it.
- Not run this job: `reports-live-recheck`, `reports-export-ring-fence` (did not finish in 500 s in the earlier run), `access-canary-sweep` (hit its 600 s limit earlier), all nine files together, build, lint, type check, scan.
- So ruling 2 is **not met**: only `access-ring-fencing-pack`, `activity-ring-fence`, `interaction-canary-sweep` (pass) and `risk-ring-fence` (5 of 6; `fs_acc_03` 5 s timeout) have results. No leak was found, but the sweeps that did not finish are not evidence either way.
- Likely cause of the slowness, **Inferred**: F-030's volume records make every earlier sweep slower (about 25 s per user over 44 users in `access-canary-sweep`). Needs an owner decision on sweep time limits or on the volume of F-030's records; I did not change a test or a limit.
- Ruling 4: `test-results/` and `tests/fixtures/briefing-web/replies.json` show no change in `git status`.
- Ruling 3: `local-pack` stays red (OI-F030-LOCAL-PACK).

## Fix-failures attempt 2 (2026-12-18, Observed)
- `.sdd-verify/verify.log` is a full-suite log (about 114 failing tests, no summary line). Most failures are 5 s timeouts under full-suite load. The log reflects the tree before the round 4 changes were finished, so I did not trust it as current.
- Re-ran alone: `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts` (passes: earlier keys fr_027 / fr_032 cases are covered by it), `tests/unit/framework-answer-key.test.ts`, `tests/unit/framework-pack-items.test.ts`: 100 of 102 pass.
- The two failures are 5 s timeouts, not wrong answers: `fr_040 visible: SEED-USER-001 ...` and `fr_041 is the current pack version` (it calls `builtLocalPack()`, which now builds F-030's larger volume). Same cause as the slow sweeps in round 4: F-030's volume rows make earlier tests slower.
- Not changed. Raising the earlier tests' time limits, or reducing F-030's volume, is an owner decision (see round 4). I did not weaken any test.
- Other recorded reds are unchanged: `local-pack` (OI-F030-LOCAL-PACK), `role-lens-call-budget` (13 vs 10 calls), `sim_mck_05` timeouts.
- Not run: full `npm test` (WVR-E2E-01), build, lint, type check, scan.

## PR feedback round 5 (2026-12-18, Observed unless marked)

### Gate state
- `check_gate.py --feature 030 --gate G4`: G3 STALE for `plan.md`, `quickstart.md`, `contracts/briefing-bff.openapi.yaml`; G4 STALE for `tasks.md`. Not caused by this job: earlier revise rounds and the driver's renumber (§31 to §32, 2.31.0 to 2.32.0) changed them. I carried on under the AGENTS.md rule and the coordinator's feedback #5; **a person re-approves at G5**. This job changed `tasks.md` in one place only (the stray comma in T040, as feedback #5 asked).

### What changed
- **Ruling 1 (local pack).** `local-pack.schema.json` allows `dateOffsetDays` up to 30 for `kind: "meeting"` only (CR-F048-CAL, DEC-F030-LOCAL-PACK); every other kind keeps maximum 0. `local-pack.test.ts` has the case that refuses a non-meeting item after T. `specs/048-…/data-model.md` says the same. **F-048's owner accepts both files at merge.**
- **Ruling 2 (guard).** `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts` is rewritten: no `pageIsFull` allowance; numbers change only in named count paths (`COUNT_FIELDS`); sha256 only in named seed-hash paths; `BRIEFING_ID` is anchored (a whole value, or the element's own `id`, `itemId`, `viewId`, `filterCaseId`, `recordId`, `seedItemId`), never an id mentioned in text; the plan's five users are **not** F-030 ids (they are earlier users). Self-tests: dropped earlier row (also in a capped list), changed earlier value, reordered row, added non-F-030 element (also one that only mentions an F-030 id), a sha256 or number outside the named fields. 35 tests pass.
- **Base copies refreshed.** `tests/fixtures/base-keys/*.gz` were copies of the pre-merge base, so F-022's own changes looked like differences. Rewritten from the merged base `33bc90b5` (no F-030 rows).
- **ASSUMPTION OI-F030-PAGE-FIELD (needs the coordinator).** The guard allows one derived number: `visible[].page` of a framework list, only when it equals the page implied by the row's new place (page size 25), and nothing else in the row changed. Why: F-030's overdue commitments (FS-COM-03, Story 1 s5) must be dated before T, and every earlier row near the end of the commitments list is dated 22 Dec 2026 to 25 Jan 2027, so they sort ahead of earlier rows whatever F-030 does. The guard already forces earlier order to be kept. If refused, the only data change left is to drop F-030's overdue commitments (a scope change).
- **F-030 records changed under Ruling 2 (never the guard).** Issue titles start "Zone" (they sort after every earlier title; `LIST-issues` page 1 had 24 of 25 rows). Small risks and the 200 volume risks: "Zone" titles (undated board rows sort last). `c6` lost its explicit owner (Fiona) and is due 20 days after T, `c2` and `c6` are `in-progress` and the 200 volume commitments are `in-progress` (the briefing counts both as open; they leave the capped "open" board column). The 200 volume **risks** are `retail-facing` (`volume.riskScope`) so a Network-only reader does not read them.
- **Merge fix found on the way (not in feedback).** F-022's contract (now on the base) allows position types `position-statement | key-message | template | question-handling-note` and status `never-approved | approved | retired`. F-030's briefing positions said `policy` and `draft`, so the records store refused them (`bad_data`, 503 from generate) and about 45 briefing tests were red. Now `position-statement` and `never-approved` (`briefing-items.ts`).
- **Earlier-feature tests re-based (assertions kept).** `briefing-pack-seeds.test.ts`: base commit `33bc90b5`, version 2.31.0. `relationship-pack.test.ts` fr_027 and `activity-pack.test.ts` fr_032: the risk key's `counts` and `total` (and only those) are left out of both sides, because F-030's risks change them and no row filter can undo that; every other value is still compared. `tests/fixtures/messaging-seed/seeds-before.json`: seed fingerprints for 2.32.0 (sys-001, sys-001-changes, sys-006, sys-008, sys-009).
- **FR-030 volume figures (unchanged, re-counted):** the long subject BRF-LONG-01 holds 400 confirmed interactions in 24 months, 200 open commitments, 200 open risks, 800 links (the read cap is 500), 4 calendar meetings 3 to 5 days after T. The records seed holds 5,847 pack items; F-030's share of the records seed is 1,740 of 5,095 rows (851 links, 434 interactions, 206 commitments, 202 risks). I kept the figures because T-SEAL-03 (a) and `fr_030 BRF-LONG-01` need them; reducing them would weaken those approved tests.

### Ruling 4: the nine sweeps, each alone, on the final data (Observed)
| Sweep | Result | Time |
|---|---|---|
| `tests/security/risk-ring-fence.test.ts` | pass 6/6 (incl. `fs_acc_03`) | 29.42 s |
| `tests/security/access-ring-fencing-pack.test.ts` | pass 13/13 | 333.68 s |
| `tests/security/activity-ring-fence.test.ts` | pass 6/6 | 118.89 s |
| `tests/security/interaction-canary-sweep.test.ts` | pass 10/10 | 829.44 s |
| `tests/security/access-canary-sweep.test.ts` | **fail** 1 of 2: 600 s limit | 606.37 s |
| `tests/system/access-probe-accountability.test.ts` | **fail** 1 of 1: `nfr_rf_01` 600 s limit | 620.33 s |
| `tests/security/reports-ring-fence.test.ts` | **fail** 4 of 8: 300 s limits (V4-EXEC-RES, V5-EXEC-GEN, V6-SEL-RES, out-of-scope row) | 1496.60 s |
| `tests/security/reports-live-recheck.test.ts` | **fail** 2 of 3: 300 s and 180 s limits | 501.44 s |
| `tests/security/reports-export-ring-fence.test.ts` | **fail** 1 of 7: V6-SEL-RES 300 s limit | 1064.34 s |

No leak was found: each failure is a time-out, not a wrong answer. **Ruling 4 is not met.** Cause, measured: with F-030's volume cut to 4/2/2 the access-canary-sweep passes alone in 385.20 s; with 400/200/200 it exceeds 600 s. I did not raise a limit (Ruling 3). Every way to get under the limits changes something a person decided: (a) cut BRF-LONG-01 below the T-SEAL-03 figures (weakens approved tests); (b) load the volume rows only for briefing tests (undoes DEC-F031-PACK-01 round-4 ruling 1: "in every run"); (c) hide more of the volume rows by scope (retail views then lose earlier rows in capped columns: guard fails). **Decision for the coordinator / product owner**, OI-F030-SWEEP-VOLUME. I stopped here on that item and finished everything else.
- The first run of four sweeps in parallel was my mistake and is discarded; every row above is a run alone.

### Other checks (Observed unless marked)
- build ✔, lint ✔ (`token-use: 0 findings`), `npm run validate` ✔, `npm run reconcile` ✔ (69).
- type check ✘ one error, `tests/system/record-cursor.test.ts:89`; on the base too (feedback #5), none added by F-030.
- Briefing suites, guard, local-pack, framework answer key and pack items, activity and relationship pack, messaging seed: **ran, all pass** (525 tests in the last combined run, then `messaging-seed` 14 after re-recording).
- `check_residency.py`, `check_graph_scopes.py`: **not run** in this job (`uv run` needs a person's approval here); passed in the earlier job. `npm run bundle-size`: **not run**, the script does not exist in `package.json`. gitleaks, Spectral, full `npm test`, `npm run test:e2e`, browser smoke set: not run (coordinator gate suite).
- `test-results/`: no change in `git status`. `tests/fixtures/briefing-web/replies.json` is re-recorded on the final data (changed).

### Tasks
- T001, T036, T040 stay **open**, as before: each needs the full suite (WVR-E2E-01), and T036 needs `npm run probe` to complete. I ticked none without a run. T040's stray comma is fixed.

### Progress
- Round 5, guard and data shaping: `npx vitest run tests/contract/earlier-keys-only-gain-briefing-ids.test.ts` 35/35.
- Round 5, briefing set: `npx vitest run briefing activity-pack relationship-pack framework-pack-items local-pack messaging-seed framework-answer-key` all pass.

### Plan documents updated
- `specs/048-local-data-pack-at/contracts/local-pack.schema.json` and `data-model.md` (CR-F048-CAL, F-048's owner accepts at merge). No other plan document this round.

## PR feedback round 6 (2026-12-18, Observed unless marked)

Written decision restarting the build (G10): `review/pr-feedback-6.md`.

### What changed
- **Ruling 1 (volume rows only for volume runs, DEC-F030-COORD-SWEEP).** `briefing-layout.ts` marks the long subject's rows (`volumeArtefactIds`); `briefing-items.ts` splits them: `briefingItemsOf` (shared pack, no volume rows) and `briefingVolumeItemsOf`. `npm run generate` re-run: the pack, seeds and earlier keys no longer hold the 1,600 volume rows. `tests/support/briefing-volume.ts` makes them at test time and `addSeedRows` adds them. New `tests/integration/briefing-volume.test.ts` (6 tests, pass): counts 400/200/200/800; each requester in the key gets the key's counts (lines shown plus not shown); every volume row cited is one that requester may read; a requester who may read none is shown none; counts of 0 fail (`counted`); the shortened pack's seal is at most 61,000 characters and a review accepts it (T-SEAL-03 a); each pack within 120 s. `recordEntries()` leaves BRF-LONG-01 out of the shared-pack suites; `briefing-speed` times six subjects (the long one is timed in the volume run); `briefing-web-replies` adds the volume rows only to record the shortened pack; the counts and seed tests read the volume rows from the loader. No time limit raised.
- **Defect found by the sweeps and fixed (not in feedback).** The plan's "retired" position version was stored as `retired`; the record-store contract allows only draft, in-review, approved, discarded for a version, so every position list returned 503 (`bad_data`) and `access-probe-accountability` failed (40 `not-tested` library doors). Now stored as `discarded` (`briefing-items.ts`); the counts test says `discarded`.
- **Ruling 2.** `withoutPage` / `FRAMEWORK_PAGE_SIZE` removed from the guard; a changed `page` now fails; self-tests: a row pushed to the next page fails, and a changed page with a changed id fails. Data: `c2`, `c3`, `c6` now due T+70, T+75, T+80 (after the latest earlier due date, 2027-01-25), so they sort after every earlier row. **Reviewer note (not met in full):** `c1`, `c4`, `c5` are open and overdue (FS-COM-03, Story 1 s5), so they must be due before T. Earlier commitments are due up to 2027-01-25, so they sort among earlier rows in `LIST-commitments`, and SEED-USER-004 (both scopes, restricted) can open every row, so no scope or owner change hides them; owner changes nothing for a commitment. Result: `framework-answer-key.json` still fails the guard on `page` for rows 22 to 24 and 47 to 49 (pushed to the next page); the other 35 guard tests pass. Options for the coordinator: (a) allow `page` in the guard (refused by this ruling), (b) drop F-030's three overdue commitments and lose Story 1 s5 / FS-COM-03 coverage. I made neither.
- **Ruling 3.** The risk key's `counts` and `total` are compared again in `relationship-pack.test.ts` and `activity-pack.test.ts`: each total is the earlier total plus the F-030 risks the key lists in that view; the matrix gains one in the open F-030 risk's cell or nothing (`tests/support/f030-risk-key.ts`). `record-cursor.test.ts:86` reverted; its type error (line 89) is on the base.
- **Worth fixing.** 1: `test-results/` unchanged (`git status test-results` empty); the call-budget move (person 8 to 10, organisation 14 to 11) is not in this branch and nothing under `test-results/` is committed. The round 5 note "no change in git status" is withdrawn: I did not check it against the committed files then. 2: volume-shaping choices are in `data-model.md` section 13. 3: figures below. 4: `check_residency.py` and `check_graph_scopes.py` **not run** (`uv run` needs approval here); `bundle-size.test.ts` alone: 4 of 4 pass in 15.11 s (margin not printed by the test; web code unchanged). 5: type check ✘ (`record-cursor.test.ts:89`, on the base). 6: T001, T036, T040 stay unticked (full suite and a complete probe are the coordinator's gate suite); full `npm test` not run.

### FR-030 volume figures (re-counted)
- `jq -c .volume data/synthetic/config/briefing-plan.json` gives 400 interactions, 200 commitments, 200 risks (person p8). `npx vitest run tests/unit/briefings/briefing-pack-counts.test.ts` (14 pass) counts the loader's rows: 400 interactions in 24 months, 200 open commitments, 200 open risks, 800 links (more than the read cap of 500), none in the shared pack. Shared pack: `jq` over `seeds/sys-006.json` gives 130 F-030 items of 3,495 records (13 people, 3 organisations, 34 interactions, 51 links, 6 commitments, 2 risks); calendar `sys-021`: BRF-CAL-01 to -04 at +3, +3, +4, +5 days.

### The nine sweeps, each alone, on the final data (`npx vitest run <file> --reporter=default`)
| Sweep | Result | Time |
|---|---|---|
| tests/security/risk-ring-fence.test.ts | pass 6/6 | 22.55 s |
| tests/security/activity-ring-fence.test.ts | pass 6/6 | 77.63 s |
| tests/security/access-ring-fencing-pack.test.ts | pass 13/13 | 175.98 s |
| tests/security/interaction-canary-sweep.test.ts | pass 10/10 | 425.98 s |
| tests/security/access-canary-sweep.test.ts | pass 2/2 | 370.36 s |
| tests/system/access-probe-accountability.test.ts | pass 1/1 | 468.71 s |
| tests/security/reports-ring-fence.test.ts | pass 8/8 | 682.61 s |
| tests/security/reports-live-recheck.test.ts | pass 3/3 | 342.16 s |
| tests/security/reports-export-ring-fence.test.ts | pass 7/7 | 422.67 s |

### Other runs
- `npx vitest run briefing activity-pack relationship-pack framework-pack-items local-pack messaging-seed framework-answer-key earlier-keys`: 533 of 534 pass; the one failure is the guard on `framework-answer-key.json` (above). build ✔, lint ✔. Smoke set and browser specs: not run this round (no web code changed). `tests/fixtures/briefing-web/replies.json` is re-recorded on the final data (changed); `seeds-before.json` re-recorded for sys-006 and sys-008.

### Plan documents this changes (for re-approval)
`data-model.md` section 13 (edited: where the volume rows live, volume shaping); `plan.md` line 92 and the volume text (BRF-LONG-01 rows are built for volume runs only; not edited, needs the owner's wording); `test-strategy.md` T-SEAL-03 (a) (runs in `briefing-volume.test.ts`; not edited).

How to read this round: `briefing-items.ts` (`briefingVolumeItemsOf`), `tests/support/briefing-volume.ts`, `tests/integration/briefing-volume.test.ts`, then the guard and `f030-risk-key.ts`.

### Round 6 follow-up (2026-12-18, Observed)
- `python3 governance/scripts/check_residency.py`: PASSED, 0 region problems, 12 unrecorded locations (warnings). `python3 governance/scripts/check_graph_scopes.py`: PASSED, 0 problems. These replace the "not run" above (they run without uv).
- Ruling 2 stays open: every option (allow page, or drop the three overdue commitments) changes a rule or scope. Left for the coordinator.
- G3 STALE (plan, data-model, quickstart, contract) and G4 STALE (tasks.md ticks) come from earlier rounds allowed edits; a person re-approves at G5.

## PR feedback round 7: overdue commitments c1, c4, c5 (stopped, for the coordinator to rule)
**Observed:** `npx vitest run tests/contract/earlier-keys-only-gain-briefing-ids.test.ts` still fails 1 test (the guard on `framework-answer-key.json`: `/lists[1]/users[0..3]/visible[...]/page`). Nothing was changed in the data. The guard was not widened. The order of fixes in `pr-feedback-7.md` was tried in turn; each fails:

- **List key:** `lists[1]` = `LIST-commitments`; users `SEED-USER-001`, `-002`, `-003`, `-004` (indexes 0 to 3; `-005` also sees c1 and c4).
- **(a) Sort.** The rule is `defaultSort` `dueDate` ascending, then id ascending (`data/synthetic/framework-answer-key.ts:99`, `sortRows`). The only sortable columns are `title` and `dueDate`; no field sorts before the due date. Nothing to set.
- **(b) Who sees them.** `commitment` is not an owner-only table (`ownerFieldOf` gives nothing), so an owner changes nothing. Scope: c1 and c4 are `network/general`, c5 is `retail-facing/sensitive`. `SEED-USER-004` holds both scopes and `restricted` clearance in both (`seeded-users.ts:39`), so it opens every row whatever scope or sensitivity is set; `SEED-USER-001` and `-002` hold `network` and `-003` holds `retail-facing`. The only scopes are `network`, `retail-facing`, `hub-wide` and the two together, so no scope hides c1, c4 or c5 from `-004` and still shows it to a briefing requester. Archiving would remove the rows from the briefing too.
- **(c) Due date.** The answer key puts c1 (`30001`) in an overdue point for BRF-PERSON-01 (6 cases) and c5 (`30005`) for BRF-GENERAL-01 (4 cases); both are needed. c4 (`30004`) appears in no overdue point, so it could move after T, but c1 and c5 still sort ahead of earlier rows (T is 2026-12-01 and the latest earlier due date is 2027-01-25, so a due date before T always sorts among earlier rows), so the guard still fails for `-001`, `-002`, `-004`, and `-003` for c5. Moving c4 alone does not fix it, and I did not move it.

**Options for the coordinator (not taken here):** (1) move c1 and c5 after T and drop Story 1 step 5 / FS-COM-03 for BRF-PERSON-01 and BRF-GENERAL-01; (2) change the answer-key anchor T to after 2027-01-25 (changes every briefing key); (3) allow `page` in the guard (refused by ruling 2 of `pr-feedback-6.md`).

**Other items done:** `test-results/` has no change in `git status` (nothing to restore). The G5 pack is tidied (round 5 block removed, one status block, sweep table).

## PR feedback round 8: page follows position (owner ruling 18 Dec 2026)
Written decision restarting the build (G10): `review/pr-feedback-8.md`. This closes the round 7 options: the owner chose option (3), allow page shifts.

### What changed
- **Rule: DEC-F031-PACK-01, page follows position (owner ruling 18 Dec 2026).** In `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts`, a list of `{id, page, ...}` rows (the framework key's `visible` lists) may change an earlier row's `page` only when (a) the earlier rows, without F-030's rows, are exactly the base rows in the same order with every field but `page` equal, and (b) each earlier row's new page equals the page its new position gives, F-030's rows counted in, at page size 25 (`PAGE_SIZE` in `data/synthetic/framework-answer-key.ts`). Any other difference fails. No other list key's rule changed.
- **Self-tests.** The existing ones stay. The round 6 test "a row pushed to the next page fails" is replaced by its opposite, because that is now the rule. Added: a page that does not follow its position fails; two earlier rows swapped fails; a changed page with a changed id fails; a three-row shift across page edges passes.
- c1, c4 and c5 stay overdue; T and the data are unchanged.

### Observed
- `npx vitest run tests/contract/earlier-keys-only-gain-briefing-ids.test.ts`: 38 of 38 pass, `framework-answer-key.json` included. `npm run lint`: 0 findings. `npm run type-check`: no errors printed.
- Full `npm test` not run (ruling 5).

### Tasks
T001, T036 and T040 stay unticked. T001 and T040 close on the full suite; T036 on a complete probe (`npm run probe` was `incomplete`). Neither ran this round, so there is no evidence to tick them with. The coordinator's gate suite at the next pr gate decides.

How to read this round: the comment at the top of the guard, then `pagedListDifferences`, then the page self-tests.

## Fix-failures attempt (verify round after PR feedback 8)
**No code changed.** `.sdd-verify/verify.log` (exit 1) shows about 40 failures across unrelated areas (identity seed, local start, generation log, export, relationship, role-lens, supplied-list leak). Every one I looked at is `Test timed out in 5000ms` or a service start-up wait.

**Observed:** re-ran 7 of the failed files on their own. 19 of 56 tests still failed, all by the 5000 ms timeout. `tests/unit/generation-log.test.ts` alone failed 7 of 7 the same way (102 s). The host load average was 9.2 on 9 cores while these ran, so the spawn-a-build tests exceed 5 s.

**Not F-030:** none of the failed files is a briefing test. `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts` passed 38 of 38 in the last round (see PR feedback round 8) and has no failure in the log.

**Why nothing was changed:** the fix is a longer test timeout or a quieter machine. A timeout change is a config change outside this feature, and weakening tests is not allowed. **Needs a person:** re-run the full suite on an idle machine (or with a raised `testTimeout`, decided by the owner). T001, T036 and T040 stay unticked.

## PR feedback round 9: the gate suite's 33 new failures (2026-12-18, Observed unless marked)

**Correction to the note above:** the gate suite shows most of those failures are assertions, not timeouts. They came from F-030's rows, which the earlier answer keys left out.

**How to read this change:** the table of the 33 files, the numbered causes and the checks run are in `governance/packs/030-one-click-briefing-pack/G5-pack.md`. Read `data/synthetic/generate-pack.ts` first (the earlier keys now read F-030's rows), then `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts` (what the guard allows now), then the small test edits.

- **DEC-F031-PACK-01 applies to the keys, not to the tests.** The activity, migration, relationship and role-lens keys are generated from the rows the hub holds. They left out F-030's rows, so the hub and the key disagreed. They now include them, and the guard checks that the only differences from the base copy are F-030's records and the counts that follow. New things the guard accepts: a feed item whose link is an F-030 record; an element identified by `stakeholderId` or `subject`; `leftOutRowCount`; a relationship map point whose count rises or that is new (never one that falls or goes). The page size it checks against is read from the framework key.
- **Security unchanged (ruling 2).** No access rule, sensitivity rule, export cap (500) or alert threshold changed. The export tests add `500 − key count` people, and the key now counts F-030's people, so the 501-row alert case is still 501. The access-plants test is unchanged; the fix is data: the never-approved position `PACK-POS-30003` names the network engager as its audience.
- **Reviewer note (ruling 3).** The feedback's example `test-token-not-a-secret` is matched by the scan (`SECRET_LITERAL` lets only `test-only...` values through). The test uses `test-only-not-a-secret`; the scan is not touched.
- **Reviewer note (ruling 4).** `f022-pack-seed.test.ts`: only the version (2.32.0). Its "exactly one position awaits approval" check also failed on F-030's rows; it is fixed in the shared reader `tests/support/f022-pack.ts` (it leaves out F-030's rows), not in the test. `config/directory-changes.json` now names GEN-009-R25, as the committed seed does.
- **Ruling 5.** The example of "an item with no screen yet" is Data quality (`/data-quality`, shown to a lead or a steward). In `PageErrorBoundary.test.tsx`, `renderShell` takes the roles.
- **Ruling 7.** `replies.json` is regenerated from the current pack (the test rewrites it with a new pack id and new dates every time it runs).
- **Not done:** commits (refused in this session), gitleaks (needs approval), the full `npm test`, the browser specs and `--changed` (ruling 8). T001, T036 and T040 stay unticked; the reasons are in the pack.

## Fix-failures attempt (verify round after PR feedback 9)
**Fixed:** `tests/unit/messaging-seed.test.ts` "leaves the other 24 seed files". Only the sys-006 and sys-008 fingerprints in `tests/fixtures/messaging-seed/seeds-before.json` differed; both seeds gain F-030's briefing rows, as earlier features re-recorded theirs. Re-recorded the two hashes (volumes and the other 22 files unchanged). Passes. Observed.

**Not fixed, needs a person (budget decision):** two store-call budgets fail by assertion, not timeout, with F-030's rows in the pack. `tests/system/f022-store-budgets.test.ts` "listIssues, with a role filter" made 23 against a budget of 19. `tests/system/role-lens-call-budget.test.ts` "updateInteraction with a suggestion decided" made 13 against 10. Both files say a budget is never raised without a measurement and an owner ruling. I did not raise them. I did not check whether they fail on the base without F-030's rows; the owner should decide whether F-030's rows or the budgets move.

**Not F-030, load:** the other failures in the log (local start, identity seed, generation-log, `generate-directory` "same on two builds") are `Test timed out in 5000ms` while the host is loaded. Not changed.

Ran: the four files above on their own, and the earlier F-030 guard, `f022-pack-seed`, `activity-pack` and `migration-load` tests (all pass). Not run: full suite, browser specs.

## Round 11 (pr-feedback-10, after the merge with the base that holds F-031)
Changed only the three files named in the feedback, plus `tests/fixtures/messaging-seed/seeds-before.json`:
- `data-quality-pack.test.ts` syn_seed_03 reads `PACK_VERSION` from the helper (comment: F-031 took 2.32.0, F-030 2.33.0).
- `data-quality-earlier-keys.test.ts`: named sets `F030_SEEDS` (sys-021.json), `F030_KEYS` (briefing-answer-key.json), `F030_REGENERATED_KEYS` (risk-answer-key.json) and `f030RowIds()` for ruling B. The base commit and every check are kept.
- `messaging-seed.test.ts` t_seed_07 and its fixture: fingerprints re-recorded only for sys-001, sys-001-changes, sys-006, sys-008, sys-009 and V-UNVERIFIED-AT-T 17 to 19, with the feature that changed each in the comment.
- ASSUMPTION: `risk-answer-key.json` is set aside as F-030's own change (rows 30001 and 30002); ruling B still compares it with the base key.
- Stale approvals noted, carried on per AGENTS.md: G3 (plan.md, data-model.md, quickstart.md, briefing-bff.openapi.yaml) and G4 (tasks.md) are STALE from the driver's "renumber after the base" merge-step commits, not from this round. A person re-approves at the code gate.

Observed (each file run alone): data-quality-pack 19/19, data-quality-earlier-keys 6/6, messaging-seed 14/14, briefing-pack-seeds 16/16, f022-pack-seed 6/6, capture-pack 64/64, framework-pack-items 12/12, f022-store-budgets 12/12, navigation-catalogue 4/4, navigation-data-quality 4/4. type-check and lint pass. Not run: build, security scan, full suite and browser specs (the coordinator runs the gate suite).

## Round 12 (verification failed after round 11) — needs a decision, nothing changed
Observed, run alone: `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts` fails 13 of 40 (access, access-change, accountability, admin, main, framework, migration, register, relationship, reports, role-lens keys, sys-008, writing-audit). The failure is F-031's PACK-DQ rows, not F-030's, and the guard treats only F-030 ids as allowed.
Inferred (not proved): its copies in `tests/fixtures/base-keys/` were taken before F-031, so the merge made the regenerated keys differ from them by F-031's rows (for example `/accessExpectations/actionOutcomes[5363]` shifted). Round 11's feedback named three other files and said to change nothing else.
Two ways to fix, and the choice is a person's (it changes what a guard compares, and fixtures may be a human-owned decision):
- (a) re-take the fixtures from the base that holds F-031 (merge parent `66b8082d^2`); or
- (b) let the guard set F-031's rows aside, as `tests/support/f031-earlier-keys.ts` does for the data-quality guard.
Round 12 decision (pr-feedback-11, coordinator under DLG-001): option (b), F-031 rows set aside. `earlier-keys-only-gain-briefing-ids.test.ts` now passes both the base copy and the regenerated key through `withoutF031Rows(…, f031RowIds())`; the F-030 briefing-row check and every other rule are unchanged, and `tests/fixtures/base-keys/` is not re-taken.
Observed result, file run alone: 34 of 40 pass (was 27). Still failing, NOT fixed (stopped for a decision): access, access-change, framework, reports, sys-008 and writing-audit keys. With F-031's rows set aside the lengths match (access `actionOutcomes` 9341 and 9341), but earlier elements differ in value (for example `actionOutcomes[5363]` base `expected: refused, qualifier: none, receipt: action`, now `expected: allowed, qualifier: recertify`). That is a change to an earlier row's value, not an added row, so option (b) cannot pass it without weakening the guard, which the feedback forbids. Inferred, not proved: the base-key copies predate a rule change that came with the base merge (F-022 rules, see 5ad8456a). A person decides whether to re-take those fixtures or rule on the changed values.
Not F-030, load: the remaining failures in `.sdd-verify/verify.log` (local start, identity seed, generation-log, `generate-directory`, several `fr_0xx` cases at about 5000 ms) are `Test timed out` on a loaded host; not changed and not re-run. I did not re-run the full suite.
- Progress (round 12, re-run): guard file alone, 34 of 40 pass, the same six still fail (see above). Lint passes. Commits not made (guardrails: do not commit). T001, T036, T040 stay unticked. `tasks.md` not edited.

## Round 13/14 (pr-feedback-13, coordinator under DLG-001)
- **Set-aside removed.** `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts` no longer passes the keys through `withoutF031Rows`. The copies in `tests/fixtures/base-keys/` were re-taken by the coordinator from 7e1e0652674 (the base F-030 merged; commit 54231b8d) and hold F-031's rows. The comment in the test names that commit. The guard's rule is unchanged. The copies were not re-taken again.
- **Cause of the last difference (writing-audit.json, F-031's PACK-DQ rows).** Static-file runs are numbered by position in `STATIC_CONTENT_FILES`. F-030's `BRIEFING_PLAN_PATH` sat before F-031's `DATA_QUALITY_PLAN_PATH`, so F-031's file moved from `WRITE-RUN-STATIC-020` to `-021`, which the guard reported at the PACK-DQ row. Fixed in `data/synthetic/generate-pack.ts`: F-030's file is last in the list. Item runs were already right (F-030's items are numbered from 30001 and left out of the earlier count). No item moved in the pack.
- **framework-answer-key.json** and the other keys: they pass against the re-taken copies; nothing was left to fix there.
- **`npm run generate`** changed only `data/synthetic/answer-key/writing-audit.json`. `config/directory-changes.json` already said GEN-009-R26.
- Observed, each file run alone: earlier-keys-only-gain-briefing-ids 40/40, f009-pack 25/25, data-quality-earlier-keys 6/6, data-quality-pack 19/19, messaging-seed 14/14, briefing-pack-seeds 16/16, f022-store-budgets 12/12. Lint and type check pass. Full `npm test` not run (the coordinator runs the gate suite).

## Fix-failures attempt (verify after round 13/14): nothing changed in code, needs a decision
Observed: the full-suite log has many `Test timed out in 5000ms` failures (local start, identity seed, generation-log, supplied-list, reports, `fr_0xx`) on a loaded host. Not F-030; not changed. `interaction-form.test.tsx` failed in the full run and passes alone (load).
Observed, run alone, still failing by assertion (7 files together: 8 failed, 74 passed):
- `feature-pages.test.tsx` "an item that is not built", `PageErrorBoundary.test.tsx` "moving to another page clears the fault", `design-screen-list.test.ts` (row 6): every item in `NAVIGATION_CATALOGUE` is now `built: true`. F-030 built Briefings; the base's F-031 built Data quality, the last unbuilt example these tests used. Inferred: no unbuilt item is left. The fix is a choice (mark an item unbuilt inside the test, use a built item with no registration, or add row 6 to `NOT_ON_THE_BASE` in `tests/e2e/design-screens.ts`). A person decides.
- `role-lens-call-budget.test.ts` updateInteraction: 13 calls against a budget of 10. The same open budget decision as the round 10 note; no budget is raised without a measurement and an owner ruling.
- `document-store-calls.test.ts` "a role filter stays within 25": over budget with F-030's rows. Same kind of budget decision.
- `data-quality-reviews-due.test.ts` leadA and leadB "all": the key holds 17 own cases, the spec number is 15. Inferred, not proved: two records from F-030 or another merged feature have past review dates and are not in `F022_RECORD_IDS`. Not checked against the base.
No test was deleted, skipped or weakened. No commits.

## Round 15 (pr-feedback-14, coordinator under DLG-001)
Test files only; no product code, no `tasks.md` edit, no setting changed. Nothing committed (guardrails: the workflow commits). Feedback item 7 asks for commits by cause; they are left for the workflow.
- **Item 1, shell "not ready yet".** New `tests/helpers/not-ready-catalogue.ts`: a test-only copy of the catalogue with one made-up item (`test-only-not-ready`, `built: false`, Briefings' roles). Used by `route-decision.test.ts`, `feature-pages.test.tsx` (fr_001) and `PageErrorBoundary.test.tsx`. Every check kept. `packages/navigation-catalogue` untouched; `navigation-catalogue.test.ts` needed no change (passes).
- **Item 2, design screen list row 6.** `tests/e2e/design-screens.ts`: row 6 is listed in `NOT_ON_THE_BASE` with the reason (no item is left unbuilt). The row is not removed from the plan. Not run in a browser.
- **Item 3.** `data-quality-reviews-due.test.ts` fr_005 sets aside F-030's ids (`isBriefingItem`) where it counts F-031's own cases; F-031's counts are unchanged (15 and 15).
- **Item 4.** `role-lens-key-f042-guard`, `wider-backend-seeds` T-SEED-06 and `wider-backends-export-logging` T-EXP-03 set aside F-030's rows and keep F-042's checks. In T-EXP-03 the table's own rows must still fit one entry (at most `IDS_PER_ENTRY` ids); with F-030's rows the table has one entry per `IDS_PER_ENTRY` ids.
- **Item 5.** `tests/fixtures/messaging-seed/seeds-before.json` re-recorded; the test comment names the feature that changed each fingerprint.
- Stale approvals, carried on per AGENTS.md: G3 (plan.md, data-model.md, quickstart.md, briefing-bff.openapi.yaml) and G4 (tasks.md) are STALE from the driver's "renumber after the base" merge-step commits, not from this round. A person re-approves at the code gate.
- Not done: T001, T036 (`npm run probe` gave result=incomplete) and T040 stay unticked, as before.
- gitleaks: five generic-api-key findings in `tests/security/briefing-meetings.test.ts` are in history; not rewritten (the product owner decides).

Observed, each run alone and passing: route-decision 9, feature-pages 16, PageErrorBoundary 4, navigation-catalogue 4, design-screen-list 6, data-quality-reviews-due 7, role-lens-key-f042-guard 2, wider-backend-seeds 17, wider-backends-export-logging 4, wider-backends-offline 2, messaging-seed 14, earlier-keys-only-gain-briefing-ids (in a 53-test run with three others), briefing-pack-seeds and f009-pack 41 together. `npm run build`, `lint` and `type-check` pass. Not run: full `npm test` and browser specs (the coordinator runs the gate suite), security scan, `npm run probe`.

## Round 16 (pr-feedback-15, three visible faults; Observed)
No `tasks.md` edit. New test file `tests/unit/briefings/line-wording.test.ts` (8 tests); 7 failed before the change, all pass after.
- **Ruling 1, font.** `briefings.css`: the `font-family: var(--font-serif, serif)` declaration is removed from `.briefing-title` and `.briefing-subject`. No new token.
- **Ruling 2, dates.** `line-templates.ts` has a `dateOnly` helper (first 10 characters). POSITION (approvedOn), COMMITMENT and POINT-OVERDUE (due date), POINT-REVIEW (review date) and POINT-STATUS (assessedOn) use it, so a value that holds a time shows only the date. Done in the templates rather than at each call site so every date reaches a line the same way. Recorded values are not changed.
- **Ruling 3, full stops.** `line-templates.ts` has a `closed` helper that adds a full stop only when the text does not already end with ".", "?" or "!". Every template that ends with, or continues after, a recorded value uses it (KC-PERSON, KC-OWNER, ISSUE, RISK, COMMITMENT, INTERACTION, HISTORY-FIRST, HISTORY-LATEST, POINT-OVERDUE, POINT-REVIEW). HISTORY-COUNT ends in fixed wording and is unchanged.
- Run alone and passing: the new file (8); `tests/unit/briefings` and seven briefing integration, contract and security files (23 files, 197 tests); `briefing-pack.spec.ts` and `briefing-a11y.spec.ts` (26 tests). `lint` and `type-check` pass. `npm run test:e2e:shots-briefing` ran (3 passed); pack, preview and form pictures at 1440 and 390 checked by eye: sans heading and name, "approved 2026-09-21:", no double full stop.
- Not run: full `npm test`, security scan.
- Clean-up not done: my shell was refused `git restore test-results` and `git clean` on `test-results/briefing-pictures`. The picture run left `test-results/briefing-pictures/` untracked and deleted seven tracked files under `test-results/` (contrast reports, debug-t016.txt, interaction-store-calls, register-duplicate-timing, register-performance, themed-performance). A person must run `git restore test-results` and remove `test-results/briefing-pictures` before commit.

## Fix-failures attempt (verify.log, exit 1; Observed)
No production or test change. The failing full run (`.sdd-verify/verify.log`) shows about 50 failing files, none of them briefing files. Many ran for 10 to 1,000 seconds and failed on the 5,000 ms test timeout, so the machine was overloaded.
- Run alone and passing: all 42 briefing files (`npx vitest run briefing line-wording`), `timeline-block`, `interaction-form-recovery`.
- Still failing alone, on the 5,000 ms timeout (the test takes about 9 to 12 s here): `tests/unit/directory-labels.test.ts` ("names each group SIM...") and `tests/unit/identity-answer-key.test.ts` ("passes ...schema.json"). Neither touches F-030 code. They need a longer `testTimeout` or a faster generator, which a person decides; I did not weaken them.
- Not re-run: the remaining failed system, integration and local-start files (load timeouts in the log; the policy says not to re-run full suites). `npx vitest run --changed main` was stopped because it selects most of the repo.

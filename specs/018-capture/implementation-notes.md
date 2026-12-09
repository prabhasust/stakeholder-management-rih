# F-018 Capture — implementation notes

## How to read this change

Capture turns an email, a meeting or pasted notes into an item only its owner sees; the owner confirms it into an interaction or discards it. Calendar matching is built and **shipped off**.

**Start here:** `services/bff/src/api/capture-doors.ts` (the route table), then `capture-door-call.ts` (`asCaptureUser`: the one access check every capture door takes first).

**Reading order** (paths under `services/bff/src/capture/` unless named):

| Step | Files |
|---|---|
| 1. Who may, and whose rows | `capture-access.ts`, `capture-records.ts`, `packages/access-model/visibility.ts`, `mocks/record-store/capture-owner-rule.ts` |
| 2. An item arrives | `save-to-inbox.ts`, `notes-to-inbox.ts`, `source-people.ts`, `fit-to-column.ts`, `inbox-items.ts` |
| 3. The owner looks | `inbox-list.ts`, `item-review.ts`, `people-matching.ts`, `already-recorded.ts`, `item-source.ts` |
| 4. The owner decides | `confirm-capture.ts` (with `confirm-request.ts`, `confirm-source.ts`, `confirm-writes.ts`), `dismiss-capture.ts` |
| 5. Attachments | `store-attachment.ts`, `waiting-attachments.ts`, `waiting-row.ts`, `interaction-attachments.ts` |
| 6. Calendar matching | `calendar-matching-switch.ts`, `calendar-matching.ts`, `matching-run.ts`, `meeting-offer.ts`, `read-point.ts` |
| 7. Screens | `apps/web/src/features/capture/`: `capture-registrations.tsx` first, then the order in "The web screens" below |

**Which test proves what** (all simulated: early warning, not proof of an access rule):

| What | Tests under `tests/` |
|---|---|
| Only the owner sees or changes an item; roles without capture are refused | `security/capture-owner-only`, `capture-roles`, `capture-ring-fence` |
| No email or meeting body is kept; every step is audited and logged | `security/capture-no-body-stored`, `capture-audit`, `capture-access-log` |
| Save, notes, people matching | `system/capture-save-email`, `capture-save-meeting`, `capture-notes`, `capture-people-matching` |
| Confirm, discard, "Already recorded" | `system/capture-confirm`, `capture-dismiss`; `integration/capture-already-recorded` |
| Attachments stored once, with the right label; retries | `integration/capture-attachments`, `capture-waiting-attachments` |
| Matching reads only on the user's request, and not at all while off | `system/capture-matching-not-switched-on`, `capture-opt-in`; `integration/capture-it07`, `capture-scenarios` |
| The tick doors' Idempotency-Key | `system/capture-tick-keys`, `unit/capture-tick-replies` |
| Screens | `e2e/capture-*.spec.ts` |

**Worth a second look:** the RS-05 timing in the records mock (User Story 3), the labels port of the local start (User Story 5), and the key on the two tick doors (first entry under "Decisions taken by default").

## Progress

- T001, 8 Dec 21:54: `npm test -- tests/contract/capture-bff-contract.test.ts tests/contract/capture-answer-key-schema.test.ts` — first run 1 failed, 5 passed (**Observed**: all 16 operations lacked their own `security`); after T002's edit 6 passed.
- T003, 8 Dec 21:57: documents only, no test (proved by T040, T054, T057).
- T004, 8 Dec 22:03: `npm test -- tests/unit/capture-schema.test.ts tests/contract/record-store-capture.test.ts` — first run (**Observed**) 85 failed, 3 passed of 88 (for example `ENOENT ... schemas/capture-rate.schema.json`; the 3 that passed check what `capture-item` already did; planted fault run under T007).
- T005, 8 Dec 22:08: `npm test -- tests/unit/capture-access.test.ts tests/security/capture-owner-only.test.ts` — first run (**Observed**) both files failed: `Cannot find module '../../services/bff/src/capture/capture-access'`; security file 13 failed, 2 passed, 40 skipped (set-up failed: no table).
- T006, 8 Dec 22:11: `npm test -- tests/contract/calendar-port-1-1.test.ts tests/contract/capture-parity.test.ts` — first run (**Observed**) 9 failed (for example `expected undefined to be 'synthetic-uid-parity'`), 14 passed of 23 (the 14 check what 1.0.0 already does; planted fault runs under T009).

- T007, 8 Dec 22:20: `npm test -- record-store records- canonical-model classification capture-schema capture-owner connector-spec` — 1 failed (CAP-C36, waits for T020), all others passed (**Observed**; count in "Test evidence"). Planted fault for the "no email body column" refusal: with a column `srih_emailbody` added to the contract the test failed (`expected false to be 'bad_data'`); plant removed.

- T008, 8 Dec 22:30: `npm test -- access assistant capture-access capture-owner ring-fencing` — 2 failed (CAP-C30, CAP-C36, wait for T020), 1,616 passed, 17 skipped, 2 todo (**Observed**). Planted faults: the role-name scan failed with a role name written into `capture-access.ts`; with the mock's owner check switched off 17 tests of `capture-owner-only` failed. Both plants removed.
- T009, 8 Dec 22:32: `npm test -- calendar-port-1-1 capture-parity outlook --maxWorkers=3` — 2 failed (CAP-C14, CAP-C16, wait for T020), 337 passed (**Observed**). Planted faults: with the privacy skip and opt-in check switched off and `readChosenEvent` listed, 4 tests of `calendar-port-1-1` failed; plants removed.

- T010, 8 Dec 23:55: `npm test -- tests/unit/capture-calendar-decision.test.ts tests/system/capture-switch-start.test.ts` — first run (**Observed**): unit file failed `Cannot find module '.../capture/calendar-matching'`; start file 3 failed (`promise resolved "undefined" instead of rejecting`), 2 passed.
- T011, 8 Dec 23:57: same command — 15 passed. Planted faults (the matching guard switched off; the server refusing the switch even in simulated mode): 4 failed ("while off, no decision is read or written", "a user who may not use capture", "accepted in simulated mode", "helper starts with the switch on"); plants removed, 15 passed (**Observed**).
- T012, 9 Dec 00:02: `npm test -- tests/system/capture-doors-served.test.ts tests/security/capture-roles.test.ts tests/system/body-limit.test.ts tests/unit/capture-locks.test.ts` — first run (**Observed**) 30 failed, 32 passed of 62, and the locks file failed `Cannot find module '.../capture/capture-locks'` (the passes: F-016's seven limits, the "not a route" checks, planted under T014, and 16 "not 501" checks, since tightened to need a route).
- T013, 9 Dec 00:08: `npm test -- tests/security/capture-audit.test.ts tests/security/capture-access-log.test.ts` — first run (**Observed**) both files failed `Cannot find module '.../capture/capture-logging'`. Each file has a module part (green at T015) and a door part with seeded cases (green door by door, fully by T068).
- T014, 9 Dec: `npm test -- tests/system/capture-doors-served.test.ts tests/security/capture-roles.test.ts tests/system/body-limit.test.ts tests/contract/served-contracts.test.ts` — 17 failed, 49 passed (**Observed**; the 17 are listed below). Planted fault for the "is not a route" checks (the route table ignoring the method): 4 failed; plant removed.
- T015, 9 Dec: `npm test -- tests/unit/capture-locks.test.ts tests/security/capture-audit.test.ts tests/security/capture-access-log.test.ts` — 18 passed, 12 failed, all 12 door cases on the missing answer key (**Observed**).
- T016, 9 Dec: `npm test -- tests/security/capture-ring-fence.test.ts` — first run (**Observed**) 6 failed of 6 (answer key missing; `CAPTURE_DOORS` and `CAPTURE_SURFACES` undefined).
- T017, 9 Dec: `npm test -- tests/unit/capture-door-probe.test.ts` (new, the probe's judgement with a stand-in sender) — first run 5 failed (`probeCaptureDoors is not a function`). With the ring-fence file: 8 passed, 3 failed (two seeded cases; "every row names a test that exists") (**Observed**).

- T018, 9 Dec: `npm test -- tests/unit/capture-pack.test.ts` — first run (**Observed**) 55 failed, 6 passed of 61 (no key, no cases, pack still 2.14.0). Three tests were added while building (register matches, directory addresses, mock re-basing; the last one failed before the mock change); 64 in all.
- T019, 9 Dec: `data/synthetic/config/capture-plan.json`, `capture-plan.ts`, `capture-answer-key.ts`; the key is written by `npm run generate`.
- T020, 9 Dec (**built, not ticked**: see "T020 waits for a person"). `git log HEAD..main` and `git log HEAD..chore/sdd-factory-setup` were empty at the start, so nothing was merged.

- T021 to T023, 9 Dec: `npm test --` the nine files of the three tasks `--maxWorkers=3` — first run (**Observed**) 9 files failed; 24 tests failed, 1 passed (the seeded bodies hold the searched sentences); three files failed `Cannot find module` (`fit-to-column`, `save-to-inbox`, `people-matching`).
- T024, 9 Dec: `npm test -- tests/unit/capture-fit-to-column.test.ts` — 10 passed (**Observed**).
- T025 and T026, 9 Dec: the four save test files — 21 passed, 1 failed (`already_confirmed`, green at T045) (**Observed**).
- T021, 9 Dec: a copied email and meeting body was planted once in `save-to-inbox.ts`; `capture-no-body-stored` "after a save" failed naming `srih_captureitems`, and passed with the plant removed (**Observed**).
- T027, 9 Dec: the matching, marks, attachments and fit-to-column files — 28 passed, 3 failed (T045, T046, T055) (**Observed**). The probe's `capture-item` door: 86 attempts, all `refused`.

- T035, 9 Dec: `npm run test:e2e -- capture-session-tick.spec.ts capture-profile.spec.ts` — first run (**Observed**) 3 failed (no capture request at sign-in; no "Your profile"), 1 skipped (needs the switch), 2 passed (the two "nothing for an Executive" cases; planted fault under T037).
- T036 and T037, 9 Dec: the same command — 5 passed, 1 skipped; `npm run test:e2e:capture-matching` — 5 passed, 1 skipped (the shipped-default case) (**Observed**). Planted fault (every user given capture's sign-in): both Executive cases failed; removed. `type-check` and `lint` passed. The web `generate:api-types` also rewrites four other features' type files (their contracts have moved on); those four were put back unchanged.
- T047, 9 Dec: `npm run test:e2e -- capture-inbox.spec.ts capture-review.spec.ts capture-review-edit.spec.ts` — first run (**Observed**) 19 failed, 1 passed (the Executive absence case, same planted fault as T037).
- T048 and T049, 9 Dec (**Observed**): the capture specs and the smoke set with the shell, Home, register-form and interaction-form specs — 119 passed, 3 skipped; `npm run test:e2e:capture-matching` — 25 passed, 1 skipped; `design-accessibility` and `design-theme-checks` for the two capture screens — 20 passed; `npm test -- apps/web tests/unit tests/performance/bundle-size.test.ts` — 4,806 passed, 1 failed (`capture-pack` pack version, held); `lint`, `type-check`, `build` passed. `npm run test:e2e` as a whole was not run.
- The IT-10 scenario file is written and not yet played (T078).

### Still failing after US1, by the task that turns it green

| Test | Task |
|---|---|
| `capture-no-body-stored`: after a matching run | T033 |
| `capture-no-body-stored`: after a confirm | T045 |
| `capture-save-email`: `already_confirmed` | T045 |
| `capture-review-marks`: confirm refused with no known person | T045 |
| `capture-review-marks`: dismiss | T046 |
| `capture-attachments-not-saved`: only a kept file is stored | T055 |
| "Add person" by role (no test written here) | T049 |
| `capture-access-log` "the review" and `capture-ring-fence` "the access plant reaches its owner": both find the item through `GET /items` | T041 |

### Decisions taken by default in T021 to T027

- **ASSUMPTION** (T025): the user is recognised among a source's people by the token's `preferred_username`.
- **ASSUMPTION** (T025): Outlook throttling is a new problem kind `source_throttled` (status 503, contract type `throttled`). It is not kept as the reply of an idempotency key, so a retry with the same key tries again. Other refusals (for example `meeting_not_ended`) are kept, as F-014 keeps its refusals.
- **ASSUMPTION** (T025): among a source's items, a new one wins over a confirmed one; a dismissed one is ignored, so saving again makes a new item.
- **ASSUMPTION** (T026): `calendarFor` is added to the backend access services (F-016 reads no calendar). The calendar connector requires a notification address; the simulated start gives an unused loopback one.
- **ASSUMPTION** (T026): a throttled meeting save uses the contract's one fixed sentence, which says "Your email was not saved yet". **For the product owner:** a meeting needs its own words.
- **ASSUMPTION** (T026): a meeting time that is not UTC is `source_unavailable`. The pack holds no meeting still to come, so "not ended" is tested on the save itself with its clock set before the end of the CAP-C14 meeting.
- **ASSUMPTION** (T027): an address nobody the user may open holds is `not_known`. TS-07 expects `shared_address` for CAP-C07, but no record holds that address, so it cannot be told from an unknown one; `shared_address` is given when two or more openable people hold the address (tested without the system). **For the code gate:** TS-07's wording.
- **ASSUMPTION** (T027): a person who declined is `not_known` (FR-008).
- **ASSUMPTION** (T027): opening a confirmed or dismissed item is 404 until T051 gives the closed answer.
- **ASSUMPTION** (T027): `automatic_reply` is for emails only. `note_masked` and the note text are T061, `alreadyRecorded` is T051, `source_gone` is learned when the source is read.
- **ASSUMPTION** (T027): the review is built in `capture/item-review.ts`, a file the task did not name, so `capture-doors.ts` stays a route table and thin doors.
- A colleague is matched only where F-014's internal-people sync has made their person record; tests that expect `internal_colleague` call `system.runInternalPeopleSync()`. **The confirm tasks (T045) need the same** for F-016's "an internal person" rule.

## User Story 2 backend (T028 to T034): calendar opt-in and matching, built and shipped OFF

`CALENDAR_MATCHING_SWITCHED_ON` is still `false`. No pack change. No new dependency.

- T028 to T031, 9 Dec: `npm test --` the nine new files `--maxWorkers=3` — first run (**Observed**), before any product code: 9 of 9 files failed (missing `runMatching`, `capture-settings`, `registerHubBackend`; the doors answered 501). Two guards of the shipped default passed already (the seeded `on` row exists; no calendar call and no row written).
- T032 to T034, 9 Dec: the nine new files and `event-catalogue.test.ts` — 71 passed, 3 failed, each waiting for a later task (below) (**Observed**).
- Planted faults, 9 Dec (**Observed**): the doors ignoring the switch, `currentDecision` ignoring the access a decision was made under, and offering declined or cancelled meetings, together failed 10 tests (TS-48, TS-14, TS-15); removed again. This also showed that TS-14 counted calendar reads across paths; each path now counts from its own start.

- Whole suite after T034, 9 Dec, `npm test -- --maxWorkers=3` (**Observed**): 1,004 files passed, 12 failed; 9,435 tests passed, 32 failed, 19 skipped, 4 todo. All 32 are capture tests: waiting for a later task (31) or for the pack label of T020 (1). `npm run type-check`, `lint` and `build` passed; residency and Graph scope checks passed. Secret scan **not run** (needs a person).

### Still failing after US2, by the task that turns it green

| Test | Task |
|---|---|
| `capture-opt-out` and `capture-matching-not-switched-on`: the original of a matched item answers `matching_off` | T042 |
| `capture-it07`: each tick step is `played` (the retries door answers 501, so the step reads `target-not-present`) | T056 |
| `capture-audit`: a matching run (reads the new item through `GET /items`) | T041 |

Green since T033: `capture-no-body-stored` after a matching run, and `capture-access-log` "a matching run".

### How to read this change

1. `capture/calendar-matching.ts` — the decision (`currentDecision`, `setDecision`) and `runMatching`, from top to bottom.
2. `capture/matching-run.ts` — what a run carries, and the three ways it stops early (opted out, calendar failed, store failed).
3. `capture/meeting-windows.ts` (31-day windows, 20 pages), `meeting-offer.ts` (who is offered, once), `cancelled-meetings.ts`, `read-point.ts` (progress and the third-failure alert).
4. `capture/inbox-items.ts` — moved out of `save-to-inbox.ts` so a save and a run create items the same way, under the same lock.
5. `api/capture-write-doors.ts`, `capture-doors.ts` — the four doors.
6. `mocks/scenario-engine/user-actions.ts` — `save-to-hub` and `capture-session-tick`.

### Decisions taken by default in T028 to T034

- **ASSUMPTION** (T033): a meeting already saved by hand (or whose rate record a failed run missed) gets its one rate record when matching sees it.
- **ASSUMPTION** (T033): a run looks for cancellations first and then for new meetings, so a meeting offered in a run is not read again in the same run.
- **ASSUMPTION** (T033): marking a meeting cancelled is a change of the item: audit entry and a `record.change` event with `step=marked_cancelled`.
- **ASSUMPTION** (T033): the failed-run alert is raised on the third failure in a row, once for each such streak (`raiseCaptureAlert` takes an `occurrence`). A run for which no calendar is configured answers 503 and is not counted.
- **Known limit** (T033): the read point moves only past a window read to its end. One 31-day window holding more than 2,000 meetings (20 pages of 100) would stay `partly_read`.
- **ASSUMPTION** (T032): the tick setting `capture.sessionTickMinutes` is not seeded; anything that is not a whole number gives 10, and a number is held to 5 to 15.
- **ASSUMPTION** (T029): TS-14 path B ("the user does nothing") has one session tick while the scope is lost. With no request at all the change is not seen: the recorded limit R-08.
- **ASSUMPTION** (T029, T030): a run is held mid-way by a test wrapper around the real calendar connector, not by the mock's 10-second slow mode, so the tests are exact and quick. "The read point survives a restart" is shown by a run holding nothing in memory but the stored row; no process is restarted.
- **ASSUMPTION** (T031): the scenario cast holds no pack hub user, so `capture-it07` maps `sim.engager01` to EVO-007 and `sim.engager02` to EVO-002. The "within 30 minutes" proof is a run at a set time, because the engine's clock is not the backend's.
- **ASSUMPTION** (T034): the run report allows no target name for the hub, so both actions are logged with target `none`. `save-to-hub` takes a pack item id, and the registered hub says which email or meeting it stands for (`sourceOf`).
- `capture-scenarios.test.ts` (all six files) is not written yet; `capture-it07.test.ts` plays the three that exist.

### Edits to other features' files in T028 to T034

| File | What and why | Tests |
|---|---|---|
| `mocks/scenario-engine/user-actions.ts`, `target-map.ts`, `event-catalogue.ts`, `run-controller.ts` (F-043) | CR-F018-06: the two capture actions and the `hub` route | scenario, simulation and catalogue tests |
| F-043 `contracts/scenario.schema.json` | The two actions added to `x-fields-by-event` | `event-catalogue.test.ts` |
| `tests/unit/event-catalogue.test.ts` (F-043) | The two actions added to its list; nothing removed | itself |
| `tests/helpers/started-system.ts` | `changeCalendarEvent`, as `copyMailMessage` does for mail | TS-15 |
| `tests/security/capture-access-log.test.ts` (this feature, T013) | The matching-run door now uses the case's opted-in owner (its first owner has no opt-in, so no run can read) and counts the read entry apart from the read-point change entry. **A reviewer should check this** | itself |

## User Story 3 backend (T038 to T046): inbox, source, confirm, dismiss

**Read first (a person must confirm this).** `data-model.md` section 9 creates the interaction already `confirmed`, in one change set with its links. **Observed**: the records mock refused that (RS-05 was judged when the interaction row was written, before its links). The mock now judges RS-05 for a confirmed create **at the end of the change set**; nothing of the set is kept if it fails, and a single confirmed create is still refused. **ASSUMPTION**: the real record store judges the rule the same way. If it cannot, the hub must create a draft and set `confirmed` as one more write of the set, which changes the TS-49 numbers. This needs a sandbox check and a decision at the code gate.

- T038 to T040, 9 Dec: first run (**Observed**), before product code: inbox 6 of 6 failed, dismiss 10 of 10, confirm 28 of 29 (the one pass: F-016's create already refuses a calendar reference), source and confirm-writes failed `Cannot find module`.
- TS-23 plant, 9 Dec (**Observed**): an interaction with the unconfirmed subject was created in the test's set-up; "for its owner" failed naming the interaction list and the interaction search; plant removed, 4 passed.
- T041 and T042, 9 Dec: `npm test -- tests/system/capture-inbox.test.ts tests/system/capture-source.test.ts` — 17 passed (**Observed**).
- T043, 9 Dec: F-016's suites, unchanged, after the extraction: `npm test -- tests/system/interaction tests/security/interaction tests/unit/interaction tests/integration/interaction tests/contract/interaction tests/system/record-door-interaction tests/integration/record-store-interactions --maxWorkers=3` — 58 files, 632 passed (**Observed**).
- T044, 9 Dec: `tests/unit/capture-confirm-writes.test.ts` — 9 passed (**Observed**).
- T045, 9 Dec: `tests/contract/record-store-confirmed-create.test.ts` first run 1 failed (RS-05), then 3 passed. `tests/system/capture-confirm.test.ts` — 32 passed, 1 failed (rate count, T068) (**Observed**).
- T046, 9 Dec: `tests/system/capture-dismiss.test.ts` — 10 passed (**Observed**).
- Whole suite after T046, `npm test -- --maxWorkers=3` (**Observed**): 1,015 files passed, 8 failed; 9,525 tests passed, 15 failed, 19 skipped, 4 todo. All 15 are in the table below. A last small change to which table two confirm refusals are logged against was made while it ran; `capture-confirm` and `capture-dismiss` were run again after it (39 passed, 1 failed, the rate count). `type-check`, `lint`, `build`, residency and Graph scope checks passed. Secret scan **not run** (needs a person).

### Still failing after US3 backend, by the task that turns it green

| Test | Task |
|---|---|
| `capture-confirm`: the rate counts one more confirmed meeting; `capture-access-log` "the capture rate"; `capture-ring-fence` probe of `capture-rate` | T068 |
| `capture-access-log` "the attachment status"; `capture-ring-fence` probe of `attachment-status`; `capture-doors-served` for status and retries; `capture-it07` tick steps | T056, T058 |
| `capture-attachments-not-saved`: only a kept file is stored | T055 |
| `capture-audit`: pasted notes; `capture-doors-served` for notes | T061 |
| `capture-audit`: a close as "Already recorded" | T051 |
| `capture-ring-fence` "every row names a test that exists", `capture-doors-served` "listed as served" | T078 |
| `capture-pack`: every seed records the new pack version | T020 (pack held at 2.14.0) |

### How to read this change

1. `capture/inbox-list.ts`, `capture/item-source.ts` — the three read doors.
2. `interactions/confirmed-write.ts` — how a new interaction is written, now shared with F-016's create.
3. `capture/confirm-capture.ts` — `decideConfirm` (may you?) then `confirmCapture` (do it once). Its parts: `confirm-request.ts` (the body), `confirm-source.ts` (source and files), `confirm-writes.ts` (change sets), `waiting-attachments.ts` (follow-up sets).
4. `capture/dismiss-capture.ts`, `item-to-change.ts`.
5. `api/capture-doors.ts`, `capture-write-doors.ts` (thin doors), `capture-refusals.ts` (the words).
6. `mocks/record-store/change-set.ts`, `record-rules.ts` — the RS-05 timing above.

### Decisions taken by default in T038 to T046

- **ASSUMPTION** (T042): a meeting that cannot be read, gone included, is `unavailable`; `source_gone`'s words are about an email. Neither source has a web address from its connector, so `openInOutlookUrl` is `null`.
- **ASSUMPTION** (T043): `confirmedInteractionWrites` takes a fifth argument, `idOf`, so the new ids come from the Idempotency-Key as F-016's do. F-016's create uses the same builder with status `draft`.
- **ASSUMPTION** (T045): the one mail read made at confirm is F-016's "can the user open this email" check; `checkSource` is not called a second time.
- **ASSUMPTION** (T045): capture's confirm asks the store F-016's hidden-links question about the not yet existing interaction (logged as F-016 logs it), only so that confirm is closed wherever F-016's is (CR-F016-09).
- **ASSUMPTION** (T045): "a person with no role" answers `confirm_rule_role_missing` with F-016's sentence, which names nobody; TS-21 says "naming the person". **For the code gate.**
- **ASSUMPTION** (T045): `attachments` must name every storable file of the message exactly once. A message with more than 20 files lists only 20 in the review, so the screen takes the full list from the source door.
- **ASSUMPTION** (T045, T046): the item read before a confirm or dismiss returns nothing to the caller, so it adds no `read` entry to the access log; the change and every refusal are logged.
- **ASSUMPTION** (T045): a follow-up change set that fails leaves the remainder row with its keys; writing it again is T056. No file is stored yet (T055).
- **ASSUMPTION** (T046): empty values are written as `""` for the two JSON columns and `null` for note text and shared identity.
- Not in these tasks: "already recorded" and the identity lock (T051), so two users can each confirm the same source until then.

### Edits to other features' files in T038 to T046

| File | What and why | Tests |
|---|---|---|
| `api/interaction-write-doors.ts` (F-016) | CR-F018-04: the write builder, the source fields and the hidden-text check moved to `interactions/confirmed-write.ts`; behaviour unchanged | F-016 suites, 632 passed |
| `interactions/source-reference.ts`, `source-view.ts` (F-016) | Comments only: the stored source type `note` | same |
| `mocks/record-store/change-set.ts`, `record-rules.ts`, `operation-context.ts`, `SPEC.md` (F-005) | RS-05 for a confirmed create is judged at the end of its change set (see above) | `record-store-confirmed-create`, record-store contract tests |
| `tests/helpers/started-system.ts` | `changeMailMessage` | TS-21, TS-23 |
| This feature's earlier tests: `capture-audit` "a confirm", `capture-review-marks`, `capture-save-email`, `capture-no-body-stored` | Set-up only: each now runs the internal-people sync, and "a confirm" sends the review's own proposal (it sent a role that is not an id). No assertion weakened | themselves |

## T020 waits for a person

**Blocked.** Pack 2.15.0 makes a new generation of the identity seed (GEN-021) and of its change records. The identity mock refuses to start until a person has written the two review records, `governance/approvals/004-sign-in-with-entra/directory-review-GEN-021.yaml` and `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R11.yaml` (FR-033, F-004). The agent may not write them. Until then every test that starts the whole system fails on the 2.15.0 seeds. After the records are written: `npm run generate` (it picks up the record's hash), then `npm test -- --maxWorkers=3`, then tick T020.

## Facts recorded by tasks

- T001 (**Observed** 8 Dec): the base `data/synthetic/config/pack.json` is at `packVersion` **2.14.0**, not the 2.12.0 the plan recorded (other features merged since). By DEC-F018-09 (next minor) **F-018 takes pack 2.15.0**. Wherever the plan documents say "2.13.0" for this feature's pack, read 2.15.0.
- T002 (**not run**): `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/018-capture/contracts/capture-bff.openapi.yaml --ruleset .spectral.yaml` was refused permission in this run. The per-operation `security` block is added to all 16 operations (T001 passes). **The coordinator or a person runs Spectral; T002 stays unticked until a 0-error result is recorded.**

## Plan documents updated

Checked against `git diff 2f8e11e4 --stat -- specs/`.

- `contracts/capture-bff.openapi.yaml`: per-operation `security` (T002); the `Idempotency-Key` parameter, the 400 reply and one sentence on `runCalendarMatching` and `retryWaitingAttachments` (T078, a public interface change).
- `evidence/pictures/` and its `comparison.md` (T074, new files); this file; `tasks.md` (ticks only).
- Other features' contracts, listed in the table "Every other feature's file changed" at the end.
- `test-strategy.md` (TS-49), `data-model.md` §9.2, `contracts/capture-screens-ui.md` §3, `plan.md` "Performance and reliability" (T003: the four points of plan review pass 3). G3 reports STALE for these; expected.
- `architecture/change-requests.md` and `architecture/ADR-F018-05-...md` (T079: "As built" notes).

## Assertions still failing until a later task builds the thing

The seeded cases that waited for the pack (owner-only, access, parity, roles) pass since T020. Left:

- `tests/system/capture-doors-served.test.ts` — "is built" for the 15 `/capture` doors, and "listed as served" (by T078).
- `tests/security/capture-audit.test.ts` — the six door cases (CAP-C01, C14, C16, C26, C35), each waits for its door.
- `tests/security/capture-access-log.test.ts` — the six read doors (CAP-C31), each waits for its door.
- `tests/security/capture-ring-fence.test.ts` — "every row names a test that exists" (by T078) and the cases that need a built door.

## Decisions taken by default

- **ASSUMPTION** (T078, 9 Dec): `runCalendarMatching` and `retryWaitingAttachments` take F-006's `Idempotency-Key` like every write door. Option chosen: meet F-013's rule RDC-04 in this feature's contract, instead of exempting the two doors in F-013's test (that test is unchanged). It is a public interface change, so it **needs ADR-level G3 change-request confirmation at the code gate**. It replaces "no key, no kept reply" of `analysis.md` H4 for these two doors.
  - The web app and the scenario engine send a new key with every call, so each tick still runs. A repeat of a key gets the first reply for 24 hours, a `running` reply included.
  - A failed run is not kept. A store failure that `once()` would keep (`conflict`, `not_found`, `not_allowed`, `bad_request`) is answered 503 `unavailable`, which is in the contract.
  - **Known limit**: a retry that cannot read the waiting rows still answers 200 `ran` with zero counts, as before, and that reply is kept for its key.
  - **Follow-up**: replies are held in memory, about two for each tick of each signed-in user for 24 hours. A person should size this with the hosting (F-011).
- **ASSUMPTION** (T006): a case's `sourceRefs` in the capture answer key are the Graph ids of its calendar copies. T019/T020 follow this or change the test's one line that reads them.
- **ASSUMPTION** (T007): CR-F018-01 needs two contract files of other features, which the task's folder list did not name: F-005 `contracts/record-store-webapi.openapi.yaml` (columns, four tables, the relationship; `info.version` stays 1.4.0 because a test pins it and the change only adds) and F-017 `contracts/outlook-calendar-graph.openapi.yaml` (`iCalUId` in `$select` and `Event`; CR-F018-03 names it).
- **ASSUMPTION** (T007): the four new tables are listed in a new `CAPTURE_TABLE_NAMES` (in `ALL_TABLE_NAMES`), not in `TABLE_NAMES`, which stays the 28 business tables.
- **ASSUMPTION** (T007): the store column of a waiting attachment's interaction is `srih_interactionref`. `srih_interaction` would be a part of the existing relationship name `srih_interaction_topic`, which F-005's test of vendor names in the connector reads as a column name.
- **ASSUMPTION** (T007): the records mock gives a capture row that names no user to its creator (as Dataverse makes the creator the owner), so F-005's data-class test passes unchanged.
- **ASSUMPTION** (T007): no capture row is deleted or has its scope changed, even by its owner (data-model §8 gives no Delete privilege).
- **ASSUMPTION** (T008): `captureAccessOf` throws for a user with no team scope (the contract gives it no "none" answer); callers ask `mayUseCapture` first. A scope the user holds with no clearance is not counted.
- **ASSUMPTION** (T008): data-model §8 also asks the backend to put the user's scopes and levels into every capture query. CON-08 can express one `in` list only, so `capture-records.ts` asks `user eq me` and F-006's second check drops a row outside the user's scope or level before anything leaves the backend (it records `access.mismatch`). For the security lead with OI-10 / threat model R-07 at the code gate.

- **ASSUMPTION** (T011): `currentDecision` and `setDecision` answer `off`, reading and writing nothing, when matching is not switched on or the user may not use capture. `setDecision` writes even when the state is the same; the door (T032) decides that.
- **ASSUMPTION** (T011): the browser tests start with the test switch only when `SRIH_E2E_CALENDAR_MATCHING=on`.
- **ASSUMPTION** (T011): the audit of an opt-in decision is F-006's access-log entry of the change.
- **ASSUMPTION** (T014): the capture contract is listed in `EXCLUDED_CONTRACTS` as "being built", because listing it as served would fail F-013's door inventory while doors answer 501. The task that builds the last door moves it.
- **ASSUMPTION** (T014): `listInteractionDocuments` does not ask for the capture right (it follows the interaction's own rule). It already gives the one 404 for a hidden, missing or removed interaction, and 501 for a readable one.
- **ASSUMPTION** (T014): the door frame checks names and shapes; confirm's values (T045), the note's column-profile check and the 409 reasons are left to their tasks. A `conflict` with no `field` is sent as 412 (stale `If-Match`); one with a `field` stays 409.
- **ASSUMPTION** (T015): FR-045 is read as "no capture read entry is ever held for later" (F-006's AM-14 would let a ring-fenced general read through with the log down).
- **ASSUMPTION** (T015): an event that cannot be queued is a diagnostic only, as for F-006's own events; the audit entry is what fails closed.
- **ASSUMPTION** (T017): the capture surfaces are their own list, `CAPTURE_SURFACES`, as other features' are.

### The pack (T018 to T020)

- **ASSUMPTION**: seeded users. engager01 is EVO-007 (`…765948ae7c71`, network, sensitive, opted in); the second engager (not opted in) is EVO-002 (`…0dbfa36b48b1`); the S&E lead of the inbox at T is EVO-009 (`…01f3f46eb9ad`).
- **ASSUMPTION**: a case's `sourceRefs` are Graph ids of one person's copy, seeded capture item ids, or note ids of the plan (`notes`), which is where pasted-note text lives.
- **ASSUMPTION**: the S&E lead's five waiting items have `origin: saved`: a lead is not an engager and has no seeded opt-in, so matching could not have made them.
- **ASSUMPTION**: government people write from their register work email; `GOV-006` writes from an address no record holds (the unknown sender and unknown attendee). Evoenergy people use their directory address, except EVO-005 in the C16 and C17 meetings, so the "closed" answer of C16 does not depend on an internal-people sync.
- **ASSUMPTION**: the file over 4 MiB lists its size (5,242,880) and holds no bytes.
- **ASSUMPTION**: confirmed and dismissed items leave the emptied columns out of the row. `proposedMatches`, `proposedSummaryAndFields` and `sourceReference` do not take `null` in the canonical schema (a `null` is read as `bad_data`), so **the doors that empty them (T045, T048) must write an empty value the connector accepts, or CR-F018-01 must make the columns nullable**.
- **ASSUMPTION**: the ground truth role of each matched person is "participant"; F-018 extracts nothing by AI.
- **ASSUMPTION**: where an outcome depends on an open decision, `saveOutcome` is left out (CAP-C11).
- **Open question** (CAP-C07, FR-044): the shared address is one that no person holds. The other branch, one address held by two people (TS-07), has no pack data: another contact would break F-014's exact set of external people. The task that builds matching needs its own in-test rows for it.
- **Open question** (CAP-C30): no seeded capture user holds two scopes at **different** levels (only an executive, who may not use capture). The case shows the two S&E leads (combined scope) and the executive's refusal; the lowest-clearance rule itself is proved by T005's unit test with made-up access. A new account would break the fixed account counts.
- The three interactions the cases need (PACK-INT-8001 to 8003) are ordinary confirmed records, so F-019's question set, F-016's timelines and F-014's last-contact value now include them. Their keys were regenerated by their own generators only. They are typed `briefing` and `call`, not `meeting`, so F-019's six-week answer and its source limit do not move.
- **Follow-up**: the ring-fence probe's report guard (`mocks/scenario-engine/content-guard.ts`) treats every value of 8 characters or more of a **restricted** pack item as content. A restricted capture item of a meeting holds `calendar-event`, which is also a door name in the report, so the probe refused to write it. The second user of CAP-C16 is therefore EVO-001 (cleared to sensitive). A later pack change that seeds a restricted calendar capture item will meet the same refusal.
- CAP-C32's item (`PACK-CAI-8014`) is seen by nobody: only its owner could, and the owner no longer holds its scope.

## Edits to other features' files (what, why, tests)

From T018 to T020:

| File | What and why |
|---|---|
| `data/synthetic/mail-forms.ts`, `calendar-forms.ts`, `outlook-seed-common.ts` (F-017) | An item may give people's addresses, a repeated message id and a listed size with no bytes; every meeting now has `iCalUId` |
| F-017 `contracts/mail-seed.schema.json`, `tests/contract/outlook-seeds.test.ts` | `sizeBytes` maximum raised to 5,242,880; a file over 4 MiB must hold no bytes (every other assertion unchanged). **A reviewer should check this** |
| `data/synthetic/hub-records.ts`, `types.ts`, `config/seed-routing.json`; F-048 `local-pack.schema.json`; F-005 `records-seed.schema.json` | The four capture record kinds |
| `data/synthetic/records-answer-key.ts`, `tests/support/records-fixtures.ts` (F-005) | A capture record is seen by its own user only (RS-21) |
| `data/synthetic/access-answer-key.ts` (F-006) | Visibility rows for the four seeded capture tables, owner only; no new action rows |
| `tests/unit/records-mock-access-decision.test.ts` (F-006) | Adds the mock's owner rule to the decision it compares, as it already adds the draft rule |
| `tests/unit/access-plants.test.ts` (F-006), `tests/unit/records-answer-key.test.ts` (F-005) | "Every row has a viewer" now leaves out one row by name, `PACK-CAI-8014` (CAP-C32), and checks it has none. **A reviewer should check this exception** |
| `tests/security/access-mock-parity.test.ts` (F-006) | Gives the hub decision the owner of a capture row, adds the mock's owner rule, and writes a hidden field's table in camel case (`capture-item` is `captureItem`) |
| `tests/unit/framework-pack-items.test.ts` (F-013) | The capture items are appended last (SYN-SEED-01), so they are taken off first, as each earlier addition was |
| `mocks/record-store/store.ts` | The times inside a seeded capture item are re-based with the rest of the seed (SYN-TIM-01) |
| F-006 and F-009 answer-key and change-record schemas | Pack version constant 2.15.0, as each earlier pack change did |
| `tests/security/capture-owner-only.test.ts` (this feature, T005) | The CAP-C36 list asks for the `user` column; without it a list returns only id and version, so the assertion could never pass |
| `tests/unit/capture-calendar-decision.test.ts` (this feature, T010) | Picks an engager with no seeded opt-in row; its assertions are unchanged |

Added by T010 to T017:

| File | What and why | Tests |
|---|---|---|
| `services/bff/src/server.ts`, `start-backend.ts` | The test-only matching switch, refused outside a simulated test harness; the capture routes and their body limits | whole-suite run below |
| `tests/helpers/started-system.ts`, `backend-harness.ts`, `tests/e2e/global-setup.ts` | Pass the test switch through | same |
| `tests/system/body-limit.test.ts` | The capture body limits added | itself |
| `scripts/local-system/served-contracts.ts` (F-013) | The capture contract listed (see the assumption) | `served-contracts`, door inventory |
| `mocks/ring-fence-probe/door-registry.ts` (F-043) | The capture doors and `interaction-documents`; the pacing function now takes any request, so both probes use it | probe suites |
| `tests/security/ring-fencing-surfaces.ts` (F-006) | `CAPTURE_SURFACES` | ring-fencing suites |

From T007 to T009:

| File | What and why | Tests |
|---|---|---|
| `services/bff/src/access/record-facts.ts`, `access-reads.ts` (F-006) | Supply and apply the owner fact; without it every capture row counts as nobody's (CR-F018-02 A) | F-006 and assistant suites, under T008 |
| `mocks/record-store/columns.ts` `canonicalFieldOf` | Writes the table in camel case as the setting does (`captureItem.noteText`), or the mock would not hide the note text | records mock suites, T007 |
| `mocks/record-store/draft-rule.ts` | `hubUserOf` exported, reused by the owner rule | same |
| `tests/unit/record-store-mapping.test.ts` (F-005) | Its list of contract tables now includes `CAPTURE_TABLE_NAMES` (as F-023 added to it) | itself |
| `tests/support/access-settings-fixtures.ts` (F-006) | `captureItem.noteText` added to the opinion fields: settings that do not hide every opinion field are unusable | access unit suites, T008 |
| `data/synthetic/` generated files and `seeds/sys-006.json` | Regenerated with `npm run generate`: the seeded `access.hiddenFields` now holds `captureItem.noteText` (without it no user has any access). Pack stays 2.14.0; T020 raises it to 2.15.0 | as above |

| `tests/support/outlook-mock-client.ts`, `tests/unit/outlook-calendar-mapping.test.ts`, `tests/integration/outlook-calendar-read.test.ts` (F-017) | T009 expected F-017's suites to pass unchanged, which cannot be: they hold the `$select` text and the exact list of `CalendarEvent` fields, and CR-F018-03 adds one to each. Only `iCalUId` / `sharedIdentity` added; no assertion removed | Outlook suites, under T009 |

| `tests/unit/register-pack-items.test.ts` (F-014), `interaction-pack-items.test.ts` (F-016), new `tests/support/capture-pack-change.ts` | Both compare today's seed with an earlier pack. The one setting row `access.hiddenFields` now differs by `captureItem.noteText`; only that entry is taken out before comparing (as F-019 did for its planted marker). **A reviewer should check this exception** | both files, 37 passed |

Added by T021 to T027:

| File | What and why |
|---|---|
| `services/bff/src/api/problem.ts` (F-006), `register-write-doors.ts` (F-014) | The `source_throttled` kind, and it is not a final (kept) reply |
| `tests/unit/outcome-unknown-problem.test.ts` (F-013) | The new kind added to its list of every kind, which the type check requires |
| `services/bff/src/api/me-access-route.ts` (F-006), `scripts/simulated-access-services.ts`, `scripts/local-system/system-definition.ts` | The user's own calendar for capture in the simulated start |
| `services/bff/src/interactions/entry-people.ts` (F-016) | `nameOnDate` exported and reused; no change in behaviour |

## Follow-ups found (not changed)

- `npm run probe` does not run the capture doors: `probeCaptureDoors` is run by `capture-ring-fence.test.ts` only. Wiring it into the command (`mocks/ring-fence-probe/probe.ts`) needs the seeded items of T020; TS-03 names the command.
- The locks have no "is it running" question; the matching run (T033, T056) will want one to answer `running`.
- `services/bff/src/api/access-settings-routes.ts` counts every business table for the impact preview as the service identity, capture tables included. The mock answers 0; in the real store that identity holds no privilege on them (data-model §8), so a person should check the preview in the sandbox, or a later change leaves the owner-only tables out.
- The mock's rule id RS-21 is now used by F-023 (append-only) and F-018 (owner-only).

## Test evidence

All **Observed** on 8 Dec in simulated mode. A run marked "before the fix" is followed by the rerun that cleared it.

| Command | Result |
|---|---|
| T007 area run (the T007 line above) | 64 files passed, 1 failed; 1,024 tests passed, 1 failed (CAP-C36), 2 todo |
| T008 area run (the T008 line above) | 131 files passed, 2 failed; 1,616 passed, 2 failed (CAP-C30, CAP-C36), 17 skipped, 2 todo |
| T009 area run (the T009 line above) | 40 files passed, 1 failed; 337 passed, 2 failed (CAP-C14, CAP-C16) |
| `npm run type-check`, `npm run lint`, `npm run build` | all passed |
| `npm test -- tests/unit tests/contract packages --maxWorkers=3` | before the fix: 459 files passed, 5 failed; 5,453 tests passed, 6 failed (CAP-C14, CAP-C16, CAP-C30, served-contracts, two pack-items) |
| the two pack-items files, after the fix | 37 passed |
| `npm test -- tests/security --maxWorkers=2` | before the fix: 103 files passed, 2 failed; 707 passed, 2 failed (CAP-C36, foundation-scan), 2 todo |
| foundation-scan and capture-access, after the fix | 36 passed, 1 failed (CAP-C30) |
| `npm test -- tests/system/risk tests/system/record tests/system/access --maxWorkers=2` | 30 files, 311 tests, all passed |
| `npm test -- services/bff scripts/check-token-use --maxWorkers=2` | 3 files, all passed |
| `npm test -- apps/web packages/design-tokens --maxWorkers=2` | 58 files, 477 tests, all passed |
| `npm test -- tests/integration tests/infra tests/scenarios --maxWorkers=2` | 261 files passed; 1,614 passed, 19 skipped, 2 todo |
| `npm test --` the other `tests/system` files, `--maxWorkers=2` | 67 files, all passed (with the 30 above: all 97 system files) |
| **After T017 (9 Dec)**: `npm test -- tests/unit tests/contract tests/security tests/system tests/integration --maxWorkers=3` | 914 files passed, 8 failed; 8,642 tests passed, 36 failed, 19 skipped, 4 todo. The 36: answer key missing (T020) 19 (parity 2, owner-only 1, access 1, roles 1, ring-fence 2, audit 6, access-log 6); doors not built or not yet listed 16; surface tests not yet written 1 |
| **After T017**: `npm run type-check`, `npm run lint`, `npm run build` | all passed |
| **T020 (9 Dec), whole suite** `npm test -- --maxWorkers=3`, with the pack generated under the old label 2.14.0 (so the identity seed is the reviewed GEN-020) | 991 files passed, 7 failed; 9,304 tests passed, 34 failed, 19 skipped, 4 todo. The 34: capture doors not built 31 (doors-served 16, audit 6, access-log 6, ring-fence 3); `access-mock-parity` and the `access-offline` run that repeats it 2 (fixed afterwards); the version assertion of `capture-pack` 1 (the temporary label) |
| `access-mock-parity` after the fix | 3 passed. `access-offline` was not run again |
| The capture probe's 324 non-refused attempts, counted by a temporary test | all `not-tested` (the door answers 501); none `reached` |
| **At 2.15.0**: `npm run generate`, `validate`, `reconcile`, `type-check`, `lint`, `build` | all passed |
| **At 2.15.0**: `npm test -- tests/unit/capture tests/unit/access-plants tests/unit/framework-pack-items tests/unit/records tests/contract/access-answer-key tests/security/access-mock-parity tests/contract/capture tests/unit/assistant-six-week` | 32 files, 460 tests, all passed |

After T027 (9 Dec, simulated, pack label 2.14.0, **Observed**):

| Command | Result |
|---|---|
| `npm test -- tests/unit tests/contract --maxWorkers=3` | 464 files passed, 2 failed: the `capture-pack` version assertion (held label) and one `count-by-organisation-type` case, which passed when its file was run alone (19 of 19) |
| `npm test -- tests/security --maxWorkers=3` | 107 files passed, 4 failed, all capture tests waiting for later doors |
| `npm test -- tests/integration --maxWorkers=3` | 250 files; 1,541 passed, 19 skipped, 2 todo |
| `npm test -- tests/system/...` in four parts | 105 files: 101 passed, 4 failed (18 tests: `capture-doors-served` 14, T045 2, T046 1, T055 1); 1,007 passed |
| `npm run type-check`, `lint`, `build`; `check_residency.py`; `check_graph_scopes.py` | all passed |

Not run: `npm run probe`, `tests/performance`, browser (e2e) tests, a security scan (gitleaks needs a person), Spectral (see T002). Residency and Graph-scope checks were not run: no region, service or scope changed.


## Reading notes by batch (T004 to T027)

**T021 to T027** (save an email or meeting, open it), in reading order:

1. `services/bff/src/capture/source-people.ts` and `fit-to-column.ts` — what is kept from a source, and how it is made to fit its two columns. No body is ever passed in.
2. `services/bff/src/capture/save-to-inbox.ts` — read `saveEmail` and `saveMeeting` from the bottom up to `createUnlessThere` (one item per source, under the lock).
3. `services/bff/src/api/capture-write-doors.ts` — each refusal's words, and the kept reply.
4. `services/bff/src/capture/item-review.ts` — opening an item; then `people-matching.ts` (`matchOf` is the whole rule) and `review-marks.ts`.
5. `tests/support/capture-calls.ts` — how the tests save, open and confirm.

**T018 to T020** (the pack), in reading order:

1. `data/synthetic/config/capture-plan.json` — every case: its messages, meetings, records and what each user should get.
2. `data/synthetic/capture-plan.ts` — how a name in the plan becomes a user id, a Graph id or a row id.
3. `data/synthetic/capture-answer-key.ts` — the key, built before the items.
4. `data/synthetic/capture-outlook-items.ts`, then `capture-items.ts` — messages and meetings, then record-store rows.
5. `tests/support/capture-pack-cases.ts` — one check per case; read it beside the plan. `tests/support/capture-answer-key.ts` (`captureCase`) is how other tests read the key.

Worth a second look: the F-017 seed-schema change for the large file, and the open question on emptying the two non-nullable columns.

**T010 to T017** (the switch, the door frame, logging and the probe), in reading order:

1. `services/bff/src/capture/calendar-matching-switch.ts` and `calendar-matching.ts` — matching is off unless a test turns it on; a decision is a new row, never an edit.
2. `services/bff/src/api/capture-doors.ts` — the route table, then the read doors.
3. `services/bff/src/api/capture-door-call.ts` (`asCaptureUser`) — the one check every capture door takes first.
4. `services/bff/src/api/capture-write-doors.ts` — headers and bodies; read its top comment before building a door with `once()`.
5. `services/bff/src/capture/capture-logging.ts` and `capture-locks.ts`.
6. `mocks/ring-fence-probe/door-registry.ts` (`probeCaptureDoors`) and `CAPTURE_SURFACES`.

**T004 to T009** (the store, access and calendar groundwork), in reading order:

1. `packages/canonical-model/schemas/` — the new columns and the four new tables. `x-owner-column` marks a table whose rows belong to one user.
2. `mocks/record-store/capture-owner-rule.ts` — the store's side of "one user only".
3. `packages/access-model/visibility.ts` (`isAnotherUsersRow`) and `decide-action.ts` — the hub's side of the same rule, asked before scope and level.
4. `services/bff/src/capture/capture-access.ts` — who may use capture, and the scope and level of their rows.
5. `services/bff/src/capture/capture-records.ts` — every capture read, always `user eq me`.
6. `connectors/outlook-calendar/mapping.ts` — `sharedIdentity` from `iCalUId`.

## Pack version held at 2.14.0 while building (coordinator, 9 Dec)

- Pack 2.15.0 creates generations GEN-021 and GEN-009-R11, which need review records a person writes under `governance/approvals/`. Until then the system refuses to start at 2.15.0.
- **ASSUMPTION**: tasks T021 onwards are built and tested with the version label held at 2.14.0. **Observed** `git diff 2f8e11e4` is empty for `seeds/sys-001.json`, `seeds/sys-001-changes.json` and `directory/generation-log.json`, so the two reviewed seeds load byte for byte as approved. The capture data is already in the other seeds. No review check is changed or bypassed.
- Put back for this: `config/pack.json`, F-006 `access-answer-key.schema.json`, the two F-009 contract schemas, `tests/helpers/pack-version.ts`, `tests/scenarios/f009/every-change-kind.yaml`.
- **Still to do for T020** (it stays unticked): raise those six to 2.15.0, `npm run generate`, a person writes the two review records, run the whole suite. `capture-pack.test.ts` "every seed records the new pack version" fails until then.
- **Observed** 9 Dec: `tests/system/start-command.test.ts` fails 2 tests with `EADDRINUSE 127.0.0.1:3000` (another process on this computer holds the port).

## The web screens (T035 to T037, T047 to T049)

### How to read this change

All in `apps/web/src/features/capture/` unless named.

1. `capture-registrations.tsx` — what capture adds to the shell, all loaded on demand; `CaptureSession.tsx` — the session tick, header count and timeline place.
2. `CaptureInboxPage.tsx`, `CaptureItemList.tsx`, `useInbox.ts` — the inbox.
3. `CaptureReview.tsx` (headline and which state), then `ReviewEditor.tsx` (confirm and discard), `ReviewForm.tsx`, `PeopleSection.tsx`, `AttachmentChoices.tsx`, `SourceCard.tsx`, `ReviewActionBar.tsx`.
4. `review-values.tsx` — what the boxes start with and what confirm sends; `useReview.ts` — reading the item and its original.
5. `capture-messages.ts` — every sentence; `capture-client.ts` — every call.

### Decisions taken by default

- **ASSUMPTION**: the web treats a user as a capture user when their navigation shows the capture inbox. A data steward has the backend right but no menu item, so gets no capture screens. **For the code gate.**
- **ASSUMPTION**: "Your profile" and `/profile` exist only for capture users.
- **ASSUMPTION**: words the contract does not give: "On since …", "Off", "Settings that apply only to you", "N items to confirm", the reasons a file is not saved, "This item changed. …", the load-failed lines, the source card's fact labels, and "Missing: names." after the role-missing sentence.
- **ASSUMPTION**: "Dismiss" asks the same question as "Discard".
- **ASSUMPTION**: "Add person" is offered for `not_known` only, not for a shared address or a colleague.
- **ASSUMPTION**: the Home count is a hook (`use-capture-home-card.tsx`) and not a `registerHomeCard` item, because a count has no trust facts.
- The plan's `ActionBar.tsx` is `ReviewActionBar.tsx`, so it is not confused with the shared `ActionBar`.
- No "Add notes" button yet (T062), so the empty inbox's words have none. Note text arrives with T061.
- **For the product owner**: in a local start with no staff list, the user's own address shows on a review as "Not a known stakeholder" with "Add person", which would add them as an external person.

### Edits to other features' files

- F-016 `PeopleGrid.tsx`: optional `title`, `searchLabel` and an organisation line for a row.
- F-014 `PersonForm.tsx`, `useCreateRecord.tsx`: the form can be used inside a dialog.
- F-051 shared components: new `Switch.tsx`, `Stepper.tsx`, `.select-list` and `.header-count` styles, `TextArea` takes `maxLength`. `design-system.md` section 8 is not edited (for a person).
- F-010 and F-051 shell and Home: capture sign-in, "Your profile", the "To confirm" card; the capture inbox is a built navigation item.
- Tests and lists that said the inbox was unbuilt: `navigation-catalogue.test.ts`, `design-home.spec.ts`, `design-shell-theme.spec.ts`, `shell-requests.spec.ts` (capture's reads and its two tick POSTs), `scripts/list-routes.ts` and `design-screens.ts` (capture screens in row 27, "any other screen").
- `package.json`: capture types added to `generate:api-types`; new script `test:e2e:capture-matching`.

## User Story 4 (T050, T051): "Already recorded"; and the user's own address

- T050, 9 Dec: `npm test -- tests/integration/capture-already-recorded.test.ts` — first run (**Observed**) 13 failed, 1 passed (the "same answer twice" case, since tightened to need a `confirmed` reply).
- Own address, 9 Dec: `tests/system/capture-people-matching.test.ts` new case failed first (`expected 'not_known' to be 'internal_colleague'`).
- T051, 9 Dec (**Observed**): the already-recorded, matching, confirm, dismiss, marks and audit files pass but for: the capture rate counts (T068), "attachment stored once" (T055), pasted notes (T061). `tests/e2e/capture-already-recorded.spec.ts`: CAP-11 failed first (the closed item stayed listed); then 2 passed, and the review, edit and inbox specs 20 passed.

Decisions taken by default:

- **ASSUMPTION** (own address): FR-004 and data-model §2.1 ("the user is kept in the list ... proposed as an internal person"): the signed-in user's own address with no register record is `internal_colleague` with no `personId`, so "Add person" is not offered. The words stay "Not a known stakeholder" (FR-004). Other addresses the register does not hold stay `not_known`, colleagues included: nothing in the spec lets the hub call them internal by their mail domain.
- **ASSUMPTION** (T051): opening again an item closed against a colleague's interaction gives the same `closed` answer (title and time from the interaction), since the contract says a repeat has the same effect. The user's own confirmed items stay 404.
- **ASSUMPTION** (T051): the check at confirm runs before the source and people checks, so a user held at "needs owner" is told that and not a confirm rule. `withIdentityLock` is in `capture-locks.ts` with the other locks.
- **ASSUMPTION** (T051): an item with no matched person closes (FR-020 "every person matched" holds with none).
- **For the code gate (pack gap)**: CAP-C16 "first links everyone" holds only before the internal-people sync. After it the second engager has a register record the seeded interaction PACK-INT-8001 does not link, so the answer is `needs_owner` (tested). Fixing it needs a pack change, not made (version held).
- `capture-audit.test.ts` (this feature, T013): "a close" now resets the records first, opens CAP-C16's own item (not the first listed), and its entry count leaves out the FR-045 "read" entry of the ring-fenced item. **A reviewer should check this.**

## User Story 5 (T052 to T059): attachments

Progress, 9 Dec (**Observed**):

- T052 to T054: `npm test -- tests/integration/capture-attachments.test.ts tests/integration/capture-waiting-attachments.test.ts tests/integration/capture-many-attachments.test.ts` — first run 25 failed (nothing stored; the retry door answered 501).
- T055, T056: the three files pass but for the two status-door and list-door cases, which went green at T058.
- T057: `tests/e2e/capture-interaction-documents.spec.ts` — 3 failed, 1 passed (the "no section" case) before T059.
- T058, T059: the e2e spec 4 passed. `npm test -- capture --maxWorkers=3`: 583 passed, 10 failed, all waiting for later tasks (pack version T020; pasted notes T061; capture rate T068, which includes the ring-fence probe's 30 `capture-rate` attempts; served-list and surface rows T078). F-016 and F-007 suites: 870 passed. Boundary, scan, bundle-size and start-command files: 98 passed. E2e: capture and interaction specs 46 passed, 1 skipped; the smoke set 55 passed, 2 skipped. `type-check`, `lint`, `build`, residency and Graph-scope checks passed. `gitleaks` not run (needs a person).

Changes outside capture's own files:

- **Local start only** (`scripts/simulated-access-services.ts`, `scripts/local-system/system-definition.ts`): the local backend had no working labels port, so every store would have ended "label not applied". It now has a SYS-010 mock run and CON-12 behind CON-05, in a second documents gateway (`documentStoreFor`) used by capture only; "View source" is unchanged. The labels mock knows one credential per run, so the run's credential stands in for the user's token (**ASSUMPTION**, simulated mode only). Nothing is built for sandbox or live: there `documentStoreFor` is absent and files stay waiting (fail closed). **A reviewer should check this.**
- `me-access-route.ts` (`documentStoreFor`), `interaction-client.ts` (`listInteractionDocuments`), `record-page-slots.ts` (a `documents` slot), `InteractionRecordPage.tsx` (draws it).
- Test support: `started-system.ts` (labels run, a second backend's parts for calls below HTTP, deleting a mail message) and `mocks/outlook-mail/mailbox-store.ts` (`remove`).

Existing tests changed (**a reviewer should check these**):

- `capture-confirm.test.ts` CAP-C01: the kept letter is now `stored`, not `waiting`.
- `capture-attachments-not-saved.test.ts`: runs the internal-people sync, without which CAP-C10 cannot be confirmed.
- `capture-access-log.test.ts`: the attachment status is asked about an interaction the owner may open (it asked about a random id, which the contract answers 404).

Decisions taken by default (**ASSUMPTION** each):

- F-007 takes only its own document types, so a file is sent to it as `formal-letter`; the hub's document record says "Correspondence" (data-model §12). The date is the email's received date in Canberra. Characters a library refuses become "-" in the file name.
- A mail `not_found` for the message or the file is `email_gone`. A label failure counts or not by its category (§11).
- The retry's counts are of the files it tried. A retry sent while the confirm is still storing answers `running`.
- A remainder row waits 10 minutes like the files the confirm tries, so a failed follow-up is finished by the first retry after that.
- An interaction with no document and nothing waiting has no "Documents" card.

Test limits (what TS-33 and TS-49 ask that was done differently):

- Retries at later times are sent to the door below HTTP with a chosen clock; the scenario engine cannot move the backend's clock, so IT-122 shows the ticks being answered and the store is made by a later retry.
- The 250 files are put on the seeded email in the mail mock, not in a test mail port. The pack has 6 active topics, not 10, so through the door the sets are 60, 60, 60, 60, 50; the 60, 60, 60, 60, 54 case stays in `capture-confirm-writes.test.ts`.
- "Restart" is not run as a restart: nothing about a waiting file is held outside its row, and each retry in these tests uses a new backend instance.

## CAP-C16 after the internal-people sync (settled 9 Dec)

- The code is right: FR-020 with data-model §2.1 counts the signed-in user in the comparison, and TS-30 asks `needs_owner` when the first leaves the second engager out (proved on CAP-C08).
- The pack was wrong: the key says only GOV-021 is matched on both copies, but after the sync EVO-001's own directory address matched too. The seeded interaction cannot link them: the sync gives their record a random id, and a third seeded internal person would break F-014's fixed set of two.
- Fix, in `capture-plan.json`: EVO-001 attends CAP-CAL-C16 under an address the register does not hold, as EVO-005 already does. `npm run generate`; pack stays 2.14.0; **Observed** `git diff 2f8e11e4` empty for `sys-001.json`, `sys-001-changes.json`, `directory/generation-log.json`.
- Test: "CAP-C16 after the sync" now expects `closed` (**Observed** failing `needs_owner` before the pack change). It replaces the earlier test that recorded the gap. **A reviewer should check this.** This replaces the "pack gap" note under User Story 4.

## User Stories 6 to 8 (T060 to T069)

Progress, 9 Dec (**Observed**):

- T060: `npm test -- tests/system/capture-notes.test.ts tests/security/capture-note-text.test.ts` — first run 20 failed, 1 passed (the pack's note is 500 words); `capture-notes.spec.ts` failed (no "Add notes").
- T061: the two files and `capture-audit.test.ts` — 31 passed.
- T062: `npm run test:e2e -- capture-notes.spec.ts` — 4 passed.

Decisions taken by default (T060 to T062), **ASSUMPTION** each:

- A new note's title is "Pasted notes" (the list still says "Notes added {date}"). The review's Title box starts empty, so the user names the record.
- The Notes box starts with the note text. Confirm keeps the user's edit; if no notes are sent, the note text is kept (FR-042 "carries it").
- Text of spaces only is refused.
- "Add notes" is offered to every capture user of the web; the backend says "Your role cannot add notes.". The browser cases for the refusal and the masked note change the reply, because the roles without the profile have no capture screens.
- Shared edit: none beyond capture's own files.

Progress, T063 to T066, 9 Dec (**Observed**):

- T063: `capture-packages.test.ts` failed (no packaging script); `capture-teams-sign-in.spec.ts` 3 failed; `capture-phone.spec.ts` 2 failed (no "Capture", nothing in More). "First action on Home" already passed: F-051's primary button.
- T064 to T066: both browser specs 7 passed; the package test passed; `npm run package:teams-app` wrote `dist/teams-app/`.

Decisions taken by default (T063 to T066), **ASSUMPTION** each:

- The environment profile has no hub web address (a new field is a schema change). The package script reads `SRIH_HUB_ADDRESS`, and without it names the placeholder `https://hub.hub-sim.example`. The Teams app id is the hub's web client id. Manifest version 1.17 and the icons' letter "S" are for the sandbox check ([Confirm]).
- When Teams cannot sign the user in, "Sign in" asks Teams again with its own prompt (a redirect cannot run inside the tab). A tab that offers no single sign-on uses F-004's sign-in.
- The add-in is not built (DEC-F018-13 open): the test holds that no add-in file or office.js address is in the web build or the Teams package.

Edits to other features' files (T063 to T066), for review:

- MSAL's nested sign-in code is in the same module as the standard one, so it joins the first load although only Teams uses it (about 3.2 KB over F-010's budget). Nothing was changed in the budget. Instead, parts that are only needed on demand now load on demand: the hover preview card (new `PreviewPopover.tsx`, moved out of `PreviewLink.tsx`, behaviour unchanged), the card's data mapping (`register/preview-data.ts`), the command palette (first Ctrl+K; `openAtStart`), the phone's More panel, and the Teams sign-in itself. `vite.config.ts` drops the modulepreload polyfill. `PreviewCard.test.tsx` imports the popover so it arrives under fake timers.
- `shared/records/useMayCreate.tsx` answers no, not an error, with no records session (the More panel uses it).
- `sign-in` has a new situation `teams_failed`; F-051's design screen list gained it.
- `tests/e2e/shell-faults.spec.ts`: the "no call within a minute" test now waits for capture's own start-up calls before it listens (it failed on every run since the session tick was added).

Progress, T067 to T069, 9 Dec (**Observed**):

- T067: `capture-rate.test.ts` — first run, before the code, 7 failed, 3 passed. `capture-rate.spec.ts` was not run before the card existed, so its failing state was not seen.
- T068: `capture-rate.test.ts` and `capture-access-log.test.ts` — 20 passed.
- T069: `capture-rate.spec.ts` passed. Screenshots of the notes dialog, a note review, the rate card, the phone views and the Teams sign-in failure were looked at; nothing needed a change.

Decisions taken by default (T067 to T069), **ASSUMPTION** each:

- The usual period is today in Canberra and the 90 days before it. The 366-day limit counts both end days.
- A "From" after "To" is refused as a bad request on the field `from`.
- When no meeting was matched, the card shows only "No matched meetings in this period.", with no zeros.
- `KpiStrip` (shared) now also takes a figure with its unit ("60%") and an optional test id.
- The access-log test reads the rate as the CAP-C34 user: the CAP-C31 owners have no rate rows, so there was nothing to log.

Checks after T069, 9 Dec (**Observed**, simulated):

- `npm test -- capture --maxWorkers=3`: 629 passed, 2 failed, both expected: "every seed records the new pack version" (label held, T020) and "listed as served" (T078).
- `npm test -- apps/web tests/unit tests/contract packages --maxWorkers=3`: 527 files passed, 1 failed (the same pack label test). Size budget: 2 passed.
- Browser: the capture specs with the sign-in, shell, register, form and style-guide specs 121 passed, 3 skipped; `test:e2e:capture-matching` 44 passed, 1 skipped.
- lint, type-check, build, `package:teams-app`, residency and Graph scope checks passed. Lint first found a `45vh` height in `capture.css` (now a spacing token; the dialog was not re-photographed), and type-check an extension missing on the Teams `import()`; both fixed.
- gitleaks not run (needs a person).

## Failures, AI off and injection (T070 to T072)

Progress, 9 Dec (**Observed**, simulated):

- T070: `npm test -- tests/integration/capture-faults.test.ts` — 25 cases (five modes, each: mail, calendar matching, meeting save and confirm, documents, records). The behaviour was already built, so planted faults were used: the alert at the second failed run and "throttled" reported as unavailable failed 2 cases of the throttled mode; plants removed.
- T071: `capture-ai-off.test.ts` and `capture-injection.test.ts` — 6 passed. Planted faults, each seen to fail and then removed: a question sent to the assistant; a capture module importing the assistant; an HTML body passed on unchanged; `dangerouslySetInnerHTML` on the source card.
- T072: one finding, on screen only. A confirm that failed showed F-013's general words, not the plan's. `capture-review-edit.spec.ts` failed first, then 8 passed. Its old expected sentence "The hub could not save this change." is replaced by the plan's words. The three test files together: 31 passed.

Decisions and limits (T070 to T072):

- **ASSUMPTION**: the plan's words "The hub could not check the email. …" are shown by the screen; the door still sends the contract's `source_unavailable` sentence. The two approved texts differ, so neither was changed.
- **For the code gate**: for a save while mail is down, slow or sends bad data, the plan says "Your email was not saved yet. Try again in a minute." and the contract's reason says "The original can't be opened right now." The door follows the contract; only a throttled save says the plan's words. No screen calls the save door while the add-in is not built.
- **Known limit**: in the calendar's `bad_data` mode the connector drops the one malformed event, keeps the rest and the run counts as successful (F-017). A real meeting that arrives malformed is therefore not offered later.
- The "restart" before the third failed run is two matching instances that share only the stored read point.

## Accessibility, pictures, speed and observability (T073 to T076)

Progress, 9 Dec (**Observed**, simulated):

- T073: `npm run test:e2e -- capture-accessibility.spec.ts` — 4 passed; no product finding. Planted faults (list items with no focus ring; muted text in the card's colour): 3 of 4 failed (focus ring; `color-contrast`); plants removed.
- T074: `npm run test:e2e:shots-capture` — 40 passed, then 2 passed (shipped default). 56 pictures, each opened and compared; fixes and remaining differences are in `evidence/pictures/comparison.md`. After the fixes: `npm test -- apps/web --maxWorkers=3` — 405 passed; capture, interaction, shell, risk-links, risk-form and smoke browser specs — 327 passed, 44 skipped; `npm run test:e2e:capture-matching` — 48 passed, 41 skipped.
- Design and accessibility browser specs (`design-`, `accessibility.spec`, `timeline-block`, `timeline-person`): 937 passed, 4 failed, 245 skipped. Three of the four were a real fault: the capture rate's date boxes on the profile page had no hub focus ring; fixed in `capture.css`. The fourth (`register-organisation-cards` at 320 px, contrast) passed when run again. Rerun of the capture and that register screen: 27 passed.
- T075: `npm run test:perf:capture` — 3 passed. Inbox 95th percentile of 20 loads 307 ms (limit 3 s; slowest, the first, 815 ms). With mail 10 s slow the review was usable in 816 ms and the original was given up after 28 s. The "can fail" case holds the list back past the limit; the slow-mail case failed with a planted fault (the review waiting for the original), then removed. Figures: `test-results/capture-performance.json`. `npm test -- tests/performance/bundle-size.test.ts` — 2 passed.
- Checks: `npm run lint`, `npm run type-check`, `npm run build`, `check_residency.py` (12 locations unrecorded, 0 problems), `check_graph_scopes.py` — passed. gitleaks not run (needs a person).
- **Open for T077**: `tests/security/foundation-scan.test.ts` fails on `const SECRET = "..."` in `tests/security/capture-note-text.test.ts` (an earlier batch's marked note, not a secret). Renaming the constant clears it; not changed here.
- T076: `npm test -- tests/system/capture-observability.test.ts` — 15 passed. No product gap was found, so no product code changed. Planted faults (the item's fields written to the output; a third part in the alert detail) failed the content and alert tests; plants removed.

**For the code gate** (**Observed**):

- **The pictures are in the previous theme.** F-052 (theme version 3 in code) is on the base branch, not in this one. Take and look at the pictures again after the merge. Expect to merge by hand in `shell.css`, `interactions.css`, `SecondaryButton.tsx`, `PeopleGrid.tsx` or `TopicChooser.tsx` if F-052 touched them.
- Edits to other features' files, for what the pictures showed: `PeopleGrid.tsx` and `TopicChooser.tsx` (short button words, full accessible names, side-by-side layout), `interactions.css`, `SecondaryButton.tsx` (optional `name`), `shell.css` (no "Ctrl K" mark below 1600 px while the header shows a count), `global-setup.ts` and `started-system.ts` (test helpers only).
- An item that can only be dismissed now shows no form. The calendar matching card no longer repeats "Off" under the switch.

## Screen and test fixes before T077 (9 Dec)

- Test first (**Observed**): `npm run test:e2e -- capture-review.spec.ts capture-notes.spec.ts capture-already-recorded.spec.ts` — 7 failed, 9 passed; after the changes `npm run test:e2e -- capture-` — 51 passed, 41 skipped (picture and switch-on cases). `npm test -- tests/security/foundation-scan.test.ts tests/security/capture-note-text.test.ts` — 10 passed. `npm run test:e2e:shots-capture` — 40 passed, then 2 passed.
- **ASSUMPTION** (CAP-16, CAP-17): one label, "Discard" (contract §2, and the question it asks), on every item; the word "Dismiss" of §3 names the same action. On a marked item "Discard" is first and primary, "Confirm and save" secondary. The `REVIEW_WORDS.dismiss` entry is removed. **For the product owner.**
- **ASSUMPTION** (long note): shown once, in the editable Notes box (FR-015, FR-042); the "Your notes" card says where it is. This differs from contract §2 point 3 ("A note shows its text"). **For the code gate.**
- `MaskedValue`: F-013 gives it no options; it is the value of a labelled field. The review now lays it out as F-013's other forms do (`span.form-label`). The word and sentence still share a line, as on every record page: the shared component, not changed.
- Existing assertions changed because the behaviour asked for changed (**a reviewer should check**): CAP-16 expected "Dismiss" first, now "Discard" first and primary; the note review expected the text in the "Your notes" card, now expects it only in the Notes box.
- `capture-note-text.test.ts`: the constant `SECRET` is now `NOTE_MARKER_SENTENCE`; the foundation scan is unchanged and passes.

## Residency, offline and security checks (T077)

- T077, 9 Dec 13:19: `npm test -- tests/unit/capture-residency.test.ts` — with the calendar connector's location planted as "Singapore" in `scripts/simulated-access-services.ts` 1 failed, 2 passed; plant removed, 3 passed (**Observed**).
- `npm test -- tests/security --maxWorkers=3`: 114 files, 759 passed, 2 todo, foundation scan included (**Observed**).
- `python3 governance/scripts/check_residency.py`: passed, 0 region problems, 12 locations not recorded in the catalogue. `check_graph_scopes.py`: passed, 0 problems (**Observed**).
- `gitleaks`: **not run** (refused to the agent; a person runs it).
- Offline: `npm test -- --config vitest.capture-offline.config.ts --maxWorkers=3` — 53 files passed, 2 failed; 623 tests passed, 2 failed (**Observed**): the pack label (T020, held at 2.14.0) and "listed as served" (T078). No connection to another host was refused.
- **ASSUMPTION**: the capture suites have their own offline config, `vitest.capture-offline.config.ts`, with the same blocker, not lines in `vitest.offline.config.ts`: that run is near its 600 s limit (F-050 T041 moved suites out for the same reason). No wrapper test was added, because it would have to leave out the held pack-version case.
- `lint` and `type-check` passed.

### Threats to tests and results (9 Dec, simulated; early warning only, R-06)

"Pass" means the named files passed in the security run, the offline run or the browser runs above.

| Threat | Tests (file names under `tests/`) | Result |
|---|---|---|
| T-01 other user reads | security/capture-owner-only, capture-ring-fence | Pass |
| T-02 other user writes | security/capture-owner-only; system/capture-opt-in | Pass |
| T-03 another's reference | security/capture-other-reference; system/capture-save-meeting | Pass |
| T-04 hidden person oracle | system/capture-people-matching | Pass |
| T-05 already-recorded oracle | integration/capture-already-recorded | Pass |
| T-06 calendar read without a request | integration/capture-it07, -opt-out, -r1; system/capture-matching-not-switched-on, -switch-start; e2e/capture-session-tick | Pass |
| T-07 private event | integration/capture-matching-rules; system/capture-save-meeting; contract/calendar-port-1-1 | Pass; real calendar: sandbox |
| T-08 note text leaks | security/capture-note-text, capture-access-log | Pass |
| T-09 no record of a step | security/capture-audit; system/capture-opt-in | Pass |
| T-10 calendar source through F-016's door | system/capture-confirm | Pass |
| T-11 two confirms | integration/capture-already-recorded; system/capture-confirm | Pass (one process only, R-01) |
| T-12 body or content kept | security/capture-no-body-stored; integration/capture-waiting-attachments | Pass |
| T-13 wrong folder or label | integration/capture-attachments, capture-waiting-attachments | Pass; real labels: sandbox |
| T-14 secret or permission in a package | unit/capture-packages (Teams) | Pass; add-in rows not applicable (DEC-F018-13) |
| T-15 other script in the add-in page | unit/capture-packages (no add-in file or office.js address in any build) | Not applicable (DEC-F018-13) |
| T-16 Teams sign-in fails open | e2e/capture-teams-sign-in | Pass; real Teams: sandbox |
| T-17 injected text acted on | security/capture-injection | Pass |
| T-18 exhaustion | integration/capture-matching-duplicates, capture-faults | Pass |
| T-19 oversized body | system/capture-notes, body-limit | Pass |
| T-20 read without a log entry | security/capture-access-log | Pass |
| T-21 scenario runs as the engine | integration/capture-it07 | Pass |
| T-22 real data or answer key loaded | unit/capture-pack | Safety checks pass; one assertion of the file fails (pack label, T020) |
| T-23 false success on a fault | integration/capture-faults; system/capture-save-throttled; contract/capture-parity | Pass; sandbox parity: a person |
| T-24 unlisted attachment | system/capture-confirm | Pass |
| T-25 app registration (OI-02) | e2e/capture-teams-sign-in | Hub side pass; registration not changed, sandbox check by a person |
| T-26 two items for one source | system/capture-save-email; integration/capture-matching-duplicates | Pass (one process only, R-01) |

| Privacy flow (LINDDUN) | Tests | Result |
|---|---|---|
| Save | system/capture-save-email; security/capture-other-reference | Pass; the add-in itself not applicable (DEC-F018-13) |
| Matching | integration/capture-it07, -matching-rules, -signed-out-gap, -opt-out, -r1 | Pass with the test switch on; shipped off |
| Opt-in | system/capture-opt-in; integration/capture-r1; security/capture-owner-only | Pass with the test switch on |
| Notes | security/capture-note-text; system/capture-notes | Pass |
| Attachments waiting | integration/capture-waiting-attachments | Pass |
| Capture rate | system/capture-rate | Pass |
| Already-recorded check | integration/capture-already-recorded | Pass |

## Scenarios and whole-feature checks (T078)

Progress, 9 Dec (**Observed**, simulated):

- `npm test -- tests/integration/capture-scenarios.test.ts`: 7 passed. With two faults planted (dismissed items offered again; reading from the opt-in time) 1 failed, 6 passed; both removed.
- The capture contract moved to `SERVED_CONTRACTS`; TS-02 (`capture-doors-served`) and TS-03 (`capture-ring-fence`) pass.
- `npm run probe`: `result=incomplete` (as designed with no plans): document and Outlook doors pass; record and assistant doors not tested; webhook door not run. Capture doors are probed by `capture-ring-fence`, not by this command.
- Full `npm run test:e2e`, once, in one background run: 1442 passed, 3 failed, 438 skipped (46.1 min). All three were faults of this feature:
  - Two palette tests (`framework-list`, `framework-record-page`): the palette's code was fetched only at the first Ctrl+K, so its list was empty at first. It is now fetched as soon as the shell shows (`Shell.tsx`, `useCommandPalette`); still outside the first load.
  - `design-shell-theme` "long page name": with a count in the header the bar took a second line at 1280 px. It passed alone and failed after the capture specs, which leave the user an item. New test in `capture-inbox.spec.ts` (failed at 1280 first); fixed in `shell.css`.
- Failed files again, with the capture and shell specs: 296 passed, 1 failed, 43 skipped. The one was `shell-frame` meeting the sign-in mock's "busy" answer; `shell-frame` and `shell-teams` then: 24 passed. The full suite was not run again after the two fixes.
- `npm run test:e2e:capture-matching`: 53 passed, 41 skipped.
- **ASSUMPTION** (header): from 1200 to 1365 px, while a count shows, the search box is an icon button (as on a phone). **For the product owner**; look again after the theme version 3 merge.
- The one `record-door-conventions` failure is closed by the key on the two tick doors (see "Decisions taken by default"). Test first (**Observed**): `capture-tick-keys` and `record-door-conventions` 5 failed, 7 passed; `capture-tick-replies` 7 failed. After the code, `npm test -- capture-tick-keys capture-tick-replies record-door-conventions capture --maxWorkers=3`: 706 passed, 1 failed (pack label, T020). The new browser case in `capture-session-tick.spec.ts` failed with the web's key planted out, then 4 passed.
- T078 closed, 9 Dec (**Observed**): `capture-scenarios`, `capture-doors-served` (16 operations) and `capture-ring-fence` (TS-03), 55 passed; `npm run probe` `result=incomplete` as above; `npm run test:e2e:capture-matching` 53 passed, 41 skipped; tracked `test-results` restored. The full browser run above was not repeated.

## NFR verification (T080)

Progress, 9 Dec: every row of `nfr-verification-plan.md`. "Offline run" is `npm test -- --config vitest.capture-offline.config.ts --maxWorkers=3`, run again after T078: 631 passed, 1 failed (pack label, T020) (**Observed**). All results are simulated: early warning only.

| NFR | Run | Result |
|---|---|---|
| NFR-001 (TS-43) | Offline run | Pass but for the held pack label |
| NFR-002 (TS-44) | `capture-residency` (in the offline run); `check_residency.py` | Pass; hosted location at F-011 |
| NFR-003, NFR-PERF-02 (TS-45) | `npm run test:perf:capture` | 3 passed; 95th percentile of 20 loads 310 ms (limit 3 s) |
| NFR-PERF-07 (TS-12, TS-47) | Offline run; `test:e2e:capture-matching` | Pass with the test switch on; **not delivered while shipped off** |
| NFR-PERF-10, AVL-10, AVL-11, INT-03 (TS-04, 06, 12, 17, 30, 33, 37, 38, 49) | Offline run | Pass |
| NFR-SEC-A07, PRV-03, PRV-04 (TS-05, 10 to 14, 26, 27, 48) | Offline run; security run (T077) | Pass; real token path: sandbox |
| NFR-RF-01, RF-04 (TS-03, TS-25) | Offline run; `npm run probe` | Pass; probe incomplete as above |
| NFR-UX-01, 04, 05, 06, 09, 10 (TS-35, 37, 40, 41) | Full browser run; pictures | Pass; independent audit at F-036 |
| NFR-UX-02 | Real clients | **Not run** (a person, sandbox) |
| NFR-AI-08 (TS-39) | Offline run | Pass |

- `pipeline/proposed/ci-f018-additions.yml` and `F-018-handoff.md` written (the sandbox note is in the hand-off).
- Last checks after the browser fixes (**Observed**): `build`, `lint`, `type-check` passed; `npm test -- tests/performance/bundle-size.test.ts apps/web tests/security/foundation-scan.test.ts` 413 passed. gitleaks not run.

## Architecture checked against the code (T079)

- T079, 9 Dec: documents only. Task text says `architecture.md` §16; F-018's section is **§17** (renumbered on a merge).
- Module found for each step (**Observed** by reading the code; modules under `services/bff/src/` unless named):

| Sequence | Modules | Result |
|---|---|---|
| S1 save an email | `api/capture-write-doors.ts`, `capture/save-to-inbox.ts` (`saveEmail`), `capture/inbox-items.ts`, `capture-locks.ts` | Updated: `source_unavailable` and the 250-attachment limit. The add-in caller is not built |
| S2 save a meeting | `capture/save-to-inbox.ts` (`saveMeeting`) | Updated: no `readChosenEvent` |
| S3 opt in and out | `capture/calendar-matching.ts` (`currentDecision`, `setDecision`, `writeDecision`) | Matches |
| S4 matching run | `capture/calendar-matching.ts` (`runMatching`), `cancelled-meetings.ts`, `meeting-windows.ts`, `meeting-offer.ts`, `read-point.ts` | Updated: cancellations first; item and rate record are two writes; read point saved once a run |
| S5 open, already recorded | `capture/item-review.ts`, `already-recorded.ts` | Matches |
| S6 confirm | `capture/confirm-capture.ts`, `confirm-source.ts`, `confirm-writes.ts`, `waiting-attachments.ts` | Updated: the checks before and inside the kept reply; RS-05 timing |
| S7 retry | `capture/waiting-attachments.ts`, `waiting-row.ts`, `store-attachment.ts` | Matches |
| S8 Teams sign-in | `apps/web/src/features/sign-in/nested-app-sign-in.ts`, `capture/capture-session-tick.ts` (web) | Updated: "Sign in" asks Teams again |

- `connectors/outlook-calendar/SPEC.md`, `connectors/record-store/SPEC.md` and `mocks/record-store/SPEC.md` already say what was built; not changed.
- ADR statuses stay "Proposed (G3)": a person records approval. ADR-F018-05 and `change-requests.md` gained an "As built" note.

## Run book and release notes (T081)

- T081, 9 Dec: `docs/runbook-f018.md` and `docs/release-notes/F-018.md` written (documents only).
- Checked (**Observed**, by text search): all 12 out-of-scope ids and FR-001, 006 to 009, 012, 020, 023, 038, 039 appear in the release notes, each with its carrier or decision; each `npm run` command in the run book is in `package.json`.
- The base branch `chore/sdd-factory-setup` has moved (theme version 3). It was not merged.

## Every other feature's file changed

From `git diff 2f8e11e4`: changed files outside `specs/018-capture/`. Why each was changed is in the tables of the batches above. Files this feature added are not repeated here, except where they sit in a shared place.

| Area | Files |
|---|---|
| Web, shell and sign-in | `app/App.tsx`, `main.tsx`, `vite.config.ts`; `features/shell/components/`: `BottomBar`, `CommandPalette`, `MorePanel`, `Shell`, `UserMenu`, `pages/HomeBoard`, `pages/HomeRowCards`; `features/sign-in/`: `components/SignInPage`, `sign-in-deps`, `sign-in-messages` (all under `apps/web/src/`) |
| Web, interactions and register | `features/interactions/`: `InteractionRecordPage`, `PeopleGrid`, `TopicChooser`, `interaction-client`, `interactions.css`; `features/register/`: `PersonForm`, `register-session`, `useCreateRecord`, new `preview-data` |
| Web, shared | `shared/components/`: `PreviewCard`, `PreviewCard.test`, `PreviewLink`, `SecondaryButton`, new `PreviewPopover`; `shared/records/`: `home-card-registry`, `record-page-slots`, `useMayCreate`; `shared/shell/shell.css`, `shared/situation.ts`; `shared/theme-components/`: `KpiStrip`, `form-fields`, `form.css`, `theme-components.css`, new `Switch`, `Stepper`; new `shared/direct/msal-host-app` |
| Backend | `server.ts`, `start-backend.ts`; `access/access-reads`, `access/record-facts`; `api/`: `interaction-write-doors`, `me-access-route`, `problem`, `register-write-doors`; `interactions/`: `entry-people`, `source-reference`, `source-view`, new `confirmed-write` |
| Connectors and packages | `connectors/outlook-calendar/` and `connectors/record-store/` (mapping, port, connector, `SPEC.md`); `packages/access-model/`: `decide-action`, `index`, `kind-classes`, `visibility`; `packages/canonical-model/`: `schemas.ts`, `table-rules`, `types`, `capture-item` and `interaction` schemas, four new schemas; `packages/navigation-catalogue/` |
| Mocks | `outlook-calendar/` (`SPEC.md`, `calendar-store`, `engine-intake`, `server`); `outlook-mail/mailbox-store`; `record-store/` (`SPEC.md`, `change-set`, `columns`, `draft-rule`, `operation-context`, `operations`, `record-rules`, `role-rights-copy`, `scope-change`, `store`, new `capture-owner-rule`); `ring-fence-probe/door-registry`; `scenario-engine/` (`event-catalogue`, `run-controller`, `target-map`, `user-actions`) |
| Data pack | `data/synthetic/`: `access-answer-key`, `records-answer-key`, `calendar-forms`, `mail-forms`, `outlook-seed-common`, `generate-pack`, `hub-records`, `types`, `config/seed-routing.json`, the regenerated answer keys, `generated/` files and seeds `sys-002`, `sys-006`, `sys-021` |
| Other contracts | F-005 `record-store-webapi.openapi.yaml`, `records-seed.schema.json`; F-017 `mail-seed.schema.json`, `outlook-calendar-graph.openapi.yaml`; F-043 `scenario.schema.json`; F-048 `local-pack.schema.json` |
| Scripts and docs | `package.json`; `scripts/`: `list-routes`, `local-system/served-contracts`, `local-system/system-definition`, `simulated-access-services`; `docs/architecture/architecture.md` |
| Tests | `contract/outlook-seeds`; `e2e/`: `design-home`, `design-screen-states`, `design-screens`, `design-shell-theme`, `global-setup`, `shell-faults`, `shell-requests`; `helpers/backend-harness`, `helpers/started-system`; `integration/outlook-calendar-read`; `security/access-mock-parity`, `security/ring-fencing-surfaces`; `support/`: `access-settings-fixtures`, `outlook-mock-client`, `records-fixtures`; `system/body-limit`; `unit/`: `access-plants`, `event-catalogue`, `framework-pack-items`, `interaction-pack-items`, `outcome-unknown-problem`, `outlook-calendar-mapping`, `record-store-mapping`, `records-answer-key`, `records-mock-access-decision`, `register-pack-items`, `shell/navigation-catalogue` |

## Closing checks (T082; not ticked)

9 Dec 2026, simulated, **Observed** in this run:

| Check | Result |
|---|---|
| `npm run build` | passed |
| `npm run lint`, `npm run type-check` | passed (after the last edit) |
| `npm test -- --maxWorkers=3`, once, whole suite (one background run, 53 min) | 1,039 files: 1,036 passed, 3 failed; 9,719 tests: 9,689 passed, 3 failed, 23 skipped, 4 todo |
| The 3 failures | `capture-pack` "every seed records the new pack version" (T020's, expected); `start-command` fr_001 and fr_002 and the `tls-web-dev-server` file, which failed in the full run on the ports of this computer (as noted under the pack label) and passed alone: 2 files, 9 tests |
| `npm test -- tests/security` | 114 files, 759 passed, 2 todo |
| `check_residency.py` | passed, 0 region problems, 12 locations not recorded |
| `check_graph_scopes.py` | passed, 0 problems |
| `check_traceability.py --feature 018 --stage implement` | **FAILED**. No requirement without a task, no task without an ID. 12 requirements first had no test. Six are delivered and tested but were not named in their tests; they are now named in the test headers (FS-CAP-06 `capture-confirm`, FS-CAP-09 `capture-attachments`, FS-CAP-10 `capture-rate`, SYN-MSY-05 `capture-already-recorded`, SYN-MSY-08 `capture-people-matching`, SYN-MSY-11 `capture-save-meeting`). Six remain: FS-AIC-04, FS-ROL-03 (F-020), FS-NOT-06 (F-032), FS-R2-08 (Release 2), NFR-PRV-01 (compliance owner's review), NFR-UX-08 (F-036). The spec's coverage table marks each out of scope and the release notes name its carrier. No test was written only to name them, as F-017 recorded for the same ids |
| gitleaks | **not run** (a person) |

**Settled by the coordinator, 9 Dec (decision, not left waiting):** the six ids are out of scope by the spec and carried by other features. T081 requires "check every listed id appears with its carrier", so `tests/unit/capture-release-notes.test.ts` now checks each of the twelve carried ids against its carrier in `docs/release-notes/F-018.md` (seen failing once with a wrong carrier planted, then removed; 12 passed). It names the six, so `check_traceability.py --feature 018 --stage implement` now says **TRACEABILITY PASSED** (**Observed**). That test carries real evidence: it is T081's own check. T082 is ticked. The only other failures are the pack label (T020) and two port-contention files that pass alone.

The G5 pack still needs T002's recorded 0-error Spectral run (refused to the agent). T020 (pack label and the two review records) is still for a person.


## Replies checked against the contract (coordinator, 9 Dec)

- `tests/system/capture-responses-match-contract.test.ts` (4 tests): every success reply of the 16 doors, and the 400, 401 and 404 refusals, are validated with Ajv 2020 against the response schema of `capture-bff.openapi.yaml` (references followed; every object refuses undeclared properties). **Observed** first run 4 passed; with `more` renamed in `CaptureCount` (planted) the test failed with `/ must NOT have additional properties` (`getCaptureCount 200: {"newCount":1,"more":false}`); plant removed, 9 passed with `capture-bff-contract.test.ts`.

## Continuation run, 9 Dec 2026 (stopped: T002 and T020 open)

- **T002 (Observed):** `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/018-capture/contracts/capture-bff.openapi.yaml --ruleset .spectral.yaml` was refused permission in this run. Result: `not run`. Box left unticked, as the task says. The coordinator needs to run it and record the error count (must be 0).
- **T020 (Observed):** blocked, two reasons. (1) The task starts with merging the base. `chore/sdd-factory-setup` is 134 commits ahead of this branch, and a merge is a commit, which the implement guardrails forbid. (2) `data/synthetic/config/pack.json` already reads `2.14.0`; the task text and DEC-F018-09 name 2.13.0 on a 2.12.0 base. The right version after a merge is a G03 question for a person, not a choice for the implementer.
- No other task is unticked. Nothing else was changed in this run.

## Coordinator at the convergence gate, 9 Dec 2026 (DLG-001)

- **T083 / T002 (Observed, coordinator ran it):** `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/018-capture/contracts/capture-bff.openapi.yaml --ruleset .spectral.yaml` gives **0 errors**, 20 warnings, 0 infos, 0 hints. Every warning is `operation-tags` or another non-error rule; nothing to fix for the 0-error target. Tick T002 and T083.
- **T085 / T077 (Observed, coordinator ran it):** `gitleaks git . --config .gitleaks.toml --log-opts="171a6f25..HEAD" --redact` on this branch before the base merge (66 commits): **no leaks found**. Tick T085; T077 has its scan result.
- **T084 / T020, the G03 decision (coordinator, DLG-001):** merge the base, then take pack **2.15.0** (DEC-F018-09, next minor after the base's 2.14.0).
  - Base merged at `28e30c66` (134 commits: F-052, the owner palette FU-F052-06, F-016 follow-ups). Conflicts resolved: `BottomBar.tsx` keeps the capture place and F-052's Home current state; `design-screens.ts` keeps the capture and risk dialog entries; `architecture.md`: F-052 keeps section 17, **F-018 is now section 18**. Type-check and lint pass after the merge.
  - Pack raised at `2d681d98`: `pack.json` 2.15.0, the three schema pins (F-006 access key, F-009 change key and change records) 2.15.0, `npm run generate`, `validate` and `reconcile` pass.
  - The identity seed (GEN-021, `0213c6a0a54d…`) and change records (GEN-009-R11, `304274b944f1…`) differ from the base only by version and generation labels, and are byte-identical to F-021's at 2.15.0.
  - **Left for the implement run:** once the product owner's two review records are on this branch, run `npm run generate` (the log takes the record hashes), make `capture-pack` "every seed records the new pack version" pass, run `npm test -- --maxWorkers=3`, then tick T020 and T084.
- **T086:** left for the implement run (re-run `start-command` fr_001, fr_002 and `tls-web-dev-server` in the whole suite).

## Convergence round 2 (implement run, 9 Dec)

### Progress
- T002, T083, T085 ticked from the coordinator's recorded Spectral (0 errors) and gitleaks (no leaks) results (Observed by the coordinator, above).
- T020 / T084 (Observed): `npm run generate` (pack 2.15.0), `npm run validate`, `npm run reconcile` clean. `tests/helpers/pack-version.ts` `BASE_PACK_VERSION` raised to 2.14.0 so `PACK_VERSION` is 2.15.0; `data/synthetic/config/directory-changes.json` `reviewRecordId` raised to GEN-009-R11 so the F-009 generator builds the committed change records. `npm test -- capture-pack`: 71 passed. `npm test -- f009-pack`: 25 passed.
- Checks (Observed): `npm run build`, `lint`, `type-check`, `check_residency.py` (0 problems, 12 unrecorded), `check_graph_scopes.py` (0 problems) pass.
- Whole suite `npm test -- --maxWorkers=3`: 9,852 tests, 9,824 passed, 5 failed. Four were the F-009 pack label above and its two wrapper suites (TS-31, T-OFF-01); the F-009, TS-31 and T-OFF-01 files now pass when re-run on their own. `start-command` fr_001, fr_002 and `tls-web-dev-server` passed in the whole run (T086 evidence).

### Open: first-load budget (not ticked: T020, T084, T086)
- `tests/performance/bundle-size.test.ts`: first load is **174,097** bytes gzip against the budget **173,532**, 565 bytes over. It passed earlier in this feature (see "Size budget: 2 passed"), so the base merge or a later F-018 change moved it. F-018's first-load parts are `capture-sign-in`, `capture-registrations`, `use-capture-home-card` and the header count.
- I did not raise the budget (an F-010 NFR-PERF-02 threshold) and did not rework shell code outside a task. Options for a person: (1) load `CaptureShellParts` and `use-capture-home-card` on demand (recommended, as F-052 did for the palette); (2) raise the budget by 565 bytes with an ADR and a G3 change request.
- Until then T020, T084 and T086 stay unticked because their whole-suite criterion is not met.

### How to read this change
Two one-line version raises (`pack-version.ts`, `directory-changes.json`) make the tests follow pack 2.15.0 and review GEN-009-R11. Everything else is ticks in `tasks.md` and this note.

## Continuation run 3 (9 Dec, 18:00): the first-load budget, option 1 tried

- **Plan documents updated:** none in this run. G3 reads STALE for `plan.md`, `data-model.md`, `capture-bff.openapi.yaml` and `capture-screens-ui.md` because T002 and T003 told the implementer to update them. This is expected; a person re-approves at the code gate.
- **Option 1 (load the Home card's client on demand) does not help (Observed).** A throwaway test listed the first-load chunk: one file, `index-*.js`, 174,097 bytes gzip. It holds none of `capture-client`, `capture-messages` or the Home card's words ("to confirm", "Open capture inbox", "items/count", "/api/v1/capture", "Calendar matching": all 0). Home is already loaded on demand. I made the edit anyway: first load went to 174,104 (7 bytes worse), so I reverted it and deleted the throwaway test.
- **What F-018 does keep in the first load:** the "Capture inbox" menu entry, `CaptureSignInProvider`, the registrations in `capture-registrations.tsx` and their wiring in `Shell.tsx`, `UserMenu.tsx` and `BottomBar.tsx`. That is small, so the 565 bytes over budget (173,532) may come from the base merge as much as from F-018. Not measured: a base-only build was not run.
- **Still for a person (G03):** (a) raise the F-010 NFR-PERF-02 budget by 565 bytes with an ADR and a G3 change request, or (b) name which shell code to slim. I did neither: both change an approved threshold or shell code outside a task. T020, T084 and T086 stay unticked for that reason only.
- Checks this run (Observed): `npm run build`, `lint`, `type-check` pass. `bundle-size` "is not above the budget" fails (174,097 > 173,532); its second test passes. Whole suite not re-run: no source changed since the previous run's 9,824 of 9,852.

### How to read this change
Notes only. No source file differs from the previous run's commit.

## Fix-failures round (9 Dec, 18:08)

- **Observed:** `.sdd-verify/verify.log` has no failure markers; it stops mid-run (the suite was likely cut off under load). Re-running the one known failing file, `npm test -- tests/performance/bundle-size.test.ts`, fails with 174,097 > 173,532 (565 bytes over). The file's second test passes.
- **No change made.** The only fixes are raising the F-010 NFR-PERF-02 budget (needs an ADR and a G3 change request) or slimming shell code outside a task. Both are a person's decision (see "Continuation run 3" above). No test was weakened or skipped.

## Coordinator, 9 Dec 2026 about 18:20: first-load budget (CR-F018-08, ADR-F018-07)

- **Owner decision** in chat: "Raise budget, follow-up". The byte budget in `tests/performance/bundle-size.test.ts` is now 180,000 bytes gzip.
- **Observed:** base `3a13a75e` measures 172,326; this branch 174,097. The growth is MSAL nested app authentication (Teams single sign-on, FR-026) sharing a module with the sign-in every user loads (source maps of both builds).
- **Observed:** `npm test -- tests/performance/bundle-size.test.ts` passes (2 of 2) with the new budget. T020, T084 and T086 can be ticked once the whole-suite result (9,824 of 9,852, the rest passing alone) stands with this file passing.
- Follow-up **FU-F018-01**: trim the first load before F-036 G4.
- **Observed (coordinator, after the second base merge `b56277fb`):** a batched re-run of 18 files had 4 files fail under load (`access-offline`, `records-offline`, `register-offline`, `identity-seed-review`, `records-mock-access-decision`); each passed when run on its own (16 tests, then 2, 3 and 1 offline tests with one worker). DEC-TEST-LOAD-01.

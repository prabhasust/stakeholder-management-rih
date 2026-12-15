# Test strategy (D07) — F-021 Commitments and obligations

**Ready for review.**

## Rules

- **Test first (constitution 1.6.0 P10).** Each TS row becomes a task that writes the failing test and runs it. The task
  records the failing run (command and failure seen) as **Observed** evidence, and only then is the code written. A test
  written after its code, or never seen to fail, is reported as a P10 gap, never as a pass.
- **Answer key, counted.** All data comes from the pack (pack 2.15.0, T = 2026-12-01, a Tuesday) and the commitment
  answer key (`data/synthetic/answer-key/commitment-answer-key.json`, FR-033), with no hand-written fixture. A test that
  checks seeded records takes its expected results from the answer key. It never takes them from values typed into the
  test, a made-up record or the generator's own rules. It counts the answer-key cases it ran and fails when the count
  is zero.
- **Served when started.** Every door, screen and the reminder check is reached through the system started by the one
  start command (`tests/helpers/started-system.ts` `startSystem`; `npm run start:local`). Every read door is also run by
  the access probe.
- **Faults.** The five fault modes (`mocks/shared/fault-modes.ts`): `down`, `slow` (10-second delay), `throttled`
  (HTTP 429 with `Retry-After`), `bad_data`, `duplicate`. They are set with the records mock's fault switch of
  `startSystem()` (`PUT /v1/mock-runs/{runId}/fault`).
- **Mocks are early warning, not proof** (NFR-003, NFR-INT-11). Sandbox runs are a person's (`quickstart.md` §4).
- "Each seeded user" means every persona in `data/synthetic/generated/seeded-hub-users.json` that the answer-key entry
  names.

Suites (existing): Vitest `tests/unit`, `tests/contract`, `tests/system`, `tests/security`, `tests/integration`;
Playwright `tests/e2e`, `tests/performance`.

## Test list

| ID | Requirement | Level | File | What a caller observes: pass | Fails first because / fail | Data |
|---|---|---|---|---|---|---|
| TS-01 | P5; FR-035 | contract | `tests/contract/commitment-bff-contract.test.ts` | **First task.** `commitment-bff.openapi.yaml`, `reminder-schedule.schema.json` and `commitment-answer-key.schema.json` parse. Every cross-file `$ref` into F-006, F-013, F-014, F-016 and F-023 resolves. F-013's convention rules RDC-01 to RDC-12 report 0 findings (contract added to `record-door-conventions.test.ts`). Every object schema sets `additionalProperties: false`. Every operation lists 401, 429 and 503, and each one with an access decision lists 403. Door replies validate structurally and refuse undeclared properties | No contract file is loaded yet / parse error, unresolved `$ref`, finding, missing response | — |
| TS-02 | FR-035; P10 | system | `tests/system/commitment-served.test.ts`; door inventory | Each of the 15 operations answers through `startSystem()` (never 501 `not_built`, nor 503 without a fault). The door inventory lists exactly them under `/api/v1/commitments`. `/my-commitments`, `/my-commitments/board`, `/my-commitments/<id>`, `/my-commitments/new` and `/my-commitments/removed` are served by the started web app. The started background service runs the reminder check through job control (counts only) | Routes not wired / unwired operation, extra route, unserved page | answer-key ids |
| TS-03 | FR-027, FR-035 | system | `tests/system/access-probe-commitments.test.ts` | `RECORD_DOORS` gains `commitment-list`, `commitment-board`, `commitment-one`, `commitment-summary` and `commitment-removed` under `records-interface`. Run through `runProbeCli --record-doors` for each seeded user against targets that user may not open: every attempt is refused or comes back without them; exit 0 | Doors not in the registry / a hidden commitment's id or title in a reply | `COM-CANARY`, `COM-RESTRICTED`, `COM-RETAIL-OVD` |
| TS-04 | FR-027; Story 5 sc. 9; Story 7 sc. 4; SC-006; IT-30 | security | `tests/security/commitment-ring-fence.test.ts` | Sweep over list, board, keyword search, page, summary, removed list, timeline entries, register lists and the reminder answer, for each seeded user. `COM-CANARY`'s phrase and the placeholder canaries (`CANARY-N2-COM-*`) never reach a user outside their scope. A Network user's direct link to `COM-CANARY` gets a 404 body byte-identical to a random id's. `total`, `groupTotals`, column totals, `dueThisWeek` and `dueSoonTotal` count visible commitments only. The surfaces are in `COMMITMENT_SURFACES` with `builtBy: "F-021"` (`tests/security/ring-fencing-surfaces.ts`) | Surfaces not listed / canary seen, body differs, count includes a hidden commitment | `COM-CANARY`, `COM-RETAIL-OVD`, `COM-RESTRICTED` |
| TS-05 | CR-F021-01; FR-007, FR-011, FR-029 | contract | `tests/contract/record-store-f021.test.ts` | Records mock and CON-08: `status` outside the four values → refused `bad_data` (RS-08); create without `dueDate` or `status` → refused; `removal` set and cleared with `state`; restore of a removed commitment allowed (RS-12 extended); `commitment-history` rows can be created and read, but update and archive are refused for every identity (RS-22); `listRelated` returns `consulted` and `informed` | The schema and the mock lack these / any rule not applied | answer-key commitments |
| TS-06 | FR-001, FR-002; Story 1 sc. 1, 4, 5; SC-001 | system | `tests/system/commitment-create.test.ts` | Create and update by each persona as F-006 rights say (Engager own only; Executive, Approver, Relationship Owner alone refused). A refused write leaves the store unchanged (reread). A new commitment carries the chosen team and level. FR-032 item 12 inputs → 400 naming the field: each required field empty (title, made by, owner, due date, status), a title of 201 characters, a due date that is not a date (`bad_date`), a made-by value off the list, the status "Overdue" (`not_on_list`). Empty description, consulted, informed and source → 201 | No door / an invalid input accepted, wrong field, store changed | item 12 inputs |
| TS-07 | FR-003; Story 1 sc. 2, 3 | system + e2e | `tests/system/commitment-from-interaction.test.ts`, `tests/e2e/commitment-from-interaction.spec.ts` | An interaction's `followUpPlaces` holds `add-commitment` for a user who may create commitments, and not for an Executive. "Add commitment" opens S-4 with the source set and each person linked with the role they held. A person removed before saving is not linked. The timeline's "New commitment" shows only to a role that may create | Nothing is registered / place shown to a refused role, wrong pre-links | `COM-C6-1` to `COM-C6-3` |
| TS-08 | FR-004; Story 1 sc. 6; edge case (two board moves) | system | `tests/system/commitment-idempotency.test.ts` | The same `Idempotency-Key` twice gives one commitment, and the second reply comes after a fresh access decision. A repeat by a user refused since then is refused and logged (P7). Two `changeCommitmentStatus` calls at once on one version give one 200 and one 412, and the board then shows the first move. A stale `If-Match` on every write door → 412, other change intact | No idempotency / two commitments, overwrite, kept reply to a refused caller | `COM-PAGE-01` |
| TS-09 | FR-005; Story 2 sc. 1, 2; SC-006 | system | `tests/system/commitment-owner.test.ts` | Owner change to each answer-key user: allowed for users who may open and edit the commitment as owner. `owner_cannot_own` for Executive-only, Approver-only, Relationship-Owner-only and a user who may not open it, with the earlier owner kept. After a change, the earlier owner's "own" edit is refused and the new owner's is allowed. One `owner` history row records who, when, the earlier owner and the new one | No rule / any rule broken, row missing | `COM-OWN-*`, `COM-OWNER-CHANGED`, item 12 owner inputs |
| TS-10 | FR-006; Story 2 sc. 3 to 6; SC-006 | system | `tests/system/commitment-consulted-informed.test.ts` | Hub users who may open the commitment are saved and shown. A non-hub-user id and a hub user who may not open it each give 400 `name_not_allowed` with byte-identical bodies (only `field` differs between the two lists). A named user who could not open it before still cannot (404 on `getCommitment`). A named user who loses access is not shown to viewers who may not see them | No door / different bodies, access granted, hidden name shown | `COM-RACI`, item 12 name inputs |
| TS-11 | FR-007 to FR-009; Story 3 sc. 1 to 5; SC-002 | system | `tests/system/commitment-status.test.ts` | New → `open` unless `in-progress` chosen. To `done` without a note → `closure_note_required`; to `cancelled` without a reason → `cancel_reason_required`. With a note → closed, `closed.by` and `closed.on` set, a history row holds the note. Reopen → `closureNote`, `closed` empty; the history still holds the earlier note. The same status again → 200, no row. `overdue` → `not_on_list` | No door / closed without a note, note lost on reopen | `COM-DONE-PAST`, `COM-CANC-PAST`, `COM-INPROG`, item 12 status inputs |
| TS-12 | FR-010; Story 6 sc. 5 | system | `tests/system/commitment-list.test.ts` (open filter part) | The default list holds Open and In progress only; `status=all` and `closed` add Done and Cancelled as the key says | Filter absent / a closed row in the default view | ladder, lifecycle cases |
| TS-13 | FR-011; Story 3 sc. 6; SC-002 | system | `tests/system/commitment-removal.test.ts` | S&E Lead soft deletes and restores; Data Steward archives and restores; the other kind's right is refused (CR-F021-02 A); others → 403. A removed commitment leaves list, board, counts, Home, timeline, register lists and reminders, keeps links and history, and takes no change but restore (`commitment_removed`). `DELETE` → 403 `never_deleted` for every role; nothing deleted | Rights not narrowed / wrong right accepted, removed commitment still listed or reminded | `COM-SOFTDEL`, `COM-ARCHIVED` |
| TS-14 | FR-012; Story 4 sc. 8; SC-004 | unit | `tests/unit/commitment-due-state.test.ts` | `dueState`, `pinnedGroup` and `boardColumn` from `packages/commitment-rules` for due T−1 (overdue), T (due soon, not overdue), T+7 (due soon), T+8 (none); closed → none; Canberra midnight (an instant at 23:59 and 00:01 Canberra on each side); the days daylight saving starts and ends; the Monday-to-Sunday week holding T for `dueThisWeek` | Module absent / any boundary wrong | `COM-DUE-*`, `COM-OVD-*`, week-at-T cases |
| TS-15 | FR-014; Story 4 sc. 1 to 3, 6, 9; SC-003 | unit + integration | `tests/unit/commitment-due-reminders.test.ts`, `tests/integration/commitment-reminders-key.test.ts` | For every date T−1 to T+21 and the default schedule, the reminders due equal the key: D−7, D−1, D to the owner; D+7, D+14, … to the owner and each informed user; consulted never; owner and informed together → one entry; none for Done, Cancelled or removed; none before `dueDateSetOn` (not made up, `COM-SLIPPED`); the same date asked twice → deep-equal answers | Module absent / any extra or missing reminder | ladder cases, `COM-SLIPPED`, `COM-RACI` |
| TS-16 | FR-015; Story 4 sc. 4, 5, 11; SC-003; G2 condition 1 | unit + security | `tests/security/commitment-reminder-content.test.ts` | Each reminder holds exactly `commitmentId`, `path`, `kind`, `days`, `recipients`, `title`, `dueDate`, `notRemindedCount`. `kind`, `days`, `title` and `dueDate` are all null for `COM-REM-SENSITIVE`, `COM-REM-RESTRICTED` and `COM-RESTRICTED` (reference, link and recipients only) and set for general ones. `recipients` are hub user ids only, with no name or email. A recipient who may not open the commitment is left out and only counted in `notRemindedCount`. No reminder text contains a description, closure note, person or stakeholder name | No rule / title on a restricted reminder, name or email in recipients, hidden recipient listed | `COM-REM-*`, `COM-RESTRICTED`, `COM-RETAIL-OVD` |
| TS-17 | FR-013, FR-016; Story 4 sc. 7, 10 | system | `tests/system/commitment-reminder-schedule.test.ts` | The hub administrator changes `commitment.reminders` through F-006's setting-change door, and the next answer follows it (the changed configuration: one offset added, one removed). Every other persona → 403, setting unchanged. An invalid value → 400, earlier value kept. An unreadable schedule (row missing, not JSON, schema broken) → `scheduleReadable: false`, no reminder, one support alert raised (`SupportAlertSink`), no user-facing error | No validator / a change by a non-administrator, reminders with an unreadable schedule, no alert | the 3 schedule configurations |
| TS-18 | FR-016; P6 | system | `tests/system/commitment-reminder-read.test.ts` | **Blocked until the owner lists the DEC-F021-01 use (option A, narrowed) in the catalogue, before G4.** The background service, as its listed service identity, gets the answer of TS-15 and TS-16 for every commitment through the started system. The two-step read returns `title` only for a `general` commitment; for `COM-REM-SENSITIVE`, `COM-REM-RESTRICTED` and `COM-RESTRICTED` it reads only `id`, owner, due date, status and sensitivity, and a request for their title is refused (pass: no title for those; fail: any title returned). The same read with a user token, or by any other service use, is refused. Nothing is sent | Read refused today (`dataverse-store-call.ts:10`) / any other identity reads | all reminder cases |
| TS-19 | FR-017; Story 5 sc. 1, 2, 8; SC-004 | system | `tests/system/commitment-list.test.ts` | For each seeded user and each answer-key filter (owner, status, dueState, madeBy, dueFrom/dueTo, `q`), `listCommitments` ids in order equal the key: "Overdue" group by due date, then "Due soon", then the chosen sort. T+7 is in "Due soon" and T+8 is not. `total` and `groupTotals` equal the key. A word found only in a description matches nothing. `complete: true` in the Local pack | Door absent / differs | ladder, week-at-T, `COM-PAGE-*` |
| TS-20 | FR-018; Story 5 sc. 7 | system | `tests/system/commitment-role-filter.test.ts` | "has role X" for every stakeholder and client role in the key returns the commitments with a visible link holding X. A link the user may not open never makes a commitment match | Filter absent / match through a hidden link | `COM-ROLES`, `COM-HIDDEN-PERSON` |
| TS-21 | FR-019 to FR-021; Story 5 sc. 3 to 6; SC-005 | system + e2e | `tests/system/commitment-board.test.ts`, `tests/e2e/commitment-board.spec.ts` | Four columns in order. An overdue commitment is in Overdue whatever its status; Cancelled is on no column. Each column holds ≤ 25 rows. The Open column of `COM-PAGE-01` to `COM-PAGE-26`'s owner has `total` 26+ with "Show all <n> in the table" opening S-1 with `column=open`, the same n. `moveTargets` never holds `overdue`. A move to Done asks for the note first. A move by a user who may not update is not offered, and the request sent directly → 403 with nothing changed. An overdue card moved to In progress stays in Overdue | No board / wrong column, unbounded column, move by a refused user | `COM-PAGE-*`, `COM-OVD-INPROG`, item 12 board-move input |
| TS-22 | FR-022; Story 5 sc. 11 | e2e | `tests/e2e/commitment-list.spec.ts` | No saved-views menu, quick-view drawer or inline cell editing on S-1 or S-2; choosing a row opens S-3 | — (guard test; fails if a later change adds one) | any |
| TS-23 | FR-023, FR-024; Story 6 sc. 1 to 3; SC-007 | system + e2e | `tests/system/commitment-page.test.ts` | For each answer-key commitment and seeded user, `getCommitment` header facts, `madeTo` (named with "and n more", `hidden`, `none`), sections, `counts` and `maskedFields` equal the key. Counts are list lengths and no other number | Door absent / differs | `COM-RACI`, `COM-ROLES`, `COM-HIDDEN-PERSON`, `COM-C6-*` |
| TS-24 | FR-025; Story 6 sc. 4 | system | `tests/system/commitment-links.test.ts` | Link a person the user may open with one role on the matching side → 201. Wrong side → `wrong_side_role`; retired role → `retired_value`; hidden or unknown person → `record_not_found` with one body. End a link of another commitment → 404, nothing changed. A retired role on an existing link still shows | Door absent / any rule broken | `COM-ROLES`, `COM-RETIRED-ROLE` |
| TS-25 | FR-026; Story 6 sc. 5, 6 | system + e2e | `tests/system/commitment-register-lists.test.ts`, `tests/system/commitment-timeline-kind.test.ts`, `tests/e2e/commitment-person-page.spec.ts` | Person and organisation commitments lists equal the key, with `dueState` and the "Open commitments only" toggle (CR-F021-03). Timeline: open commitments under "Upcoming and overdue" (overdue first, oldest due first, then soonest); Done under "History" by `closedOn`; Cancelled and removed are not entries. The "Commitments" tab and "Next steps" link appear and open those commitments | Kind not registered / differs | `COM-ROLES`, `COM-C6-*`, ladder |
| TS-26 | FR-028; Story 6 sc. 7 | system | `tests/system/commitment-page.test.ts` (hidden part) | `COM-HIDDEN-SOURCE` opens with `source: null` for the test user and is named nowhere. A removed source → null. A hidden person or user is not shown, named or counted. Linking a hidden record gives the same body as a missing one | Source not checked / source named, body differs | `COM-HIDDEN-SOURCE`, `COM-HIDDEN-PERSON` |
| TS-27 | FR-029; Story 3 sc. 7; SC-002 | system + contract | `tests/system/commitment-history.test.ts` | Every create, change, close, reopen, remove, restore, link and consulted or informed change writes one F-006 change-log entry (read with F-014's audit call context, CON-08 `readChangeHistory`). Due-date, owner and status changes also write a `commitment-history` row shown on S-3. Opening `COM-RESTRICTED` writes an access-log entry; with the log down → 503 `log_unavailable`, nothing shown | Nothing logged / entry missing, read shown without a log | `COM-SLIPPED`, `COM-OWNER-CHANGED`, `COM-RESTRICTED` |
| TS-28 | FR-030, FR-012; Story 4 sc. 8; Story 6 sc. 8, 10; SC-011 | unit + e2e | `tests/unit/commitment-display.test.ts`, `tests/e2e/commitment-display.spec.ts` | Every status, overdue, removal and sensitivity value renders an icon and a word. Dates render like "27 Nov 2026" in Canberra. The word "scope" appears nowhere in any F-021 screen. F-050's lint finds 0 colour, size or spacing literals in `apps/web/src/features/commitments/` and the three new shared parts. Every card and row carries the "Commitment" type marker. Overdue appears in all seven views of FR-012 | No screens / colour-only signal, literal found, missing marker | `COM-OVD-*` |
| TS-29 | FR-031; Story 7; SC-007 | system + e2e | `tests/system/commitment-home.test.ts`, `tests/e2e/commitment-home.spec.ts` | For each seeded user at T: `dueThisWeek` and the hero part equal the key (the S&E lead: "6 commitments due this week", 2 overdue); the "Due soon" card's rows equal the key; no hero part and the card's empty state with no count when there is nothing to show; the tile shows only for roles that may open the list; a hidden commitment changes no number | Nothing registered / numbers differ, number shown with none | week-at-T cases, `COM-RETAIL-OVD` |
| TS-30 | FR-032, FR-036; Story 8 sc. 1 to 3; SC-009 | integration | `tests/integration/commitment-pack.test.ts` | The pack holds exactly the 64 named cases in their counts (10+6+3+1+1+6+5+2+2+26+2) plus the 34 existing commitments (98 in the records seed), and the 20 cases of item 12. COM-001, COM-012 and COM-014 are stored Open or In progress with their past due dates, so 3 of the 20 plan commitments are overdue (15%). Two builds are identical. `npm run validate` and `npm run reconcile` pass (within 5%). Every person comes from the cast, emails use the two simulation domains, no barred identifier appears and every item is marked simulated. Agent-written text is in the writing audit under WVR-002 and screened. The generation log orders the key before the items. The seeds record pack 2.15.0. Every earlier item is unchanged except item 11's status word | Generator not extended / any count or check wrong | all |
| TS-31 | FR-033; SC-009 | integration + security | `tests/integration/commitment-answer-key.test.ts` | Every FR-032 case has an entry for each seeded user who tests it. The key validates against `commitment-answer-key.schema.json` and is written before the items (log order). No module under `services/`, `mocks/` or `apps/` imports it | Key absent / missing entry, wrong order, import found | all |
| TS-32 | FR-034; NFR-UX-09, NFR-UX-10 | unit + e2e | `tests/unit/commitment-messages.test.ts`, `tests/e2e/commitment-faults.spec.ts` | Every refusal reason of `data-model.md` §5 maps to exactly one UI-06 message, and each says what happened and what to do next. With the records mock `down`, `slow`, `throttled`, `bad_data` and `duplicate`, saving on S-4 shows M-17 to M-20 words, the typed input stays, and nothing is half saved | Messages absent / unmapped reason, input lost | `COM-INPROG` |
| TS-33 | FR-035; SIM-CON-08, SIM-MCK-05; SC-010 | contract + system | `tests/contract/record-store-f021.test.ts`, `tests/system/commitment-faults.test.ts` | Each record-store operation F-021 adds or uses in a new shape (status enum, removal and restore, history rows, `listRelated` and associate for consulted and informed, change sets) passes its contract test in simulated mode under each of the five fault modes. Every door: reads → 503 or 429 with `Retry-After`, never a partial reply; writes → 503, 429 or `outcome_unknown`, nothing half written. The same contract file runs in sandbox mode by a person (`quickstart.md` §4) | Operations absent / partial reply, half write | answer-key commitments |
| TS-34 | NFR-002; Story 6 sc. 9 | e2e | `tests/e2e/commitment-accessibility.spec.ts` | axe finds no WCAG 2.1 AA failure on S-1 to S-9 at 1440 × 900, 1024 × 768 and 390 × 844. A keyboard walk reaches every action with visible focus, including every board move through "Move to…" and the close dialog. Contrast is ≥ 4.5:1 (3:1 large text and parts) in light, dark and contrast. Forms are one column under 768 px | Screens absent / any failure | any |
| TS-35 | FR-030; P21 | e2e | `tests/e2e/commitment-screenshots.spec.ts` | The pictures of `commitment-screens-ui.md` UI-07 are taken from the started system at each viewport, theme and named state, then compared side by side with `design/design-system.md`. Each difference is fixed or recorded as a decision | — (evidence task) / a difference neither fixed nor recorded | named cases per state |
| TS-36 | NFR-001; Story 5 sc. 10; SC-008 | perf | `tests/performance/commitment-pages.perf.ts` (`npm run test:perf:commitments`) | Quick checks only (WVR-PERF-01): a few loads of S-1, S-2 and S-3 within 3 s and a few list searches within 5 s, in simulated mode with the Local pack. The planted-delay case fails when a reply is slow. Store calls per door are within `nfr-verification-plan.md` budgets | Script absent / over budget | Local pack |
| TS-37 | NFR-003 | integration | offline Vitest config | The commitment suites pass with no tenant and no internet | — / network call made | — |
| TS-38 | FR-032 item 11; A-07 | unit + integration | the files named | The earlier checks that read the stored word "overdue" now read "open and due before T": `tests/unit/interaction-pack-items.test.ts:184`, `data/synthetic/reconcile-local-pack.ts:147` with `reconciliation/local-required-values.json:42-45` (S-COMMITMENT-OVERDUE still 15% ± 5), and the type in `data/synthetic/types.ts:109` (no `overdue`). The counts in `tests/unit/interaction-answer-key.test.ts:112-116` and `tests/unit/records-seed-counts.test.ts:57` are updated from the key. Every other earlier pack item is byte-identical | The stored word is still read / an earlier test changed beyond these lines | COM-001, COM-012, COM-014 |

## Coverage map

| Requirement | Tests |
|---|---|
| FR-001, FR-002 | TS-06, TS-04 |
| FR-003 | TS-07 |
| FR-004 | TS-08 |
| FR-005 | TS-09 |
| FR-006 | TS-10 |
| FR-007 to FR-009 | TS-11, TS-05 |
| FR-010 | TS-12 |
| FR-011 | TS-13, TS-05 |
| FR-012 | TS-14, TS-28 |
| FR-013 | TS-17 |
| FR-014 | TS-15 |
| FR-015 | TS-16 |
| FR-016 | TS-17, TS-18 |
| FR-017 | TS-19 |
| FR-018 | TS-20 |
| FR-019 to FR-021 | TS-21 |
| FR-022 | TS-22 |
| FR-023, FR-024 | TS-23 |
| FR-025 | TS-24 |
| FR-026 | TS-25 |
| FR-027 | TS-03, TS-04 |
| FR-028 | TS-26 |
| FR-029 | TS-27, TS-05 |
| FR-030 | TS-28, TS-35 |
| FR-031 | TS-29 |
| FR-032 | TS-30, TS-38 |
| FR-033 | TS-31 |
| FR-034 | TS-32 |
| FR-035 | TS-01, TS-02, TS-03, TS-33 |
| FR-036 | TS-30 |
| NFR-001 | TS-36 |
| NFR-002 | TS-34, TS-28 |
| NFR-003 | TS-37, TS-30 |
| SC-001 | TS-06 |
| SC-002 | TS-11, TS-13, TS-27 |
| SC-003 | TS-15, TS-16 |
| SC-004 | TS-14, TS-19, TS-21, TS-28 |
| SC-005 | TS-21, TS-08 |
| SC-006 | TS-04, TS-09, TS-10 |
| SC-007 | TS-23, TS-25, TS-29 |
| SC-008 | TS-36 |
| SC-009 | TS-30, TS-31 |
| SC-010 | TS-33, TS-02 |
| SC-011 | TS-28, TS-35 |

## Sandbox (a person, not the agent)

TS-05, TS-27 and TS-33 run again in sandbox mode against the UST tenant. They check RS-22 (history create and read
only, OI-F021-03), column security on the history closure note (OI-F021-06) and the listed reminder read (TS-18, once
DEC-F021-01 is decided). A person records the results in the G5 pack.

## Sources used

As `plan.md` "Sources used".

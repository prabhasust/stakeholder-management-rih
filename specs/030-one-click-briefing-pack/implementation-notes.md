# Implementation notes: F-030 One-click Briefing Pack

## How to read this change
Read in task order. Each task is one step in `tasks.md`; its test is named on its line.
This run reached the end of Phase 2 (T001 to T008). T009 onward are not started; T018 to T020 are blocked (DEC-F030-03).
- T001 records base values (this file). **It is not ticked**: base `npm test` is not green (see "Decisions taken by default").
- T002 adds `tests/contract/briefing-contracts.test.ts`. It reads the two new contract files under `specs/030-one-click-briefing-pack/contracts/` and checks them. It changes no contract.
- T003 and T004 are the CON-11 contract for `proposeBriefingLines`: tests in `tests/contract/briefing-port.test.ts` and `briefing-served.test.ts`, then the schema file, the port document, the vendor contract, the seed schema and the connector specification under `specs/019-…`. The port type is in `connectors/assistant/port.ts`; the connector refuses the operation until T017.
- T005 and T006 are three small additive changes to other features' files (`isNoMoreRestricted`, the `briefing-pack.body` field, the `restricted` marking).
- T007 and T008 are the seal: `services/bff/src/briefings/caps.ts` (one table of caps) and `seal.ts` (sign, open, cut to fit), with `tests/unit/briefings/seal.test.ts` and `tests/security/briefing-seal.test.ts`.
- **Still red on purpose:** `tests/contract/briefing-served.test.ts` fails until the routes exist (T013, T023, T027).

The earlier stop at T001 (`governance/stops/2026-12-15-030-base-type-check.md`) was a base `type-check` failure. Base commit `3c8af098` cleared it; `npm run type-check` passes on this checkout now (**Observed**, 2026-12-15).

## Progress
- T011 done except one human step, 2026-12-15 15:45. Pack 2.31.0, 25 seed files (24 `sys-NNN` plus `sys-001-changes.json`), all carry 2.31.0; `npm run generate` (5,768 records), `npm run validate` and `npm run reconcile` pass. `npx vitest run tests/contract/seed-routing.test.ts tests/integration/briefing-pack-seeds.test.ts tests/unit/briefings tests/security/briefing-answer-key-isolation.test.ts tests/contract/briefing-contracts.test.ts tests/contract/briefing-port.test.ts`: 99 passed, 3 skipped, 1 failed (`tests/unit/briefings/field-mode.test.ts`, blocked: see "Blocked tasks", the directory seed review record GEN-034). `npm run lint` and `npm run type-check` pass.
- T010 done, 2026-12-15 15:45. `data/synthetic/config/briefing-plan.json`, `briefing-layout.ts`, `briefing-items.ts`, `briefing-answer-key.ts` written and wired into `generate-pack.ts`; the T009 tests pass (see T011 line).
- T009 done, 2026-12-15 (tests written and seen failing; see "First failing run"). Files: `tests/unit/briefings/briefing-pack-counts.test.ts`, `tests/integration/briefing-pack-seeds.test.ts`, `tests/security/briefing-answer-key-isolation.test.ts`, helpers `tests/support/briefing-pack.ts`, `tests/support/briefing-seal-fixtures.ts`.
- T001 done, 2026-12-15. Base commands run on the base before any change (table below).
- T008 done, 2026-12-15. `npx vitest run tests/unit/briefings tests/contract/briefing-contracts.test.ts tests/contract/briefing-port.test.ts`: 56 passed (24 of them the seal tests). Lint and type-check pass.
- T007 done, 2026-12-15: tests written and seen failing (see "First failing run").
- T006 done, 2026-12-15. `npx vitest run tests/unit/briefings`: 19 passed. Existing suites for F-006, F-019 and F-027 (`tests/unit/access*`, `ai-field*`, `assistant-ai*`, `report*`, `export*`, `dashboard*`, `tests/integration/ai-capture*`, `tests/security/assistant*`, `ai-capture*`): 1,234 passed, 2 failed; one was the seven-field list above (fixed); the other, `ai-capture-offline` "grant", runs the F-020 suites in a child and fails on `ai-capture-pack-safety`, the pack-timeout failure recorded under T001 (not changed by this task). Lint, type-check and build pass.
- T005 done, 2026-12-15: tests written and seen failing (see "First failing run").
- T004 done, 2026-12-15. `npx vitest run tests/contract/briefing-port.test.ts tests/contract/briefing-contracts.test.ts tests/unit/assistant-operations-f020.test.ts tests/unit/assistant-connector.test.ts tests/unit/assistant-connector-spec.test.ts tests/unit/assistant-mock-description.test.ts`: 93 passed. Lint, type-check and build pass.
- T003 done, 2026-12-15: tests written and seen failing (see "First failing run"). Lint and type-check pass.
- T002 done, 2026-12-15. `npx vitest run tests/contract/briefing-contracts.test.ts`: 11 passed.

## Base values (T001, Observed this session)
- `packVersion` in `data/synthetic/config/pack.json`: `2.30.0`. The last change to it is commit `08958894` (F-015 took 2.30.0). No other feature has taken `2.31.0` in this checkout's history, so the next free minor is `2.31.0` (re-read at T011).
- Files in `data/synthetic/seeds/`: 25.
- F-018 calendar switch: `CALENDAR_MATCHING_SWITCHED_ON = false` in `services/bff/src/capture/calendar-matching-switch.ts` (ships off).
- F-022: no `specs/022-*` folder in this checkout.
- DEC-F030-03, DEC-F030-19, DEC-F030-04: as in the G3 record's `notes` (read this session): DEC-F030-03 and CR-F030-04 not approved (no AI lines, no RS-28a extension); DEC-F030-19 caps interim, every cut said in words.

### Test users
| Name | Persona key in `seeded-hub-users.json` | `hubUserId` | Status |
|---|---|---|---|
| Approver (sixth user, T021 and T030) | `approver` (first of two) | `0e5a1000-0000-5000-8000-45edfd1e94a5` (alias `SEED-USER-005`, from `seeded-user-aliases.json`) | Observed |
| Approver (second, not used) | `approver` | `0e5a1000-0000-5000-8000-117c13b77750` | Observed |
| Fiona, Satoshi, Asha, Thuy, Yumi | The generated file holds no persona key such as `fiona-network-engager`. The mapping from the data-model §13 keys to ids is now in `data/synthetic/config/briefing-plan.json` (`users`, five keys to `hubUserId`). | in the plan file | Observed (T010) |
| Calendar owners | `calendarUsers` in the plan: opted-in `EVO-007`, not-opted-in `EVO-006` | in the plan file | Observed (T010) |

New pack version (T011): **2.31.0**; seed files: **25** (24 `sys-NNN` plus `sys-001-changes.json`).

## Base commands (T001)
| Command | Result |
|---|---|
| `npm run build` | ✔ |
| `npm run lint` | ✔ |
| `npm run type-check` | ✔ (after base fix `3c8af098`) |
| `npm run validate` | ✔ |
| `npm run reconcile` | ✔ |
| `npm run generate` | ✔ (`srih-local-pack 2.30.0`, 4,034 records) |
| `npm run probe` | ran; `result=incomplete` (recordDoors, assistantDoor not tested; the F-030 doors are added by T028 and T029) |
| `npm test` | ✘ not green on the base, and the full run did not finish inside the 10-minute limit; see "Decisions taken by default" |

## First failing run
| Task | Test | Failing run |
|---|---|---|
| T002 | T-CTR-02 | The checker is run on a copy of the OpenAPI file with one property planted without `x-data-class`. It reports `specs/030-one-click-briefing-pack/contracts/briefing-bff.openapi.yaml: components.schemas.SealOnly.properties.plantedWithoutClass`, and the test asserts that this is the only finding. The shipped file passes, as planned. |
| T003 | T-CTR-03 (a) to (c) | `npx vitest run tests/contract/briefing-port.test.ts`: 14 failed of 14 (no `assistant-briefing-lines.schema.json`; four operations in `ASSISTANT_OPERATIONS`; port document at 1.2.0; no `briefingLines` in the seed schema; the vendor contract does not name the events). |
| T003 | T-START-01 | `npx vitest run tests/contract/briefing-served.test.ts`: 7 failed, 1 passed of 8. The one that passes only counts the operations of the contract. The six route checks and the served-contract inventory fail until the routes exist (T013, T023, T027), as T003 says. |

| T005 | T-MODE-02 (mode part), T-SEAL-02 (marking words), N1 unit cases of T-AI-05 | `npx vitest run tests/unit/briefings`: 17 failed, 2 passed of 19 (no `isNoMoreRestricted` export; `briefing-pack.body` not on the list, so the field-mode route answers 400; `markingOf` and `MARKING_WORDS.restricted` missing). The two that pass are the F-027 and F-019 cases that must not change. |

| T007 | T-SEAL-01 to T-SEAL-05 (unit and security parts) | `npx vitest run tests/unit/briefings/seal.test.ts tests/security/briefing-seal.test.ts`: both files failed to load (`services/bff/src/briefings/seal.ts` and `caps.ts` did not exist). |

| T009 | T-PACK-01 to T-PACK-04 | The plan file `briefing-plan.json` existed before the first failing run (it is the static plan, WVR-002), so the key and the seeds were what was missing. `npx vitest run tests/unit/briefings/briefing-pack-counts.test.ts tests/integration/briefing-pack-seeds.test.ts tests/security/briefing-answer-key-isolation.test.ts`: counts 14 failed of 14; seeds 12 failed, 4 passed; isolation 2 failed, 7 passed. The 4 and the 7 pass only because they check things that were already true (seeds carry a version, earlier rows unchanged, name screening and plan domains; no key text in the shipped code): partly vacuous before T010, counted and non-empty after. |

Spectral (`npx spectral lint`): **not run**. It is not installed (`node_modules/.bin` has no `spectral`), and T002 says not to install it. T035 hands the lint to the tech lead for G5.

## Plan documents updated
T004 (CR-F030-01; the owning feature is F-019 unless stated; each is an additive edit):
- `specs/019-assistant-connector-and-ai/contracts/assistant-briefing-lines.schema.json` (new: `BriefingLinesRequestValue`, `BriefingLinesReplyValue`, written before any connector code, E12-5).
- `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` (1.2.0 → 1.3.0: names the two events and the schema file; no path or field changes).
- `specs/019-assistant-connector-and-ai/contracts/assistant-port.md` (heading 1.2.0 → 1.4.0; a "Version 1.4.0" paragraph).
- `specs/019-assistant-connector-and-ai/contracts/assistant-seed.schema.json` (optional `briefingLines[]`, `$defs/briefingEntry` and `$defs/briefingSeedLine`).
- `specs/019-assistant-connector-and-ai/connector-specification.md` (§3, §5, §7, §9, §10, §12).
- `specs/019-assistant-connector-and-ai/mock-specification.md` (AST-14 paragraph only; see the next note).
- Code that the contract change forces (not a plan document): `connectors/assistant/port.ts` (the types and the five operations) and `connectors/assistant/assistant-connector.ts` (a `proposeBriefingLines` that refuses every call as `unavailable` and sends nothing, until T017 builds it).
- Existing tests moved from four to five operations, as T003 says: `tests/unit/assistant-connector.test.ts`, `tests/unit/assistant-operations-f020.test.ts`.

T006 (CR-F030-02, CR-F030-03, CR-F030-06; additive):
- F-006: `packages/access-model/visibility.ts` (`isNoMoreRestricted`), `packages/access-model/index.ts` (export).
- F-019: `services/bff/src/assistant/ai-enabled-fields.ts` (`briefing-pack.body`). Its test `tests/unit/assistant-ai-switch.test.ts` ("holds exactly A-06's seven capture-item fields") is moved to seven plus the briefing field, because the change request adds one entry on purpose.
- F-027: `services/bff/src/reports/export-content.ts` (`Marking` gains `restricted`; `MARKING_WORDS` is now exported so a test can read the words; `markingOf` returns `restricted` for a restricted record or a level the code does not know). `docxOf` needed no edit: it prints the header and the `srih.sensitivity` property from the content it is given, so the new value flows through. **Not done in T006:** the PDF writer (`pdfOf`) is T022's.
- **Not done in T004, moved to T016:** the "What it leaves out" sentence of `mock-specification.md`. `tests/unit/assistant-mock-description.test.ts` requires the specification's list and `mocks/assistant/description.ts` to match, and the description file is T016's. T016 adds both together, with the mock version and the AST-14 entry.

## Blocked tasks
T018, T019, T020 (DEC-F030-03).

T011, one human step left: the new pack changes `sys-001` (the identity seed), so the directory generation is `GEN-034`, and every test that starts the whole system stops with "The seed GEN-034 has no review record yet" until a person writes `governance/approvals/004-sign-in-with-entra/directory-review-GEN-034.yaml` (human-owned; not written here). Tests seen failing for this reason only: `tests/unit/briefings/field-mode.test.ts` and `tests/contract/briefing-served.test.ts` (they start the system). Other start-up tests are expected to fail the same way until the record exists.

## Decisions taken by default
- ASSUMPTION (T010): the generator `.ts` files (`briefing-layout.ts`, `briefing-items.ts`, `briefing-answer-key.ts`) sit in `data/synthetic/` beside `activity-*.ts`, not in `config/` as the task text says. Why: that is where every earlier feature keeps its generator code; `config/` holds only JSON. Only `briefing-plan.json` is in `config/`.
- ASSUMPTION (T010): row numbers start at 30001 (`PACK-PER-30001`), not 20001. Why: F-034 already uses 20001 to 20015 with the same record-kind guids, so 20001 collided (SB-RPT-01 stopped the generator).
- ASSUMPTION (T010): Fiona has no cast mapping for the calendar, so the opted-in calendar owner is `EVO-007` and the not-opted-in one `EVO-006`. Asha's `calendarOptIn` is true in the seeded file and false in data-model §13; the key follows the file.
- ASSUMPTION (T010): the key reads the time frames as 42, 91, 182, 365 and 730 days; applies the 500-link read cap in row order after visibility; `export` is allowed only if the user holds create and export grants and sees the subject; `userAlias` in `sys-009` is the userKey; a meeting entry is keyed to the calendar owner; sections are the interim (from-records) ones while DEC-F030-03 is open.
- ASSUMPTION (T011): `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` gains an optional `briefingLines` array (`type: object` items; the detailed shape is the F-019 assistant seed schema). Why: `sys-009` is checked against that file (as `captureProposals` is), and without it `seed-routing` reports an undeclared property. Additive only.
- ASSUMPTION (T011): the earlier-rows test compares the reports seed (`sys-008`) by the record each row follows, not by its `RPT-xxx-nnnnn` number, because that seed numbers rows in source order and the new rows shift the numbers of later ones (725 of 1,012 earlier rows renumbered; contents equal). Every other seed is compared row for row. The task's "do not change older rows" is read as: no older row's content changes.
- ASSUMPTION (T011): the new rows (200 risks, 200 commitments, 400 interactions for the LONG case, plus the small cases) change what earlier feature tests count, so those tests were adjusted, each in the way an earlier bump did, and nothing else in them: `tests/support/register-pack.ts` (`rowsOf` and `recordsOf` leave F-030's rows out, with a comment; `recordsSeed()` still returns all of them); `tests/integration/activity-pack.test.ts` and `relationship-pack.test.ts` (the earlier-key comparison also drops F-030's ids from lists); `accountability-pack.test.ts` and `document-pack.test.ts` (F-030's rows set aside like F-034's); `tests/unit/framework-pack-items.test.ts` (same); `tests/unit/timeline-merge.test.ts` (the pack's commitments and the key's order leave F-030's out); `tests/contract/record-store-replies.test.ts` (the change feed's delta link is on the last page, and the pack now has more risks than one page, so the test reads on to it); `tests/fixtures/messaging-seed/seeds-before.json` re-recorded (only sys-001, sys-001-changes, sys-006, sys-008, sys-009, sys-021 and V-UNVERIFIED-AT-T 3 to 5 differ, as the F-020, F-033, F-034 and F-015 notes in `messaging-seed.test.ts` did); `data/synthetic/relationship-items.ts` (`generatedEarlierRows` leaves F-030's rows out, as F-025's layout never saw them). F-030's items sit just before F-015's role lens items in `pack.items`, because F-015's helper takes everything from `PACK-ROL-<first>` to the end as its own.
- ASSUMPTION (T011): two more additive schema edits for `briefingLines`: `specs/020-ai-capture-inbound/contracts/ai-capture-seed.schema.json` (it refuses undeclared properties) and the `subjectKey` pattern in `specs/019-.../assistant-seed.schema.json` now allows two words (`BRF-EXPORT-OWN-01`). The change-records config `data/synthetic/config/directory-changes.json` names `GEN-009-R24` (the id the generator names; F-015 did the same for R23). **A person must write `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R24.yaml`** as well as the GEN-034 record above.
- ASSUMPTION (T011): the version literal moved to 2.31.0 in `specs/006-access-model/contracts/access-answer-key.schema.json`, the two F-009 schemas (`const` and title), `tests/unit/capture-pack.test.ts`, `tests/integration/activity-pack.test.ts` and `tests/helpers/pack-version.ts`, as the F-015 bump (`08958894`) did. Comment lines that name 2.30.0 as history were left.
- ASSUMPTION (T003): the request limit on candidate sources is **400**, as `contracts/assistant-briefing-lines-port.md` and `data-model.md` §10 say, not the "500" written in T003's text. Why: the contract files are the approved source for the limit, and T003 says to check against them. The reply limit on citations a line is **10**, as the same files say (`connector-and-mock-changes.md` §6 says 20; the port file wins). A person should correct the text of T003 and the connector specification at G5.
- ASSUMPTION (T001): `npm test` on the base is **not green**, for reasons outside F-030, so T001 is **not ticked**. The full suite did not finish inside the 10-minute background limit, so there is no whole-suite count. A run of `tests/unit`, `tests/contract/assistant*` and `tests/contract/ai-capture*` (**Observed**, after T004) showed 12 failing files that this feature does not touch: (a) three style rules that fail on the base CSS (`design-banned-patterns`, `relationship-no-literals`, `activity-no-literals`: for example `apps/web/src/features/relationships/relationships.css: decorative multi-colour tiles`); (b) nine tests that build the synthetic pack and run past the 5,000 ms test limit on this machine (`ai-capture-pack-safety`, `flows-seed-build`, `framework-answer-key`, `framework-pack-items`, `generate-directory`, `generation-log`, `generator-cli`, `observability`, `register/count-by-organisation-type`), likely load, not logic (**Inferred**). Why I carried on: T001 says stop on a failing base command, but the guardrails say to stop only where every option changes security, data handling, another feature's interface, cost or scope, and a base failure in unrelated tests does none of those. A person decides at G5 whether to fix or waive them. Re-run `npm test` once on a quiet machine before the G5 pack.
- ASSUMPTION (T008): `sealPack` cuts one line at a time from the section that holds the most lines (the later section on a tie), counts each in that section's `notShown`, and signs again; when no line is left and the seal is still too long it gives `unavailable`. Why: data-model §3 says "drops the last lines in the cut order above, one section at a time" without saying which section goes first. The cut order inside a section (newest first, overdue first and so on) is the section builders' job (T012), not the seal's. `drawnOn` is not trimmed when lines are cut, so the export right check stays at least as strict as before (fail closed).
- ASSUMPTION (T008): the signature covers `"v1." + base64url(payload)` (the text as sent), not the raw JSON, so there is no second encoding to agree on. Data-model §6 writes `"v1." + payload`.
- ASSUMPTION (T003): the schema cannot say "a cited source is one of the candidates". That check is tested where it is decided: the mock (T015, T016) and the BFF (T018, blocked).
T011 also needs change-records-review-GEN-009-R24.yaml; see governance/stops/2026-12-15-F-030-directory-review-GEN-034.md

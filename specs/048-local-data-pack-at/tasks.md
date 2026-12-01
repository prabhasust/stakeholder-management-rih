# Tasks: Local Data Pack at Full Size and Name Screening

**Input**: Design documents from `specs/048-local-data-pack-at/`

**Prerequisites**: plan.md (G3 approved), spec.md, research.md, data-model.md, contracts/ (7 files), test-strategy.md, nfr-verification-plan.md, threat-model.md

**Tests**: Included, and written first. Repository rule (P10, AGENTS.md): a test task comes before the task that implements it, and the test is seen to fail before the code makes it pass. Every test asserts what a caller observes (a count, an exit code, a refusal code, a file's content or the absence of a name), never that a function or field exists.

**Organization**: Tasks are grouped by user story. The phases follow build dependency, not priority order: the cast in US1 needs the screening of US3, so US3 is built before US1 (see Dependencies).

**Task line format**: `- [ ] T### [P?] [Story?] [FR-### / TS-### ids] Description — files`. `[P]` means a different file and no dependency on an unfinished task. An implementation task names its test task as `Test: T###`.

**Feature number for scripts**: `048`. Gate check: `python3 governance/scripts/check_gate.py --feature 048 --gate G4`. Traceability: `python3 governance/scripts/check_traceability.py --feature 048 --stage tasks`.

**Rules for the implementer** (from AGENTS.md; they apply to every task):

- One task per commit, message `T### [FR-###] short summary`. `tasks.md` is changed only to tick boxes; notes go in `specs/048-local-data-pack-at/implementation-notes.md`.
- No task writes a human-owned file: nothing under `governance/`, `.github/`, `.claude/skills/` or `prompts/`, and not `AGENTS.md`, `CLAUDE.md` or the constitution. The glossary change (OPEN-01) and the WVR-002 text change (OPEN-02) are for a person (see T001 and T080).
- Synthetic data only. No real person's name in any file, test, fixture or note. The test list and every stand-in list hold invented names. Content the build-time coding agent writes (name lists, phrase banks, canaries, traps, write attempts, test list, probes) is static, committed, and recorded in the writing audit as pending review (T053).
- No new package, service or runtime (research R9). Run all five checks before a task is called done: `npm run build`, `npm test`, `npm run lint`, `npm run type-check`, `npx vitest run tests/security`.
- Code reads like the surrounding F-003 code in `data/synthetic/`: one job per module, glossary names, file header, comments that say why (`governance/standards/code-readability-standard.md`).

## Phase 1: Setup

**Purpose**: Confirm the inputs and the waiver text before any work, and start the notes file.

- [X] T001 [FR-014, NFR-002] Read `governance/decisions/WVR-002-build-time-ai-writer.md` on this branch and confirm its text names F-048 (open item OPEN-02). Read only; do not edit it. If it does not, stop with a G01 stop note: no static-content task (T021 to T025, T043, T044) may start until a person has made the change. Test: none (a person's precondition).
- [X] T002 [P] [NFR-002] Run `python3 governance/scripts/check_gate.py --baseline` and stop on a hash mismatch (A4 rule 2). Record the output in `specs/048-local-data-pack-at/implementation-notes.md`. Test: none (a check).
- [X] T003 [FR-001, NFR-001] Create `specs/048-local-data-pack-at/implementation-notes.md` with the sections "How to read this change", "Plan documents updated", "Changes to existing tests", "Evidence" and "Hand-off to a person". Run `npm test` and record how many tests pass before any change, so a regression is visible. Test: none (a record).

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: Three small modules and the shared types that every story needs. Tests first.

**CRITICAL**: No user story starts until this phase is complete.

- [X] T004 [P] [FR-017, FR-002] Write a failing test for the structural checker. Given the schema `specs/048-local-data-pack-at/contracts/local-pack.schema.json` and a pack copy, the checker returns an error naming the path when the copy has an undeclared property, a missing required property, a value of the wrong type, or `screening.clearedForClientShowcase: true`. A valid copy returns no error — `tests/unit/check-structure.test.ts`
- [X] T005 [P] [FR-004] Write a failing test for the seeded random stream. The same fixed seed and person ID give the same 50 draws on two calls; a different person ID gives a different sequence; a scan of `data/synthetic/**/*.ts` finds no `Math.random`, `Date.now` or `new Date()` except in the one function of `office-holder-list.ts` named in T070 (`readToday`); a test of its callers shows its value reaches only the list-date checks and is written to no output — `tests/unit/seeded-random.test.ts`
- [X] T006 [P] [FR-009, FR-014, FR-015, FR-020] Write a failing test for the office-holder list reader (format only). It parses the header `name,organisation`, comments, blank lines, CRLF, and quoted fields with commas and doubled quotes; counts entries with an empty organisation; refuses a file over 5 MiB, over 20,000 entries or with a line over 512 characters as `supplied-list-unreadable`; gives `supplied-list-empty`, and `supplied-list-line-invalid line <n>` for a wrong header, field count, quoting or empty name. Every error message is checked to hold no line content. A test list without the marker line gives `test-list-marker-missing` — `tests/unit/office-holder-list.test.ts`
- [X] T007 [P] [FR-017, FR-002] Implement the structural checker so that T004 passes, with no new package (research R9) — `data/synthetic/check-structure.ts`. Test: T004
- [X] T008 [P] [FR-004] Implement the 32-bit seeded random stream, seeded from the SHA-256 of the fixed seed and the person ID, so that T005 passes — `data/synthetic/seeded-random.ts`. Test: T005
- [X] T009 [FR-009, FR-014, FR-015, FR-020] Implement the list reader (format, limits, error codes, marker check) so that T006 passes. Guards for pipeline, checkout and output come in T070 — `data/synthetic/office-holder-list.ts`. Test: T006
- [X] T010 [FR-001, FR-002, FR-003, FR-007, FR-008, FR-016, FR-018] Add the fields of `data-model.md` §1 to the shared types: `PackItem` (`scope`, `sensitivity`, `dateOffsetDays`, `seedTargets`, `permittedViewers`, `interaction`, `commitment`, `plant`), `SyntheticPerson` (`personKind`, `organisationId`, `unit`, `shortName`, `lookAlikeGroup`, `isEngager`, `inventedName`), `OrganisationReference.isStakeholderOrganisation`, `ScreeningRecord`, `NameScreenCounts`, `RejectionEntry`. Fields are added, none removed or renamed. Verified by `npm run type-check` and by the contract tests T033 and T034 — `data/synthetic/types.ts`

**Checkpoint**: structure check, random stream, list reader and types are ready.

## Phase 3: User Story 3 — Name screening proved against a test list of invented office-holders (Priority: P1)

**Goal**: Every invented name is screened; exact, partial (forms 1 to 4) and collision matches are rejected and regenerated, in any organisation; the test list, probes, record and report prove it.

**Independent test**: Screen candidates against the committed test list at unit level; screen the 52-person cast; confirm each rejection reason, each form, a rejection for a `GOV-` and an `EVO-` person, no accepted name matching an entry, and the look-alikes kept.

### Tests for User Story 3 (write first, see each fail)

- [X] T011 [P] [US3] [FR-010, TS-10] Write a failing test for normalisation (data-model §2 rule 1). `O'Brien` equals `OBrien`; a hyphenated family name becomes two tokens and is compared by its last token; `José` equals `Jose`; `Søren` equals `Soren`; `Dr` and `Hon` are dropped using the honorifics file; a one-token name has no given name and matches only exactly; upper and lower case are equal — `tests/unit/name-normalisation.test.ts`
- [X] T012 [P] [US3] [FR-009, FR-010, TS-09, TS-10] Write a failing test for exact and partial matches. An exact match under another organisation is rejected as `exact`; an entry with an empty organisation is rejected the same way and counted in `entriesWithNoOrganisation`; one candidate per partial form 1 to 4 is rejected as `partial` with its form number; near misses (same given name with another family name; a family name differing by one letter) are accepted — `tests/unit/name-screening.test.ts`
- [X] T013 [P] [US3] [FR-011, FR-012, TS-11, TS-12] Write a failing test for collisions and the limit. A replacement that matches the list, after an earlier rejection of any reason, is recorded as `collision` kind `replacement-matches-list`, not `exact` or `partial`; a candidate equal to an accepted person's full name is a `collision` kind `duplicate-full-name`; two look-alikes are not a collision; a person whose first 25 candidates all match ends in exit 1 `person-could-not-be-named <personId>` with the name not printed and nothing written — `tests/unit/name-screening-collision.test.ts`
- [X] T014 [P] [US3] [FR-016, FR-017, FR-018, TS-16, TS-18] Write a failing test for the screening record and the report text. A test-list record has `listKind` `test list`, mark `screened against a test list only`, `clearedForClientShowcase` false, `clearanceStatus` `not cleared for a client showcase`, and the report holds every field of `contracts/name-screen-report.md` with one row per rejected candidate. A supplied-list record has mark null, `rejectedTotal` only (`rejectedExact`, `rejectedPartial`, `rejectedCollision` are null), a report with no per-reason row and no "Rejected names" section. `regenerated` equals rejections plus pair-regenerated partners — `tests/unit/screening-record.test.ts`
- [X] T015 [P] [US3] [FR-008, FR-012, TS-24] Write a failing test that counts the name pool. Every background group in `data/synthetic/persons/name-lists.json` has at least 100 given names and at least 200 family names; the failure message names the group — `tests/unit/name-lists.test.ts`
- [X] T016 [P] [US3] [FR-001, FR-013, FR-008, SYN-PPL-05] Write a failing test for the cast plan. It holds `GOV-001` to `GOV-040` over the 10 organisations at the counts of research R5 (6, 6, 4, 4, 4, 4, 3, 3, 3, 3), `EVO-001` to `EVO-012` under `ORG-EVO`, exactly 8 engagers among the Evoenergy accounts, six government people with acting roles, two government people in different organisations sharing a `lookAlikeGroup`, and one person with a `shortName` — `tests/unit/cast-plan.test.ts`
- [X] T017 [P] [US3] [FR-008, FR-013, TS-08, TS-13] Write a failing test for the cast builder. Every accepted name has a screening outcome and no unscreened path exists; `namesScreened` equals 53 (52 full names plus the one short form); when a probe rejects one look-alike both are replaced together and the report row says `yes` in "Pair regenerated"; two runs with the same seed give the same cast — `tests/unit/local-cast.test.ts`
- [X] T018 [P] [US3] [FR-014, TS-14] Write a failing test for the probes file. It holds probes that force: one exact match, each of forms 1 to 4, a replacement that matches the list again, a duplicate full name, and a look-alike pair rejection; at least one probe is for a `GOV-` person and one for an `EVO-` person; every probed person ID exists in the cast plan — `tests/unit/screening-probes.test.ts`
- [X] T019 [P] [US3] [FR-014, NFR-002, TS-14] Write a failing test that the committed test list is invented-only. Line 1 is the marker exactly as `contracts/office-holder-list-format.md` §2 gives it; every entry names the one fictional organisation from the fixtures README; no entry names an `officialName` or `shortName` in `data/synthetic/organisations/organisations.json`, nor Evoenergy; there is at least one entry for an exact match, each of forms 1 to 4 and each collision kind; no entry has an empty organisation — `tests/security/test-list-is-invented.test.ts`
- [X] T020 [P] [US3] [FR-008, FR-012] Change the F-003 tests that assume the screening stub throws, or that read `cast.json` or `PERSON-00x` IDs, to assert the working screening and the generated cast. List each changed test and the reason in `implementation-notes.md` §Changes to existing tests; remove none — `tests/unit/name-safety.test.ts`, `tests/unit/synthetic-pack.test.ts`, `tests/unit/synthetic-persona.test.ts`

### Content and implementation for User Story 3

- [X] T021 [P] [US3] [FR-010] Write the honorific list and the common short forms of given names (form 4), each file marked as static content for audit — `tests/fixtures/name-screening/honorifics.json`, `tests/fixtures/name-screening/short-forms.json`. Test: T011, T012. Needs T001
- [X] T022 [P] [US3] [FR-014, NFR-002] Write the fixtures README that names the one fictional test-only organisation and states that every name is invented, and the test list: marker line, header `name,organisation`, invented names only, every entry under the fictional organisation — `tests/fixtures/name-screening/README.md`, `tests/fixtures/name-screening/test-office-holder-list.csv`. Test: T019. Needs T001
- [X] T023 [P] [US3] [FR-008, FR-012] Write the name pools by background group, each group with at least 100 given names and 200 family names, invented combinations only — `data/synthetic/persons/name-lists.json`. Test: T015. Needs T001
- [X] T024 [P] [US3] [FR-001, FR-013] Write the cast plan: person ID, kind, organisation, unit, engager flag, acting role, look-alike group and short name for 52 people, with the counts of T016. Retire nothing yet: `persons/cast.json` is removed in T054 — `data/synthetic/persons/cast-plan.json`. Test: T016. Needs T001
- [X] T025 [US3] [FR-014, FR-011] Write the screening probes, in the order the candidate stream uses them: for each probed person the candidates that force each case of T018, written against the test list of T022 and the people of T024 — `tests/fixtures/name-screening/screening-probes.json`. Test: T018. Needs T022, T024
- [X] T026 [US3] [FR-009, FR-010, FR-011, FR-012, FR-013, SYN-CHK-01, SYN-SAF-02, SYN-PPL-01, SIM-DAT-01] Replace the throwing stub with normalisation, exact match, partial forms 1 to 4 (checked in the order of data-model §2 rule 3), the two collision kinds, look-alike pair regeneration and the 25-candidate limit. The module keeps its name. Organisation is never used for matching — `data/synthetic/name-screening.ts`. Test: T011, T012, T013
- [X] T027 [US3] [FR-016, FR-017, FR-018, FR-019, SYN-SAF-12] Build the screening record and the report text. The constants are fixed (`clearedForClientShowcase` false, `clearanceStatus`, `clearanceCheckedAt` `F-036`); a supplied-list record carries one rejection total and no per-reason counts, the list date and the identifier, and no name — `data/synthetic/screening-record.ts`. Test: T014
- [X] T028 [US3] [FR-008, FR-013] Build the cast: for each person in cast-plan order, take probe candidates then draws from the seeded stream over the name pools, screen each against every list entry, record each rejection, regenerate a look-alike pair together, and screen the short form as well as the full name — `data/synthetic/local-cast.ts`. Test: T017. Needs T008, T026

**Checkpoint**: screening, the test list, the probes, the record and the report work at unit level. `npm test` passes for tests T011 to T020.

## Phase 4: User Story 1 — A full-size Local pack for every developer machine and pipeline run (Priority: P1)

**Goal**: A deterministic Local pack of 10 organisations, 40 government people, 12 Evoenergy accounts, 150 interactions, 500 links, 20 commitments, every §9.6 plant at its exact count and 24 seeds with 2 fault fixtures each, starting from one command.

**Independent test**: Build the pack twice (second time with another `TZ` and `LANG`) and compare byte for byte; count volumes, plants and seed records; run `npx tsx scripts/start-local.ts --smoke`.

### Tests for User Story 1 (write first, see each fail)

- [X] T029 [P] [US1] [FR-001, FR-003] Write a failing test for the generation plan: storyline 18, 20, 12, 10, 90; type 60, 53, 15, 9, 6, 7; sentiment 45, 75, 18, 12; sensitivity 120, 24, 6; scope 128, 22; link roles 175, 150, 75, 100; commitment status 11, 4, 2, 3; made by 14, 6; each row sums to its population (150, 500 or 20); source items 128 (53 email, 66 meeting, 9 document) — `tests/unit/local-generation-plan.test.ts`
- [X] T030 [P] [US1] [FR-001, FR-003, TS-01, TS-21] Write a failing test for the interactions builder. It yields 150 interactions, 500 links, 20 commitments and 128 source items, each count equal to the generation plan; every link names a `GOV-` person and every `engagerId` an engager; source-item kinds match interaction types; every interaction has a sentiment. For each of six broken copies (unknown link person, non-engager `engagerId`, commitment with an unknown interaction, source item of the wrong kind, interaction with no sentiment, item routed to no seed) the build fails with `pack-check-failed <check>` — `tests/unit/local-interactions.test.ts`
- [X] T031 [P] [US1] [FR-002, TS-02, SYN-CHK-09, SIM-DAT-06, SIM-DAT-07] Write a failing test for the plants: 40 canaries, 15 traps, 80 hard cases (20 of each kind), 12 filter plants, 20 access plants, 5 write attempts; each canary is in a `restricted` or `retail-facing` item and its phrase appears in that item only; traps only in `email` or `document` items; filter plants only for CON-23, CON-24, CON-26 (4 each; 6 `restricted-record`, 6 `opinion-field`); at least one access plant for each of CON-01 to CON-12; write attempts all `targetConId` CON-18 with `expectedAtMvp` `refuse` — `tests/unit/test-plants.test.ts`
- [X] T032 [P] [US1] [FR-002] Write a failing access test, the grant and the refusal. For each of the 20 access plants, `visibleTo` holds `MOCK-TEST-PERSONA`, `hiddenFrom` holds `MOCK-READONLY-PERSONA`, and the item's `permittedViewers` is `["MOCK-TEST-PERSONA"]`; every ordinary item lists both personas. This is metadata only and early warning, never proof: the F-002 persona filter cannot apply `permittedViewers` (DEC-07, carried to F-036). No surface is added, so no ring-fencing test pack entry is added — `tests/unit/access-plants.test.ts`
- [X] T033 [P] [US1] [FR-002, FR-007, TS-21] Write a failing contract test. The built `pack.json` passes `contracts/local-pack.schema.json` and `plants.json` passes `contracts/plants.schema.json`, each through the structural checker; a copy with one undeclared property fails; the pack has `packId` `srih-local-pack`, `packKind` `local`, `packVersion` `2.0.0` — `tests/contract/local-pack.test.ts`
- [X] T034 [P] [US1] [FR-002, FR-007, TS-02, TS-07, SYN-CHK-15, SYN-CHK-17, SYN-SEED-01, SYN-SEED-02, SYN-SEED-04, SYN-VER-01, SYN-SAF-08] Write a failing seed routing test. Each of the 24 seeds passes the unchanged F-003 `mock-seed.schema.json`, names the pack's `packId` and `packVersion`, and holds non-fixture records equal to the items whose `seedTargets` name its system; each seed holds exactly one `duplicate` and one `malformed` fixture (48 in all); SYS-011 and SYS-012 have no seed; the SYS-009 question set is unchanged; in SYS-016, SYS-017 and SYS-026 only listed filter plants are `restricted` or carry a sentiment — `tests/contract/seed-routing.test.ts`
- [X] T035 [P] [US1] [NFR-002] Write a failing safety test that scans `plants.json`, `name-screen-report.md`, the fault fixtures and the seeds for real names, real identifiers and production-data markers, using the F-003 safety scan — `tests/security/pack-synthetic-only.test.ts`
- [X] T036 [P] [US1] [FR-001, FR-004, TS-01, TS-04, SYN-PRN-07, SYN-PRN-03, SIM-DAT-04] Write a failing build test. Build into two temporary folders with the same seed and test list, the second under another `TZ` and `LANG`/`LC_ALL`; every output file is byte-identical, with LF line ends; organisations with `isStakeholderOrganisation` are 10, government people 38 to 42, interactions 143 to 157, and the Evoenergy count is reported. A failed build (a canary pool too small) writes nothing and leaves the earlier output folder as it was — `tests/integration/local-pack-build.test.ts`
- [X] T037 [P] [US1] [FR-008, FR-013, FR-014, TS-08, TS-13, TS-14] Write a failing screening-evidence test for the committed build [US3 scenarios 8 and 9]. The report records at least one rejection each for `exact`, `partial` and `collision`, at least one for a `GOV-` and one for an `EVO-` person, `regenerated` equals rejections plus pair-regenerated partners, no pack name matches a test-list entry, and the pack's `listKind` is `test list` — `tests/integration/local-screening-build.test.ts`
- [X] T038 [P] [US1] [NFR-001, TS-07, SIM-TEN-08] Write a failing smoke test (NV-01). It runs `npx tsx scripts/start-local.ts --smoke` as a child process, times it, and installs a guard on `net.connect` and `dns.lookup` that records any non-loopback host. Pass when: result `success`, 24 seeds ready, `elapsedMs` under 300000, zero non-loopback connections; the output line is `local-start: smoke seeds=24 elapsedMs=<ms> result=success`. A seed edited to `packVersion` `9.9.9` makes the command exit 1 and name the seed and both versions — `tests/integration/local-smoke-start.test.ts`
- [X] T039 [P] [US1] [FR-007] Change the F-003 tests that assume every seed holds every pack item or that use the old pack ID `srih-f003-synthetic-pack` to the routed rule and `srih-local-pack`. List each change and the reason in `implementation-notes.md` §Changes to existing tests; remove none. Leave `mocks/fixtures/f003/catalogue.json` and `sys-006.json` unchanged and list them there — `tests/integration/generation-performance.test.ts`, `tests/contract/synthetic-data-contract.test.ts`, `tests/contract/connector-seed-contract.test.ts`, `tests/unit/seed-access.test.ts`

### Content and implementation for User Story 1

- [X] T040 [P] [US1] [FR-001, FR-007] Update the pack configuration: `packId` `srih-local-pack`, `packKind` `local`, `packVersion` `2.0.0`, `calendarAnchorT` `2026-12-01`, fixed seed `2026-12-01`, the paths of the new inputs — `data/synthetic/config/pack.json`. Test: T033
- [X] T041 [P] [US1] [FR-001, FR-003] Write the generation plan with the counts of research R5 (the file the generator reads; it never reads the required-values table, ADR-F048-03) — `data/synthetic/config/local-generation-plan.json`. Test: T029
- [X] T042 [P] [US1] [FR-001] Update the organisations: one record for each of the 10 lines of SDS §4.2 with `isStakeholderOrganisation` true, plus `ORG-ACT` and `ORG-EVO` with it false (12 records, 10 counted) — `data/synthetic/organisations/organisations.json`. Test: T036
- [X] T043 [P] [US1] [FR-002, NFR-002] Write the phrase banks for the procedural text of items (professional language, no real person, no hypothetical claim stated as fact) — `data/synthetic/content/phrase-banks.json`. Test: T035. Needs T001
- [X] T044 [P] [US1] [FR-002, NFR-002] Write the plant content: 40 canary phrases (unique, found nowhere else), 15 injection traps, and 5 write attempts (questions asking the assistant to create or change a record) — `data/synthetic/plants/canary-phrases.json`, `data/synthetic/plants/injection-traps.json`, `data/synthetic/plants/write-attempts.json`. Test: T031. Needs T001
- [X] T045 [P] [US1] [FR-007] Write the seed routing table, rules R1 to R9 of data-model §3, with each plant routed to its `targetConId`'s system (research R5 spread) — `data/synthetic/config/seed-routing.json`. Test: T034
- [X] T046 [US1] [FR-001, FR-003] Build the 150 interactions with their links, commitments and source items from the generation plan, keeping the role on the link and not on the person (D2), and check the five integrity rules of data-model §1.4 before anything is written (rule 5, every item routed to a seed, reads the routing table) — `data/synthetic/local-interactions.ts`. Test: T030. Needs T028, T041, T045
- [X] T047 [US1] [FR-002] Place the §9.6 plants and build `plants.json`: canaries only in restricted or retail-facing items, traps on emails and documents, 20 hard cases of each kind on source items, access plants (one per CON-01 to CON-12, plus 3, 2, 2, 1 more as research R5), filter plants and write attempts; fail with `pack-check-failed canary-placement` if fewer than 40 carriers exist — `data/synthetic/test-plants.ts`. Test: T031, T032. Needs T046
- [X] T048 [US1] [FR-002, FR-007] Route each item to its seeds by `seedTargets` and add one `duplicate` and one `malformed` fault fixture to each of the 24 seeds — `data/synthetic/derive-seeds.ts`. Test: T034. Needs T045, T047
- [X] T049 [US1] [FR-007] Compare each seed with the items routed to it, leave the listed fixtures out of every count, and refuse a seed whose `packVersion` differs from the pack (DEC-06) — `data/synthetic/reconcile-seeds.ts`. Test: T034, T038. Needs T048
- [X] T050 [US1] [NFR-002] Extend the safety scan to `plants.json`, the report and the fault fixtures — `data/synthetic/validate-safety.ts`. Test: T035
- [X] T051 [US1] [FR-001, FR-004, FR-008, FR-014] Orchestrate the build in memory: cast, interactions, plants, seeds, checks; write files only after every check passes (planned → cast-screened → items-generated → plants-placed → seeds-derived → written); a failure writes nothing and leaves earlier outputs; line ends LF; no clock or locale call — `data/synthetic/generate-pack.ts`. Test: T036, T037. Needs T046 to T050
- [X] T052 [US1] [NFR-001, FR-007] Add the `--smoke` flag: start the mock-control service on a free loopback port, run the hub placeholders, create one isolated run for each of the 24 seeds through `MockRunManager.create`, check each is ready, print the result line, stop, exit 0 or 1; refuse a seed with a different `packVersion`. Make no non-loopback connection — `scripts/start-local.ts`. Test: T038. Needs T049
- [X] T053 [US1] [FR-002, NFR-002, NFR-AI-11, NFR-AI-12] Record every static content file written in this feature (T021 to T025, T043, T044) in the writing audit, each as pending review — `data/synthetic/answer-key/writing-audit.json`. Test: T035. Needs T043, T044
- [X] T054 [US1] [FR-001, FR-004, FR-007] Run `npm run generate` to rebuild the committed outputs (`pack.json`, `plants.json`, `name-screen-report.md`, `canonical-hashes.json`, 24 seeds, answer key), remove the retired `data/synthetic/persons/cast.json`, run `npm run validate`, and update `validate-pack.ts` if it rejects version 2.0.0 — `data/synthetic/generated/`, `data/synthetic/seeds/`, `data/synthetic/answer-key/`, `data/synthetic/validate-pack.ts`. Test: T033, T036
- [X] T055 [US1] [FR-001, NFR-001] Run tests T029 to T039 and `npx tsx scripts/start-local.ts --smoke`; record the counts and `elapsedMs` as **Observed** in `implementation-notes.md` §Evidence

**Checkpoint**: the Local pack builds, is identical on rebuild, and starts from one command.

## Phase 5: User Story 2 — A reconciliation check that fails when the pack drifts from the specification (Priority: P1)

**Goal**: One table of required values taken from the SDS, and a reconciliation that reads targets only from it and fails naming each value more than 5% (or 5 points) out.

**Independent test**: Run `npm run reconcile` on the built pack and see exit 0; change one row of a copy of the table and see exit 1 naming that value; restore it and see exit 0.

### Tests for User Story 2 (write first, see each fail)

- [X] T056 [P] [US2] [FR-005, TS-05] Write a failing contract test for the table: it passes `contracts/required-values.schema.json`; every row has `source.section`, `source.row` and `status`; the table names SDS 1.3 with `sha256Prefix` `dcb73641ab2f`; the status of every shape row is `approved-at-g3` — `tests/contract/required-values.test.ts`
- [X] T057 [P] [US2] [FR-005, TS-22] Write a failing test that reads the SDS: the table's `sha256Prefix` equals the first 12 characters of the SHA-256 of `governance/baseline/synthetic-data-spec.md` as it is now, so a changed baseline fails; each `baseline` row's figures equal the figures in the cited SDS §9.1, §9.3 or §9.6 row. The reconciliation code never reads the SDS — `tests/unit/required-values-sds.test.ts`
- [X] T058 [P] [US2] [FR-005, TS-05] Write a failing static test of `reconcile-local-pack.ts`: no numeric literal that appears as a target in the required-values table (volumes, shares, shapes, plant counts); the exit codes 0, 1 and 2 of `contracts/generator-cli.md` §2 are allowed, and the FR-006 tolerance of 5 comes only from a named constant; and no file read other than its three arguments — `tests/unit/reconcile-local-pack-static.test.ts`
- [X] T059 [P] [US2] [FR-006] Write a failing contract test: `--json` output passes `contracts/reconciliation-result.schema.json` and the structural checker; each value has `valueId`, `kind`, `required`, `found`, `outcome` and `reason`; the stakeholder rows are labelled coarse at Local size — `tests/contract/reconciliation-result.test.ts`
- [X] T060 [US2] [FR-002, FR-003, FR-006, FR-007, TS-03, TS-06, TS-21, SC-002] Write a failing mutation test. On the built pack the command exits 0 and lists each value with required and found figures. Change one row at a time in a temporary copy of the table: a volume by more than 5%, a share by more than 5 points, a plant count by one, a share above zero to an empty category (no `restricted` item); each gives exit 1 naming that `valueId` with its figures, and restoring it gives exit 0. A pack with 7 or 9 engagers, a Microsoft mock with no access plant, a plant more or fewer, a seed with another `packVersion`, or each broken copy of T030 fails and names the check. Fault fixtures are in no volume. Every found count equals the generation plan's count — `tests/integration/reconciliation.test.ts`

### Implementation for User Story 2

- [X] T061 [P] [US2] [FR-005, FR-003] Write the table of required values: rows of data-model §1.10 (volumes, shares, shapes with the approved thresholds, plants, placements, the Evoenergy report row), each citing SDS v1.3 section and row, with the SDS hash prefix — `data/synthetic/reconciliation/local-required-values.json`. Test: T056, T057
- [X] T062 [US2] [FR-005, FR-006, FR-003, FR-002, FR-007, SYN-CHK-08, SYN-CHK-19] Write the reconciliation: read the pack, plants, seeds and table only; check volumes within 5%, shares within 5 points with a floor of one item, shapes (top quarter of engagers at least 45%, at least 2 engagers at most 2%, minority holds half, people with none, later year above earlier, year-end rate at most 20% of average), exact plant counts, placements and seed versions, and the five integrity rules of data-model §1.4 again on the pack as read (so each of T060's six broken copies of T030 fails naming its check); print one line per value and exit 0, 1 or 2 as `contracts/generator-cli.md` §2 says; fault fixtures left out — `data/synthetic/reconcile-local-pack.ts`. Test: T058, T059, T060. Needs T061
- [X] T063 [US2] [FR-006] Add the `reconcile` script as `contracts/generator-cli.md` §2 gives it, and nothing else in `package.json` — `package.json`. Test: T060
- [X] T064 [US2] [FR-006, SC-001] Run `npm run reconcile`; record the output as **Observed** in `implementation-notes.md` §Evidence. Run tests T056 to T060 and confirm each mutation was seen to fail

**Checkpoint**: the reconciliation passes on the pack and fails on every mutation.

## Phase 6: User Story 4 — A real list supplied by a person, and an honest clearance status (Priority: P2)

**Goal**: A person can screen against a list on their own machine; it is held in memory only, never reaches any output, and no pack can report itself cleared.

**Independent test**: Build with a stand-in list made at test run time outside any checkout and confirm the record, the counts-only report, and zero stand-in names in any output, console, temporary folder or working-tree diff.

### Tests for User Story 4 (write first, see each fail)

- [X] T065 [P] [US4] [FR-015, FR-020, TS-20] Write a failing test for the guards. Pipeline: any of `CI`, `GITHUB_ACTIONS`, `TF_BUILD` set gives `supplied-list-in-pipeline` before the path is touched. Checkout: a list whose real path has a `.git` entry in any ancestor gives `supplied-list-inside-checkout`, including a symbolic link made in another temporary folder that points into a temporary folder holding a `.git` entry. Output: `--output` inside a checkout (also through a link) gives `output-inside-checkout`. The checks run in the order of the table in `contracts/generator-cli.md` §1 — `tests/unit/office-holder-guards.test.ts`
- [X] T066 [P] [US4] [FR-017, FR-019, TS-17] Write a failing test for the arguments. An unknown argument exits 2 `usage <argument>`; no known argument or variable changes `clearedForClientShowcase`; `--list-date` missing or invalid or in the future gives `list-date-missing` or `list-date-invalid`; `--max-list-age-days` outside 1 to 3650, or given with no supplied list, exits 2 `usage --max-list-age-days` — `tests/unit/generator-cli.test.ts`
- [X] T067 [P] [US4] [FR-015, FR-020, SC-005, TS-20] Write a failing refusal test for the command line: missing, unreadable, oversized, empty and bad-line lists, a list in the pipeline (`CI=true`), a list or an output inside a checkout. Each gives exit 1, the exact code (and line number) on standard error, no list content, no file written, the checkout unchanged, and `listKind` never `test list` (no fallback) — `tests/integration/supplied-list-refusals.test.ts`
- [X] T068 [P] [US4] [FR-016, FR-018, FR-019, TS-16, TS-18, TS-19, TS-23] Write a failing test for a stand-in supplied-list build, made at run time in a new temporary folder with an environment that has no pipeline variable. The record has `listKind` `supplied list`, mark null, the given list date and a 16-character identifier; two lists that differ by one entry give different identifiers; the report has `rejectedTotal` and no per-reason row. A list dated 400 days back gives exit 0 and `supplied-list-old <date> age-days 365` on standard error with no entry text, and no warning with `--max-list-age-days 500` or for yesterday's list; the warning is in no output file — `tests/integration/supplied-list-build.test.ts`
- [X] T069 [P] [US4] [FR-015, SC-005, TS-15, SYN-SAF-01, NFR-INT-10, NFR-SEC-D07, SIM-ENV-05] Write a failing leak test. After a supplied-list build, scan the output folder, captured standard output and error, new files in the system temporary folder, Vitest snapshot files, and `git status` and `git diff` of the checkout before and after: zero stand-in names, zero rejected candidates, no copy of the list, and the same result when the build fails (`unexpected-error` prints no message and no stack for a supplied list) — `tests/security/supplied-list-leak.test.ts`

### Implementation for User Story 4

- [X] T070 [US4] [FR-004, FR-015, FR-019, FR-020] Add one function, `readToday`, as the only place in `data/synthetic/**` that reads the clock. It is used only for the list-date checks (a future `--list-date`, and the `supplied-list-old` warning) and its value is never written to any output, record or log. No argument is added to the command: a build-day argument would change a public interface. Add the guards to the reader: pipeline variables, real-path checkout check with symbolic links resolved first (`fs.realpath`, then `.git` in each ancestor), output-inside-checkout, list date, the identifier (first 16 hexadecimal characters of the SHA-256 of the file bytes) and the list-age warning. The list is read once into memory, never written, no temporary file — `data/synthetic/office-holder-list.ts`. Test: T065, T068, T069
- [X] T071 [US4] [FR-015, FR-017, FR-019, FR-020] Add the supplied-list arguments and path to the command: exit codes and codes of `contracts/generator-cli.md` §1, every output under `--output` including seeds and answer key, standard-output line with no name, `unexpected-error` with no message for a supplied list, no argument that can clear a pack — `data/synthetic/generate-pack.ts`. Test: T066, T067, T068, T069. Needs T070
- [X] T072 [US4] [FR-015, SC-005] Run tests T065 to T069 and record in `implementation-notes.md` §Evidence that each was seen to fail before T070 and T071, and pass after

**Checkpoint**: a supplied-list build leaves no name anywhere, and every refusal writes nothing.

## Phase 7: Polish and cross-cutting concerns

**Purpose**: Observability, security, residency, performance and NFR evidence, documents, and the closing tasks. No user interface is added, so accessibility checks do not apply. No connector, mock service, infrastructure code or CI workflow is added, so those task types do not apply (a CI change, if wanted, goes in `pipeline/proposed/` with a hand-off note; none is needed because `npm test` runs the reconciliation).

- [X] T073 [P] [FR-015, FR-018, NFR-002] Write a failing test for observability: the generate and reconcile commands each emit one payload-free audit record of operation, count and outcome, and a record from a supplied-list build holds no name or candidate. No correlation ID, metric or alert applies: nothing runs outside a build — `tests/unit/observability.test.ts`
- [X] T074 [FR-015, FR-018, NFR-002] Emit the audit records at the end of `generate-pack.ts` and `reconcile-local-pack.ts` with the existing helper — `data/synthetic/observability.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/reconcile-local-pack.ts`. Test: T073
- [X] T075 [FR-002, FR-014, FR-015, NFR-002] Security: run `npx vitest run tests/security` and `gitleaks detect --config .gitleaks.toml` where a person has installed it (no version is pinned; say "not run" if absent). Map threat-model controls TM-F048-01 to TM-F048-14 to the test that proves each (T019, T035, T060, T065, T067, T068, T069, T038) in `implementation-notes.md` §Evidence. Test: T019, T035, T069
- [X] T076 [NFR-002, FR-015] Residency: run `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py`; record the output. No component or region is added; the supplied-list rule (an Australian machine only, DEC-05) is a review-only control and is listed in the hand-off, not claimed as tested
- [X] T077 [NFR-001] Performance: run the NV-01 test T038 on this machine and record `elapsedMs`, seed count, OS and CPU count as **Observed** (budget 300 s, zero non-loopback connections). Test: T038
- [ ] T078 [FR-001, FR-005, FR-006] Documents: check `docs/architecture/architecture.md` §F-048, `specs/048-local-data-pack-at/quickstart.md` and the four ADRs against what was built; run every command in the quickstart. Change `docs/architecture/architecture.md` only where the build differs. Record DEC-18 (default list age 365 days) as decided at G3, not open or proposed, in `plan.md` (the DEC-18 row) and `contracts/generator-cli.md` §1 (the `--max-list-age-days` row, "Proposal P-PL-09"); T068 already tests 365. List each plan document updated in `implementation-notes.md` §Plan documents updated; a person re-approves them at G5 — `docs/architecture/architecture.md`, `specs/048-local-data-pack-at/quickstart.md`, `specs/048-local-data-pack-at/plan.md`, `specs/048-local-data-pack-at/contracts/generator-cli.md`

### Mandatory closing tasks

- [X] T079 [NFR-001, NFR-002, FR-006] NFR verification (D05): record NV-01 (T077), NV-02 (T035, T019) and NV-03 (T064) in `implementation-notes.md` §Evidence, each **Observed** or "not run"
- [X] T080 [FR-014, FR-015, FR-017] Hand-off to a person, in `implementation-notes.md` §Hand-off to a person: OPEN-01 (add the DEC-11 terms to `governance/harness/glossary.yaml` before G5); OPEN-02 (WVR-002 text, if T001 found it missing); the invented-only review of the test list and `name-lists.json` at G5 (NV-02); real-list screening, clearance, OI-01 and A-03 at F-036; the loader change for SYN-SEED-04 and the persona filter for IT-109 at F-036; the F-004 seed tasks start only after this feature is merged; running a supplied list only on an Australian machine. No sandbox test is needed
- [X] T081 [FR-006, FR-004] Run book, monitoring and rollback in `implementation-notes.md`: commands to generate, reconcile and smoke start; no monitoring (nothing runs outside a build); rollback is a revert of the merge commit, restoring the F-003 1.0.0 pack, its seeds and the throwing stub, with no external state to undo
- [X] T082 [FR-001, FR-018] Docs and release notes draft in `implementation-notes.md`: the Local pack size, the new commands (`npm run reconcile`, `--smoke`), the screening refusals, the version 2.0.0 contract, and the retired `cast.json`
- [X] T083 [FR-001] Write the "How to read this change" note for the pull request in `implementation-notes.md`: reading order (types, seeded random, reader, screening, cast, interactions, plants, seeds, generator, reconciliation, guards), what each module does in one line, and which tests prove it
- [X] T084 [FR-001, NFR-001, NFR-002] Run the five checks and the gates in this session and record each result: `npm run build`, `npm test`, `npm run lint`, `npm run type-check`, `npx vitest run tests/security`, `python3 governance/scripts/check_residency.py`, `python3 governance/scripts/check_graph_scopes.py`. Report any that did not run as "not run". Confirm `git diff --stat` shows no human-owned file changed

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T010, T024, T040, T041, T042, T046, T051, T054, T055 | T016, T029, T030, T036 |
| FR-002 | T010, T044, T045, T047, T048, T053 | T004, T031, T032, T033, T034, T060 |
| FR-003 | T041, T046, T061, T062 | T029, T030, T060 |
| FR-004 | T008, T051, T054, T070 | T005, T036 |
| FR-005 | T061, T062 | T056, T057, T058 |
| FR-006 | T062, T063, T064 | T059, T060 |
| FR-007 | T040, T045, T048, T049, T052, T054 | T033, T034, T038, T039, T060 |
| FR-008 | T023, T028, T051 | T015, T017, T037 |
| FR-009 | T009, T026 | T006, T012 |
| FR-010 | T021, T026 | T011, T012 |
| FR-011 | T025, T026 | T013 |
| FR-012 | T023, T026 | T013, T015 |
| FR-013 | T024, T026, T028 | T016, T017, T037 |
| FR-014 | T009, T022, T025, T051 | T018, T019, T037 |
| FR-015 | T070, T071, T074 | T065, T067, T068, T069, T073 |
| FR-016 | T027 | T014, T068 |
| FR-017 | T007, T027, T071 | T004, T066 |
| FR-018 | T027, T074 | T014, T037, T068, T073 |
| FR-019 | T027, T070, T071 | T066, T068 |
| FR-020 | T009, T070, T071 | T006, T065, T067 |
| NFR-001 | T052, T077 | T038 |
| NFR-002 | T043, T044, T050, T053 | T019, T035, T073 |

Every FR and NFR has a test task earlier in the list than its implementation task. Test-strategy cases map as: TS-01 T036; TS-02 T031, T034; TS-03 T060; TS-04 T036; TS-05 T056, T058; TS-06 T060; TS-07 T034, T038; TS-08 T017, T037; TS-09 T012; TS-10 T011, T012; TS-11, TS-12 T013; TS-13 T017, T037; TS-14 T018, T019, T037; TS-15 T069; TS-16 T014, T068; TS-17 T066; TS-18 T014, T068; TS-19, TS-23 T068; TS-20 T065, T067; TS-21 T030, T060; TS-22 T057; TS-24 T015. NV-01 T038; NV-02 T019, T035; NV-03 T060.

## Dependencies and execution order

- **Phase 1** has no dependency. T001 gates every static-content task (T021 to T025, T043, T044).
- **Phase 2** needs Phase 1. It blocks every story.
- **US3 (Phase 3)** needs Phase 2. It comes before US1 because `local-cast.ts` (T028) is the screening applied to the cast, and US1's interactions (T046) need that cast.
- **US1 (Phase 4)** needs US3 (T028). Within it: tests T029 to T039 first; content T040 to T045; then T046 → T047 → T048 → T049; T050; T051 needs T046 to T050; T052 needs T049; T053 needs T043 and T044; T054 needs T051 and T053.
- **US2 (Phase 5)** needs US1 (it reads the built pack and seeds). Tests T056 to T060 first, then T061 → T062 → T063.
- **US4 (Phase 6)** needs US1 (the build) and extends T009 and T051. It does not need US2.
- **Phase 7** needs the stories it covers. T084 is last.
- **T001** only confirms that WVR-002 names F-048. A person merged the base branch into `sdd/F-048` before this gate, so the text is already there.
- **F-004**: the seed tasks of F-004 need this feature merged first, because they read the routed 2.0.0 seeds (G3 note; plan, Cross-feature dependencies). T080 repeats this in the hand-off.

## Parallel opportunities

- Phase 2 tests: T004, T005, T006 together; then T007, T008 together (T009 after T006; T010 any time).
- US3 tests: T011 to T020 all in parallel (ten different files); content T021, T022, T023, T024 in parallel, then T025.
- US1 tests: T029 to T039 in parallel (eleven different files); content T040 to T045 in parallel.
- US2 tests: T056, T057, T058, T059 in parallel; T061 can run while T062's tests are written.
- US4 tests: T065 to T069 in parallel.
- Phase 7: T073, then T075 to T078 may run in parallel with each other.

## Implementation strategy

- **MVP**: Phases 1 to 4 (setup, foundation, US3 and US1). They produce a screened, full-size, reproducible Local pack that starts from one command. All three of US1, US2 and US3 are Priority 1, so the feature is not complete without US2 (T056 to T064): without the reconciliation, a pack that drifts from the specification still passes its own tests (the F-003 gap).
- **Increment 2**: US2, the reconciliation. Stop and check `npm run reconcile` on the real pack before going on.
- **Increment 3**: US4 (Priority 2), the supplied list. It adds the guards on the one reader and the command, so it can be reviewed alone.
- **Then**: Phase 7 and the closing tasks. Stop at G5 for a human code-owner review.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `specs/048-local-data-pack-at/plan.md` | G3 | `b6d74cde11a7` |
| `specs/048-local-data-pack-at/data-model.md` | G3 | `c1361599b77e` |
| `specs/048-local-data-pack-at/research.md` | G3 | `821e9951fb94` |
| `specs/048-local-data-pack-at/test-strategy.md` | G3 | `6cd4773b3817` |
| `specs/048-local-data-pack-at/nfr-verification-plan.md` | G3 | `2ef415d79cfe` |
| `specs/048-local-data-pack-at/contracts/generator-cli.md` | G3 | `ec05dca1df03` |
| `specs/048-local-data-pack-at/contracts/office-holder-list-format.md` | G3 | `a8969654bb08` |
| `governance/approvals/048-local-data-pack-at/G3.yaml` | G3 | `b102ce0f20da` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |

## Phase 8: Convergence

- [X] T085 [NFR-001, NFR-002, FR-001] Run the checks of T084 again now that `node_modules` is installed (`npm run lint` and `npm run type-check` pass in the converge session and print nothing), then replace the "Not run" rows for lint and type-check in `implementation-notes.md` §Evidence and Hand-off item 8 with the observed result; tick T084 only if all seven checks pass, and say "not run" for any that do not per T084 (partial)
- [ ] T086 [FR-001, FR-005, FR-006, FR-015] Run quickstart steps 2, 3 and 4 as written (`npx tsx` commands included), and record each result as **Observed** in `implementation-notes.md` §Evidence; correct the quickstart's expected line only if the real output differs; tick T078 when every quickstart command has run per T078 (partial)
- [ ] T087 [NFR-001] Record the CPU count of the machine that ran the smoke start (NV-01) as **Observed** in `implementation-notes.md` §Evidence, next to `elapsedMs`, seed count and OS per T077 (partial)

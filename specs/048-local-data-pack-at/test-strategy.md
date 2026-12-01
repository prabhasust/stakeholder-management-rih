# F-048 Test Strategy (D07)

**Status:** proposal for G3. **Rule:** every test below is written first and seen to fail before the code that makes
it pass (P10). Each one asserts what a caller observes: a count, an exit code, a refusal code, a file's content, or
the absence of a name. No test uses a real person's name or a real office-holder list.

## Levels

| Level | Folder | What it covers |
|---|---|---|
| Unit | `tests/unit/` | Normalisation and match forms; list reader and guards; seeded random stream; cast screening; plants; screening record and report text |
| Contract | `tests/contract/` | Generated `pack.json`, `plants.json`, the table and a reconciliation result against the F-048 schemas, refusing undeclared properties (`check-structure.ts`); every seed against the unchanged F-003 seed schema |
| Integration | `tests/integration/` | Full test-list build, rebuild comparison, reconciliation pass and mutation, supplied-list stand-in builds, smoke start |
| Security | `tests/security/` | Leak scan for the stand-in list; the test list is invented-only and under the fictional organisation |

**Stand-in supplied lists:** made at test run time in a new folder under the system temporary folder, outside any
checkout. Names are built from random letters (`node:crypto`), so no committed file holds them. To force
rejections, the test adds entries equal to candidates the generator will draw. It gets these from the exported
candidate function, so they are combinations from the committed name lists, not committed strings. Tests call
the generator function with an injected environment that has no pipeline variables. The command-line pipeline
refusal is tested separately with `CI=true` (research R10).

These tests rest on decision DEC-13 (product owner, 2026-12-01, option A of CHK001): FR-014 limits the test-list rule
to the committed pack and every automated build of the committed pack, and FR-015 applies the pipeline rule to real
lists, so an invented stand-in list made at test run time is allowed. No test uses a real list.

## Test cases

| ID | Requirement | Given / when | Then (observable) |
|---|---|---|---|
| TS-01 | FR-001, SC-001 | The committed test-list build | Organisations with `isStakeholderOrganisation` = 10; government people 38 to 42; interactions 143 to 157 (fixtures not counted); the reconciliation output lists the Evoenergy count as `reported` |
| TS-02 | FR-002, SC-001 | The same build | Canaries 40, traps 15, hard cases 80, filter plants 12, access plants 20, write attempts 5, fault fixtures 2 in each of the 24 seeds (48 in total). Each meets its placement rule (data-model §1.6). Each of CON-01 to CON-12 has at least one access plant. In SYS-016, SYS-017 and SYS-026, only listed filter plants are restricted or carry a sentiment |
| TS-03 | FR-003, SC-001 | The same build | Every share within 5 percentage points of its target, and at least one item where the target is above zero; every shape rule passes: exactly 8 of the 12 Evoenergy accounts are engagers, the 2 busiest engagers hold at least 45% of interactions, at least 2 engagers hold at most 2% each, and the year-end rate is at most 20% of the average daily rate. A pack with 7 or 9 engagers fails. Every found count also equals the generation plan's count exactly (research R5), so a generator drift the 5-point tolerance would hide (a 4% target allows 0% to 9%) still fails here |
| TS-04 | FR-004, SC-003 | Two builds into two temporary folders with the same config, seed and test list; the second with a different `TZ` and `LANG`/`LC_ALL` | Every output file is byte-identical, including `name-screen-report.md` with its rejected and replacement names. Files are written with LF line ends. Code uses no locale-dependent call (`toLowerCase`, code-point sort, never `localeCompare`). The claim is for one Node version (`.nvmrc`) on any machine; it is not tested across Node versions |
| TS-05 | FR-005 | The table file | Every row has `source.section`, `source.row` and `status`, and the table names SDS 1.3 with hash `dcb73641ab2f`. A static test of `reconcile-local-pack.ts` finds no numeric target literal and no file read other than its three arguments. A target is a figure from the table (a count, a share or a range). The allowed literals are 0, 1, 100 and the FR-006 tolerance of 5, held once as a named constant |
| TS-06 | FR-006, SC-002 | Copy the table to a temporary folder; change one row at a time: a volume by more than 5%, a share by more than 5 points, a plant count by one, a share above zero to an empty category (for example no `restricted` item) | Exit 1 and the failing row's `valueId` with its required and found figures; restoring the row gives exit 0. The fault fixtures are not counted in any volume |
| TS-07 | FR-007 | The build; then a seed edited to `packVersion` `9.9.9` | Every seed's `packId` and `packVersion` equal the pack's, and its non-fixture records equal the items routed to it. The edited seed fails reconciliation and `--smoke` |
| TS-08 | FR-008 | The build | `namesScreened` equals the names in the finished pack (data-model §1.8): each full name, plus the short form for the short-name person. Every accepted name has a screening outcome, and none skipped screening (the generator exposes no unscreened path) |
| TS-09 | FR-009 | A candidate identical, after normalisation, to an entry under another organisation; and, in an in-memory list inside the test, an entry with an empty organisation | Rejected as `exact`; `entriesWithNoOrganisation` counts the empty-organisation entry. The committed list has none (contracts/office-holder-list-format.md §2) |
| TS-10 | FR-010 | One candidate per form 1 to 4; and near misses outside the four forms (same given name with another family name; a family name differing by one letter); and the normalisation cases of data-model §2 rule 1: an apostrophe, a hyphenated family name, an accent, a letter that does not decompose, a one-token name | Each form is rejected with its form number; each near miss is accepted; each normalisation case behaves as the rule says |
| TS-11 | FR-011 | A replacement that matches the list; a candidate equal to an accepted person's full name; the two look-alikes | The first two are rejected as `collision` with their kind; the look-alikes are not collisions |
| TS-12 | FR-012 | A probe set where a person's first 25 candidates all match | Exit 1 with `person-could-not-be-named <personId>`, the name never printed, nothing written |
| TS-13 | FR-013 | The build; and a probe that rejects one look-alike | After screening, two people in different organisations share surname and initial, and the short-name person exists. When one look-alike is rejected, both are replaced and the report marks `yes` in "Pair regenerated", and `regenerated` is the rejected candidates plus those `yes` rows |
| TS-14 | FR-014, SC-004 | The test list and the build | The marker line is present; every entry names the fictional organisation, which is not in `organisations.json`. The list covers each case. The build records at least one `exact`, `partial` and `collision`, at least one rejection for a `GOV-` person and one for an `EVO-` person, and `regenerated` equals the rejections plus the pair-regenerated partners (data-model §1.8). No pack name matches a list entry. The committed pack's `listKind` is `test list` |
| TS-15 | FR-015, SC-005 | A stand-in supplied list and an output folder in the temporary folder | The scan of the output folder, captured standard output and error, new temporary files, Vitest snapshot files and the checkout's `git status` and `git diff` before and after finds 0 stand-in names and 0 rejected candidates. No copy of the list remains |
| TS-16 | FR-016, SC-006 | A test-list build; a stand-in supplied-list build | `listKind` `test list` with mark `screened against a test list only`; `listKind` `supplied list` with mark null. Both have `clearanceStatus` `not cleared for a client showcase` |
| TS-17 | FR-017, SC-006 | The schema and the CLI | The structural check refuses a pack with `clearedForClientShowcase: true`; the argument parser rejects any unknown argument, and no known argument changes clearance |
| TS-18 | FR-018 | Both builds | Test list: every field of `contracts/name-screen-report.md`, one row per rejected candidate. Supplied list: `rejectedTotal` and the other counts, no "Rejected: exact", "partial" or "collision" row in the report, `null` for those three in the pack record, and no "Rejected names" section. Fail: any per-reason or per-form count in a supplied-list report or record |
| TS-19 | FR-019 | Two stand-in lists that differ by one entry | Different 16-character identifiers; the given list date is recorded; the record holds no name |
| TS-20 | FR-020, SC-005 | Each refusal of `generator-cli.md`: missing, unreadable, oversized, empty, bad line, inside a checkout, **a symbolic link from outside into a checkout** (a stand-in list inside a temporary folder that holds a `.git` entry, reached through a link made in another temporary folder), in the pipeline (`CI=true`), output inside a checkout (also through a link), list date missing or invalid | Exit 1; the exact code (and line number) on standard error; no list content; nothing written; `listKind` never becomes `test list` (no fallback); the checkout is unchanged |
| TS-21 | FR-003, FR-006, FR-007 | The build; then copies of the pack each broken in one way: a link to an unknown person, an `engagerId` that is not an engager, a commitment with an unknown interaction, a source item of the wrong kind, an interaction with no sentiment, an item routed to no seed | The generator and the reconciliation command each fail with `pack-check-failed <check>` (data-model §1.4 integrity rules); the unbroken pack passes |
| TS-22 | FR-005 | The table file and `governance/baseline/synthetic-data-spec.md` | The table's `sha256Prefix` equals the first 12 characters of the SHA-256 of the SDS file as it is now, so a changed baseline fails the test. Each `baseline` row's figures equal the figures in the cited SDS §9.1, §9.3 or §9.6 row, read from the SDS text. This test reads the SDS; the reconciliation code never does |

| TS-23 | FR-019 | A stand-in list dated 400 days before the build day, built with the default and with `--max-list-age-days 500`; and a list dated yesterday | Default: exit 0 and `supplied-list-old <date> age-days 365` on standard error, with the date and the age and no entry text. With 500, or for yesterday's list: no warning. The warning is in no output file, so two builds of the same inputs still match byte for byte |
| TS-24 | FR-012, CHK022 | `data/synthetic/persons/name-lists.json` | Every background group holds at least 100 given names and at least 200 family names, counted by the test. Fail: any group below either figure |

## Success criteria coverage

| SC | Tests |
|---|---|
| SC-001 | TS-01, TS-02, TS-03 |
| SC-002 | TS-06 |
| SC-003 | TS-04 |
| SC-004 | TS-14, TS-08 to TS-11 |
| SC-005 | TS-15, TS-18, TS-20, TS-23 |
| SC-006 | TS-16, TS-17 |
| SC-007 | NV-01 (`nfr-verification-plan.md`) |

## Changes to existing tests

F-003 tests that assume every seed holds every pack item, or that read `cast.json` or `PERSON-00x` IDs, are
updated to the routed rule and the generated cast (ADR-F048-02). Each change is listed in
`implementation-notes.md` with the reason. No test is removed to get a pass.

Consumers of the F-003 pack outside `data/synthetic/` (**Observed**: a search of the repository, excluding
`node_modules`, `.sdd` and `specs/`, for `cast.json`, `PERSON-00` and `srih-f003-synthetic-pack`):

- `tests/integration/generation-performance.test.ts` uses the old pack ID as a literal. It is updated.
- `mocks/fixtures/f003/catalogue.json` and `sys-006.json` carry the old pack ID. No code reads them
  (`specs/003-synthetic-data-pack-and/tasks.md` T045 is their only mention). They are left unchanged and listed in
  `implementation-notes.md`.

CR-F048-01 says no consumer exists outside `data/synthetic/` and `tests/`; that is corrected by the second bullet,
which is files, not readers.

## Not tested here

- The IT-109 access test and IT-101 for every mock: F-036.
- The IT-119 refusal: F-029.
- Real-list screening: F-036, Manifest decision 5.
- OI-01: F-036.
- Review-only controls, with no automated test (the owner is in `plan.md` DEC-05 and `nfr-verification-plan.md` NV-02):
  that a supplied list is used only on the data designer's own machine and never in a shared or hosted environment
  (D-Q7; the pipeline-variable guard is an accident guard that a person can unset, research R10); and that the
  committed test list holds no real person's name (the invented-only review).

No sandbox or live test is needed.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |

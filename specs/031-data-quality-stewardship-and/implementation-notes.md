# F-031 Implementation notes: Data quality, stewardship and weekly digest

Branch `sdd/F-031`. Nothing was committed, pushed or opened as a pull request (apply-feedback rule 4). Evidence is
**Observed** (run in this session) unless marked **Inferred** or **not run**. These notes describe the diff as it stands after
pr-feedback-5; the logs of earlier rounds (stops, fix-failures rounds, "earlier rows change" findings) were removed because they
no longer match it. `tasks.md` is changed only by ticks.

## How to read this change

Read in this order; each step names the tests that prove it. The notice work (T086, T088, T089, T092 to T102, T132, T133) is not
built, by owner decision DEC-F031-01 option A.

1. **Store, access and rules** (T007 to T017, T134 to T136): steward, confirmedOn and recertify fields in the records mock and connector, the `recertify` grant, `packages/data-quality-rules`, the settings. Tests: `tests/contract/record-store-f031*.test.ts`, `tests/unit/data-quality-rules-*.test.ts`.
2. **Pack 2.31.0 and the answer key** (T024 to T033, T143): `data/synthetic/**`. 146 new items `PACK-DQ-0001` to `PACK-DQ-0146` come last; they are named in `tests/support/f031-pack-items.ts`. This step changes **no earlier row**: it only adds `PACK-DQ-*` rows (`data/synthetic/data-quality-layout.ts` writes no column on an earlier row). Tests: `tests/integration/data-quality-pack.test.ts` (six FR-025 tests red, see "FR-025 counts"), `data-quality-answer-key.test.ts`, `data-quality-earlier-keys.test.ts`.
3. **The data quality doors** (T034 to T072, T139): `services/bff/src/data-quality/*`, `services/bff/src/api/data-quality-*.ts`. Tests: `tests/system/data-quality-*.test.ts`, `tests/security/data-quality-*.test.ts`. `listDataQualityItems` takes F-015's role lens (T139, `tests/system/data-quality-lens.test.ts`).
4. **The screens** (T063 to T072): `apps/web/src/features/data-quality`, `features/digest`, `shared/data-quality`. Tests: `tests/e2e/data-quality-page.spec.ts`, `digest-page.spec.ts`, `digest-choice-card.spec.ts`.
5. **The digest** (T073 to T085): `services/bff/src/digest/*`, `api/digest-doors.ts`, `confirmedOn` on every confirm path. Tests: `tests/system/digest-*.test.ts`.
6. **Speed of the lead's summary** (T115): `services/bff/src/data-quality/stale-readings.ts`, `register/register-facts.ts` (`contactOf` `datesOnly`), `register/stakeholder-cards.ts` (`rollUpsOf` `unitsInOneRead`), `access/access-reads.ts` (`artefactsReadAgainAsTheUser`). Test: `tests/system/data-quality-budgets.test.ts` (cold `view=all`).
7. **Other features' files changed** (a person re-approves them with the code gate): see "Other features' files and tests changed".

**For the shared-code owner (ruling 1 of pr-feedback-5).** One earlier-feature test assertion changed: `tests/integration/record-model-behaviour.test.ts` T-DM-08 (F-005/F-006 record model). It said a steward is held on an organisation and a person only, and refused one on an issue. The owner approved CR-F031-02 option 1 (parts A to C, task T009) at convergence on 16 Dec 2026, which puts `steward` on issue and position, so the test now says an issue created with a steward is accepted and reads back its steward. A comment names CR-F031-02. Every other assertion is unchanged, including the refusal of `owningTeam` from the hub. The steward column keeps its general-personal data class (CF-09 stays green).

## Round after pr-feedback-5 (2026-12-18)

**Ruling 1 (T-DM-08): done.** As above. `tests/integration/record-model-behaviour.test.ts`: 14 of 14 pass.

**Ruling 2 (earlier features' keys): not met; Reviewer note, owner decision needed.** I changed no earlier key and no earlier test expectation, and added no earlier-row change. The rows stay visible to earlier lists, and the reason is the design, not placement: every export list, attention list and role filter that these files check lists *every* external person of the user's scopes that is open and general, and F-031's own people (needed for the FR-025 counts: 12 with no steward, 9 overdue, 3 Moved, 3 Left, the stale and digest cases) are exactly that. No value the plan leaves free (dates, ids, owners, links within the plan's scopes) makes an open, general, Network person invisible to a user who sees the Network scope, so placement cannot hide them. The only ways out are: (a) F-031's people become internal, archived, or in a scope no seeded user holds, which breaks FR-025; (b) the earlier tests set F-031's rows aside by the named list, which is a change to those tests' reading of live replies and which the reply counts (`rowCount`, `leftOutRowCount`, the `rows=` log text) cannot follow, because the server counts them; (c) the owner accepts the moves (OI-F031-PACK-01). **Observed**, each file run on this branch: `export-lists` (2 of 8 red), `export-log-alert` (3 of 5 red), `export-refresh` (1 of 9 red), `relationship-needs-attention` (1 of 3 red: 29 rows for 26 in the key), `role-lens-answer-key` (1 red: 25 for 23), `role-lens-earlier-filters` (1 of 2 red), `activity-pack` (1 red) and `relationship-pack` (1 red) on `register-answer-key`, `relationship-priority` (1 red, `fr_020`), `framework-pack-items` (1 red, `fr_041`, a 5 s timeout while the pack builds; it passes with a longer timeout, **Inferred** from the earlier round). The other earlier files of pr-feedback-4 pass (`local-pack`, `accountability-pack`, `admin-migration`, `commitment-pack`, `document-pack`, `record-validation-reference`, `relationship-attention-count`, the `activity-*`, `register-*`, `relationship-*` system files, `assistant-six-week-answer`, `canonical-model`, `capture-pack`, `design-screen-list`, `messaging-seed`, `register-pack-items`, `data-quality-earlier-keys`). "Red on the base too" was not run: a base worktree needs an approval this job does not have.
- **The export-lists "15 against 11" is not a column count.** It is `leftOutRowCount`, the rows the exporter may not see (`export-lists.test.ts` line 48 reads `about.leftOutRowCount`; `leftOutColumns` equals the key, so F-031 added no column to any export). F-031's external people that the exporter may not open (sensitive by the plan's general-or-sensitive alternation, and one restricted for the digest case) join the rows left out: 11 became 15 (**Inferred** from the difference; not counted row by row). The visible new people raise the exported row count in the same way (23 expected, 48 in `export-refresh`; 500 expected, 525 in `export-log-alert`). The key (`migration-answer-key.json`) is unchanged.
- `register-answer-key` was regenerated from the final seed (it is on the regenerated list in `data-quality-earlier-keys.test.ts`), so it differs from the base in entry 129's list; `activity-pack` and `relationship-pack` require it unchanged. Both cannot hold while F-031's people are visible. Entries 6 and 7 differ for another reason, features merged after those tests' base commit (**Inferred**).

**Ruling 3 (FR-025 counts): left red as ruled; the six tests are unchanged.** `tests/integration/data-quality-pack.test.ts`, waiting for the owner (OI-F031-PACK-01, asked 18 Dec). Spec number against built number, **Observed** from the generated seed and key:

| FR-025 count (test) | Spec | Built | Why |
|---|---|---|---|
| Records with no steward (`fr_025 12 records have no steward`, `a_13`) | 12 (8 Network, 4 Retail-facing) | 243 | F-031's own 12 are right; 231 earlier open records carry no steward and may not be given one |
| Other stewarded records have an eligible steward | 292 of 307 stewarded | 61 | same 231 |
| Records with a steward who is not eligible | 3 | 3 | met |
| Review dates: overdue people and organisations | 9 | 9 | met |
| Review dates: overdue positions | 5 (4 and 1 by steward) | 5 | met |
| Review dates: due on T / within 7 days | 1 / 2 or more | 1 / 3 | met |
| Every person, organisation and position carries a date | 0 without a date | 50 of 172 without | earlier records carry no date |
| Unverified people and organisations | 14 | 3 | only the earlier three; a new unverified row would move the earlier pinned volume (V-UNVERIFIED-AT-T = 3) |
| Without a current primary owner | 6 | 142 | earlier records without an owner may not be given one |
| Moved and Left external people | 3 and 3 | 3 and 3 | met |
| Stale: 60 and 61 day pair, draft only, restricted only | each 1 | 1 | met (earlier people read, one new) |

The answer key (`counts`: noSteward 243, stewardIneligible 3, reviewOverdue 9, positionOverdue 5, dueToday 1, reviewSoon 3, unverified 3, noPrimaryOwner 142, externalMoved 3, externalLeft 3, staleNoContact 74) counts what is built, so its tests pass.

**Ruling 4 (the lead's summary, T115): reduced, not shown under 3000 ms on this machine.** `contactOf` with `datesOnly` no longer reads every interaction of the people first, by person, in batches of 30 over several pages (the 0.4 s read of the profile). It reads the links, then the interactions they name by id, 100 ids a call. That read existed only to spare the per-link reads, which `artefactsReadAgainAsTheUser` already spares, and its interactions still come back as the user (another user's draft is left out by F-006's `draftOwner`, as before). Store calls went from 27 to 24 (budget 40). No budget raised, no reply shape changed. **Observed**, one cold `view=all` call as the lead on this machine: 3.29 s before, 3.10 s and 3.07 s after the change (budget 3000 ms), so the budget test `nfr_002 … under 3000 ms` is still red here by about 70 ms; the earlier round measured 4.1 to 4.5 s on this machine, so it is noisy (it is loaded by other runs). The rest of the time is the mock store's work on the four stewarded table reads (about 0.9 s) and the access-log write of each read. An attempt to ask for the four tables in parallel gave no gain (the mock is one process) and was removed. **T115 stays open**, for the tech lead to confirm on a quiet machine: the coordinator's machine measured 2.5 s cold before this change. Safe-to-keep results after it: `data-quality-stale` 12 of 12, `data-quality-measures` pass, `data-quality-read-faults` (the five store faults, never a partial list) pass, `data-quality-lens` and `data-quality-reviews-due` pass. `tests/e2e/data-quality-page.spec.ts` run alone: 9 passed.

**Ruling 5 (checks).** Observed, files run together in one `vitest` call (each file has its own worker): `record-store-f031-filter-and-request-id` (CF-09), `activity-ring-fence`, `interaction-filter-leaks`, `outlook-mock-security`, `record-model-behaviour`, `data-quality-lens`, `data-quality-reviews-due`, `data-quality-stale-hidden-contact`: 8 files, 61 of 61 passed. The earlier-feature list above was run in two calls (the six files of ruling 2, then the other 28 files together) and its results are stated per file above. Not run one file at a time (each file was run in a worker of its own, but in one command). The whole `npm test` was not run, as ruled.
Playwright, `--config tests/e2e/playwright.config.ts`: `data-quality-page` 9 passed. The other F-031 browser specs and the WVR-E2E-01 smoke set were not re-run this round: no screen, route or shell file changed (**Inferred** from the diff; the last full run is in "Checks" below). `npx vitest run --changed` was not run. Build, lint and type check passed (**Observed**: `npm run build`, `npm run lint` with token-use 0 findings, `npm run type-check`). Security scan, residency and graph-scopes: the commands in `AGENTS.md` are still `<cmd>`; **not run** this round (`tests/security/foundation-scan.test.ts` passed in an earlier round).

**Ruling 6 (clean-up).** Stale text removed from this file. Nothing in the diff holds a credential-like value (the test values are short fakes). **A person must run `git restore test-results` and delete the two untracked folders `.f031-tmp/` and `scratch-f031/`** (if it exists): the Playwright run deleted seven tracked files in `test-results/`, and `git restore`, `git checkout` and `rm` need an approval this job does not have. Do not commit run output.

## FR-025 and the earlier features: what is carried

- OI-F031-PACK-01 (owner): the six FR-025 count tests above, and the earlier-feature files that now see F-031's people (ruling 2 above). Interim: earlier rows and earlier keys unchanged by this feature, as ruled.
- OI-F031-DEC01 (owner): notices not built, DEC-F031-01 option A.
- For the person at G5: the T139 lens reading (F-015 FR-004): `listDataQualityItems` keeps the issues and positions that hold the role on a link and leaves people and organisations unfiltered; I found no text that says it outright (**ASSUMPTION**). Fail-first is not shown for T007, T008, T043 to T047, T061 and T139 (the code was built before its test file; see "Order of work").
- For the security reviewer at merge: the CR-F031-03 diff (the data steward may approve a verified record for recertify; `confirmStakeholderDoor` and `registerActionsOf` ask `facts.verified === false`).
- `RS-39` is on the T-MCK-03 list in `tests/unit/records-mock-rules.test.ts`; F-022 uses RS-38 to RS-44 (not yet on this base), so the merge step may renumber it.
- `tests/e2e/shell-frame.spec.ts` "opening an allowed item's address" expects `/interactions` to be a placeholder but an earlier feature built it; F-031 does not touch it (**Inferred** from the diff).

## Earlier-test edits (the named list and F-031's own facts only)

`tests/support/f031-pack-items.ts` (`isF031Item`, `withoutF031`, 146 ids, compared with the pack in `data-quality-pack.test.ts`), used by `role-lens-pack`, `framework-pack-items`, `register-pack-items`, `assistant-six-week-answer`, `accountability-pack`, `f015-role-lens-rows.ts` and `f034-admin-rows.ts`; `data-quality-earlier-keys` expects 0 changed earlier rows. Count edits that name F-031: `canonical-model` (40 tables, F-031's digest choice table), `record-validation-reference` (sets aside `dataQuality.completeness.*`), `admin-migration` (sets aside `notification.digest.defaultChannel`), `f009-pack` (17 change records: CHG-SIM-015 to -017), the pack-version literal in `capture-pack` and `activity-pack`. The `messaging-seed` fixture `seeds-before.json` was re-recorded (4 fingerprints); re-record it if the pack changes. This round: `record-model-behaviour` T-DM-08 (ruling 1).

## Other features' files and tests changed (re-approval list for the code gate)

- Contracts and schemas: F-005 record store contract 1.7.0 and `records-seed.schema.json` (CR-F031-02), F-006 `access-answer-key.schema.json` (qualifier `recertify`, CR-F031-03), F-009's three `packVersion` pins and change-record counts, F-034 `admin-bff.openapi.yaml` and `setting-definition.schema.json` (`SettingLimits.allowed`, CR-F031-07).
- Code: `services/bff/src/access/access-reads.ts` (new `artefactsReadAgainAsTheUser` option), `register/register-facts.ts` (`contactOf` `datesOnly`), `register/stakeholder-cards.ts` (`rollUpsOf` `unitsInOneRead`, exported), `packages/access-model` (`recertify`), `mocks/record-store` (`RS-39`, role-rights copy), `scripts/list-routes.ts`. Defaults are unchanged, so every other caller reads as before.
- Tests: T140 list: `tests/system/door-inventory.test.ts`, `activity-no-digest.test.ts`, `role-lens-coverage.test.ts` and `tests/unit/shell/navigation-catalogue.test.ts` (each takes in the nine doors, the digest page and the menu entries); `tests/e2e/global-setup.ts` (syncs people for named data-quality specs; kept beside the base's activity-spec sync).

## Per-task commits to make at close-out (one task each; leave `test-results/` and `.f031-tmp/` out)

`T139 [FR-025]` (lens doors, OpenAPI file, `tests/system/data-quality-lens.test.ts`, `role-lens-coverage.test.ts`), `T143 [FR-027]` (`data/synthetic/**`, pack guards under `tests/`, `scripts/list-routes.ts`, `relationship-items.ts`), `T115 [NFR-002]` (`stale-readings.ts`, `register-facts.ts`, `stakeholder-cards.ts`, `access-reads.ts`, `tests/system/data-quality-budgets.test.ts`), and this round's feedback commit (ruling 1 test change, `register-facts.ts` read order, these notes).

## Checks

Observed this round: `npm run build`, `npm run lint`, `npm run type-check` passed; the 61 tests above passed; `data-quality-page` 9 passed; the earlier-feature files are as listed above. Observed in the previous round, not repeated: `data-quality-display` 4, `data-quality-accessibility` 11, `digest-choice-card` 5, `digest-page` 7 passed; the smoke set 54 passed, 2 skipped, 1 failed (`shell-frame`, above); `data-quality-screenshots` needs `DATA_QUALITY_SHOTS=1` and is run at the gate (`test:e2e:shots-data-quality`). `python3 governance/scripts/check_residency.py` and `check_graph_scopes.py` passed in an earlier round (F-031 adds no region, scope, credential or outside call); not re-run. gitleaks: not run (needs approval).

Re-confirmed in the final session of this round (Observed): `npm run lint` and `npm run type-check` passed; `record-model-behaviour` and `data-quality-stale` 2 files, 26 of 26 passed. This session's `git restore test-results` and `rm -rf .f031-tmp` were refused, so both are still for a person to do. Plan documents (`plan.md`, `threat-model.md`, the three contract files) and `tasks.md` still show STALE at G3 and G4 in `check_gate.py`; they were changed in earlier rounds, so a person re-approves them at the code gate.

## Plan documents updated (a person re-approves at the code gate)

- `specs/031-data-quality-stewardship-and/contracts/digest-notice-job.md` (T005)
- `specs/031-data-quality-stewardship-and/contracts/internal-person-status.md` (T005)
- `specs/031-data-quality-stewardship-and/connector-impact.md` (T005)
- `specs/031-data-quality-stewardship-and/plan.md` (T005; also the addendum and ADR-F031-07 written at the tasks gate, T004)
- `specs/031-data-quality-stewardship-and/contracts/data-quality-bff.openapi.yaml` (T021: six `x-` extension keys for the role lens coverage check; no path, parameter, schema or response changed)
- `specs/031-data-quality-stewardship-and/test-strategy.md` (T006)
- `specs/031-data-quality-stewardship-and/threat-model.md` (T006)
- `specs/031-data-quality-stewardship-and/architecture/ADR-F031-07-no-notice-inputs-in-this-build.md` (written at the tasks gate; status Proposed, owner architect)

## Decisions taken by default and assumptions

- ASSUMPTION: F-013's `PageSize` default is the list page size setting (F-013 FR-009), not a schema value, so T001 checks the maximum (100) and the description.
- ASSUMPTION (T026): `sys-008.json`, `sys-009.json` and `sys-001-changes.json` are worked out from the records seed and change when the step adds interactions and change records; the earlier-keys test lists them as regenerated and pins every other seed file byte for byte.
- ASSUMPTION (T029): the stale cases reuse the existing 60 and 61 day people and the restricted-only contact, found by rule; the layout stops if the pack does not hold exactly one of each.
- ASSUMPTION (T037, A-13): the key's lead pages list 18 records, not 15: the 15 planted ones and three earlier issues that need both scopes, which no seeded data steward can open. The test checks the 15 and that the door equals the key's 18. If the leads' list must show 15, the rule is the owner's to change.
- ASSUMPTION (T035): only two seeded users hold the recertify grant, one for each scope, so a change of steward is shown on records whose steward is ineligible.
- ASSUMPTION (T040): a record the user may not open is 404, not 403 (FS-ACC-04); an internal person is 403 `directory_owned`; an archived record is 403 with its fixed sentence.
- ASSUMPTION (T042 and T061): the review state needs only the stored date; an unreadable period gives a create with no date and a recertify that is 503 `unavailable`; "support is told once" is once per key per request.
- Reviewer note (T070, BRU-03): the answer key's leaver parts include a position whose stored status is "draft" (every planned position's is), so none is dropped; a draft in BRU-03's sense is a private interaction or version, not a stewarded record.
- Reviewer note (T068): Change owner is a link to the record page, where F-014's owners section changes owners. Confirm opens F-014's own confirm dialog.
- Reviewer note (T108): `DATA_QUALITY_SURFACES` holds four rows as the task says (the plan's ring-fencing note lists five plus the notice); the probe only reads, so six read doors are registered. The security lead confirms at G5.

## Not built by decision DEC-F031-01 option A

Left unticked and out of the 80 percent count: T088 and T089 (notice inputs and their forwarder); T092 to T102 (the weekly notice job, its tests, registration); T132 and T133 (notice-inputs route and its contract); T086. FR-016, FR-020, FR-022, SC-008, SC-009 and the notice part of NFR-001 are **not met: not built by owner decision DEC-F031-01 option A (16 Dec 2026); open item OI-F031-DEC01**. FR-009's mover rule, Story 3 scenario 8 and SC-005 are partial and carried; FR-004 position create is partial, carried to F-022. `spec.md` is not edited.

Carried to other features: FR-017 commitments in the digest (F-021), FR-005 position review date at create and FR-015 position screens (F-022), NFR-DAT-09 other parts (F-016, F-021, F-022, F-023, F-024, F-034), sending notices and the 5-minute delivery (F-032), FS-PRI-05 (F-025 may reuse the stale rule), FS-R2-14 duplicate merge (Release 2). Hand-offs when DEC-F031-01 is decided: F-032 reads the outbox only through `NoticeRequestOutbox` and re-decides recipients at delivery; F-012 and F-011 hold the durable idempotency and copies stores. T119 infrastructure code: not applicable (zero new cloud resource, `cost-model.md`). T121: the 95th percentile of page loads is the end-to-end pass under WVR-PERF-01 (expiry F-036 G4 or 31 Mar 2027); nothing here is claimed as passed. T122 is written to `sandbox-handoff.md`.

Items for people, not marked satisfied: OI-F031-03 and OI-F031-04 (compliance owner), OI-F031-08 (security lead: `graph-permission-register.yaml`), DEC-F031-01, task count (133), OI-F031-09 (what clears Moved), spec OI-05, OI-06, OI-10 and the baseline change note for FS-DQ-01 (product owner).

## Threat-model controls (T117, T128)

| Control | Test | Status |
|---|---|---|
| T-01 counts and measures only over rows the viewer may open | TS-04, TS-14, TS-18: `tests/system/data-quality-reviews-due`, `-measures`, `-no-steward`; `tests/security/data-quality-page-roles` | met |
| T-02 stale flag per viewer | TS-16: `tests/security/data-quality-stale-hidden-contact`, `tests/system/data-quality-stale` | met |
| T-03 hub administrator gets nothing | TS-03: `tests/security/data-quality-page-roles` | met |
| T-04, T-05 steward check one body; role rights | TS-07, TS-10, TS-38: `tests/security/data-quality-assign-steward`, `data-quality-recertify`, `tests/unit/data-quality-no-role-names` | met |
| T-06, T-20 archived, internal person; directory_owned | TS-10, TS-13 | met |
| T-07, T-09 race; kept reply after the access decision | TS-11: `data-quality-recertify-race`, `data-quality-assign-steward` | met |
| T-08 log before reply, fail closed | TS-06, TS-09, TS-25; `tests/unit/data-quality-logging` | met |
| T-10, T-11 digest built as the user; history never read | TS-23, TS-24, TS-25 | met |
| T-12 digest choice owner only | TS-33 | met |
| T-13, T-14, T-17, T-18 notice content, recipients, job faults, profile mapping | TS-27, TS-30, TS-31, TS-32 | BLOCKED by DEC-F031-01 option A (no job); owner: product owner |
| T-15, T-16 no-user identity and spoofing | TS-41 | not applicable in this build; owner: security lead if option B is chosen |
| T-19 directory-sync identity beyond personStatus | TS-13 | met for the status write; RS-18 in the real store is a sandbox check (OI-F014-04) |
| T-21 words not colour | TS-42: `data-quality-display.spec.ts`, `data-quality-accessibility.spec.ts` | met |
| T-22 real data in the pack | TS-40 | met |
| T-23 caps and cost amplification | TS-43: `data-quality-door-limits`, `data-quality-budgets` | met for caps and store calls; the cold `view=all` 3000 ms check is open (T115, above) |

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| specs/031-data-quality-stewardship-and/review/pr-feedback-5.md | pr feedback 5 | not computed |
| prompts/apply-feedback.md, prompts/author-self-check.md | repository root | not computed |

## Verification failure round (fix-failures, one attempt)

No code change. Observed on re-running the failed files alone (this session):
- `tests/integration/record-model-behaviour.test.ts`: passes (T-DM-08 as changed under CR-F031-02).
- `tests/integration/data-quality-pack.test.ts`: the six FR-025 count tests stay red. Pr feedback 5 ruling 3 holds them for the owner (OI-F031-PACK-01); the built numbers differ because F-031 may not change an earlier row.
- `tests/integration/relationship-pack.test.ts` and `activity-pack.test.ts` "earlier answer keys unchanged": red because earlier register lists now see the PACK-DQ organisations (5004 to 5030). Moving them needs a layout decision on where the rows sit (pr feedback 5 ruling 2), not a quick fix here.
- `tests/unit/framework-pack-items.test.ts` fr_041: times out at 5000 ms while it builds the whole local pack, alone as well as in the full run; the assertion itself is not reached. No timeout was raised.
- Other red lines in the full-run log (mock-start, token, budget, syn_* tests) are 5 s timeouts in a run under load; not re-run, per WVR-E2E-01.

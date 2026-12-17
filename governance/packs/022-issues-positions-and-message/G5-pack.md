# G5 pack — F-022 issues, positions and message library — prepared by agent for human review

**Needs input.** Most tasks are built and ticked, but six tasks are **not** (T003, T045, T055, T066, T068, T085), the full `npm test` is **not green**, and no
browser or started-system test could run (seed GEN-034 has no review record, which a person writes). Nothing is committed or pushed; the whole change is in the working tree.

Before you decide, in this order:

1. **Write the GEN-034 review record** (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-034.yaml`). Until then no started-system, browser, probe or
   screenshot test can run, so the e2e, a11y, speed and picture suites and T066, T068 and T085 stay open.
2. **Decide the three G02 conflicts** (section 4) between the answer key and the access rules. T055, and T045 with it, wait on them.
3. **Decide the store-request budgets** (section 4, item 4): six doors are over their proposed budget. No budget was raised and no test weakened.
4. **Decide `approver_not_eligible`'s words** (reading level 8.7; the UI contract fixes them) and the plan's "issues still work outside simulated mode" (every door answers 503 there).
5. Commit the working tree, then approve or reject G5. G3 and G4 will read STALE for the plan documents the tasks told me to update and for the ticks in `tasks.md` (section 5).

## 1. What you are approving

Paths are under `specs/022-issues-positions-and-message/` unless they start with another folder. SHA-256, first 12 characters.

| File | SHA-256 (first 12) |
|---|---|
| `spec.md` (not changed) | `a09a91dedfbf` |
| `plan.md` (not changed) | `e1e60fa00fa7` |
| `tasks.md` (ticks only) | `7ea0b254473d` |
| `implementation-notes.md` | `47279705a3a1` |
| `sandbox-handoff.md` | `d617739ae274` |
| `docs/runbook-f022.md` | `7ff837b0f21e` |
| `docs/release-notes/F-022.md` | `112cef3f5b23` |

The code is in the working tree: the doors under `services/bff/src/api/issue-*.ts` and `position-*.ts`, `services/bff/src/issues|positions|links/`, the screens under
`apps/web/src/features/issues/` and `message-library/`, the access model, connector and mock changes, pack 2.31.0, SCK-08 and the assistant configuration 1.1.0.
`implementation-notes.md` has the "How to read this change" section.

## 2. Checks (this session)

| Check | Result | Evidence |
|---|---|---|
| build (`npm run build`) | ✔ passed | **Observed**: "foundation: all placeholders build-accepted" |
| type check | ✔ passed | **Observed** |
| lint | ✔ passed | **Observed**: token-use 0 findings |
| `npm run validate`, `npm run reconcile` | ✔ passed | **Observed** |
| test (`vitest run`, e2e excluded) | ✘ **369 failed of 16,588** (12,631 passed, 3,497 skipped) in 535 failing files | **Observed**; section 3 |
| F-022 suites that can run in process | ✔ pass, except the red-by-design tests of section 3 | **Observed** |
| offline (`tests/system/f022-offline.test.ts`) | ✔ 5 passed | **Observed** (network blocked, no tenant) |
| residency, graph scopes | ✔ both passed | **Observed** (T070); no region, service or scope added |
| scan | gitleaks **not run** (not allowed here); Spectral **not run** (not installed) | CI / a person |
| `npm run probe`, `npm run start:local`, e2e (a11y, keyboard, speed, screenshots, approval, review) | **not run** | GEN-034 |
| sandbox checks | **not run** | a person; `sandbox-handoff.md` |

Mode: simulated. Mock results are early warning, never proof.

## 3. What is red, and why

| Group | Count | Cause | Who |
|---|---|---|---|
| Suites that start the whole system (`startSystem`) | the large majority of 535 files | "The seed GEN-034 has no review record yet" appears 734 times in the run. **Inferred**: these failed before F-022 too; I did not run a base checkout to prove it. | a person writes the record |
| G02 conflicts, in `f022-decisions` (2) and `f022-blocked-and-discard` (1) | 3 | answer key vs access rules (section 4) | product owner |
| `f022-store-budgets` | 6 doors over | section 4, item 4 | tech lead |
| `f022-started-system` | file fails in `beforeAll` | GEN-034 | a person |
| Earlier suites that fail under load or for reasons older than F-022 (`design-banned-patterns` and the two `*-no-literals` style tests in F-025's and F-035's css, `record-store-f014-faults` timeout, `records-answer-key` 5 s timeout, worker exits) | few | **Observed** in isolation: the css tests and the F-014 fault test still fail; the timeouts pass with a longer limit | earlier features' owners |

Fixed this session because F-022 changed them (**Observed** passing after): `seed-routing` (SYS-009 question set 79 → 87), `access-plants` and `records-mock-access-decision`
(position and version rows follow the audience rule, left out by table as F-015 did for its drafts), the `messaging-seed` fixture's sys-009 fingerprint (re-recorded,
the same precedent as earlier features; only sys-009 differed).

Fixed in the later round (2026-12-16, **Observed** passing after): `tests/contract/design-system-contracts.test.ts` expected the F-014 register contract at 1.3.0; F-022 T032 moved it to 1.4.0, so the expected version is now 1.4.0 with a comment.
`record-store-f021` "slow gives timeout" failed in a parallel run and passed on its own re-run (load).

**New red, not fixed (needs a change request): `tests/contract/local-pack.test.ts` "passes contracts/local-pack.schema.json".** Three pack items (`$.items[3956]`, `[3963]`, `[3978]`) have a `kind` the schema does not allow. **Inferred** from `data/synthetic/message-library-items.ts:28`: they are the `issue-interaction` rows F-022 adds. The fix is to add `issue-interaction` to the `kind` enum of `specs/048-local-data-pack-at/contracts/local-pack.schema.json`, an additive change to another feature's contract. The guardrails say not to edit other features' `specs/`, and no F-022 task or change request names that file, so I did not. Owner: tech lead, by a G3 change request.

## 4. Open decisions and findings

1. **ML-202, submit by a non-owner author**: the key says 409, the rights say 403.
2. **ML-203, blind discard by the owner**: the key says 409 `version_open`, the contract says 403.
3. **ML-202, an author discards their own Draft**: the key says 200, the store rule `mayUpdatePosition` says 403.
4. **Budgets** (`nfr-verification-plan.md`, a proposal): `listIssues` with a role filter 19 (9), `prefillIssueFromInteraction` 7 (5), `getIssue` 13 (9), `searchPositions` 6 (4),
   `createPosition` 12 (4), `createIssue` 12 (6). The write doors answer with the page read back, which the table does not count. Raise the budget, or change what a write door
   returns (a public API change, needing a G3 change request).
5. **Outside simulated mode every door answers 503** (no access services are built), stricter than the plan.
6. **`approver_not_eligible`** scores grade 8.7 against the limit of 8; its words are fixed by `contracts/issues-positions-ui.md`.
7. **Access log fixes** (T060): a Draft's content change names the version; a new version is a `create` naming the version; a 409 given before any write is a `refused` entry.
   The refusal decision used for those entries is the general one (`action_not_allowed`); no `RefusalReason` was added.
8. **RS-20 to RS-26 numbering** clashes with an earlier use; held by the coordinator's ruling. **T003** held. The GEN-034 review record is not written by me (ruling).
9. A sweep of mine asked `listIssues` with `status=all`, which is invalid (400); fixed in the sweep and the probe door, and the sweep still passes.

10. **Pr feedback 7 (18 Dec 2026), owner rulings applied** (tests and the plan table; no access code changed): DEC-F022-15 (`record-cursor` fr_009 now picks its 404 ids by scope),
    DEC-F022-16 (`tests/integration/f009-roles.test.ts` ROLE-02, **an F-009 test, for the shared-code owner**: only the named approver approves), DEC-F022-BUDGETS-2 (six budgets raised).
    **Observed**: `record-cursor` 5/5, `f009-roles` 3/3; with the 14 files of the last round, 254 of 255 passed.
11. **Open item OI-F022-CURSOR**: the offset cursor shifts when records are added; a keyset cursor is considered in a later feature.
12. **Ruled (pr feedback 8, 18 Dec 2026): DEC-F022-BUDGETS-3.** `discardOpenDraftUnseen` is raised from 4 to 11, the count measured in `tests/system/f022-store-budgets.test.ts`, in that test and in `nfr-verification-plan.md`. It is the new ceiling; any later rise fails. No other budget changed. No other door is over its budget in that test (**Observed**: it passes).
13. **Notes from pass 7 review.** `tests/system/record-cursor.test.ts` fr_009 is a parity check with the answer key (its 404 ids come from the key's `userSeesRecord` with the kept scope), not an independent proof of scope; ruled by DEC-F022-15. `splice(10)` there is a request-limit workaround and is commented. In `tests/integration/f009-roles.test.ts` the first and last `approve(..., user)` assertions refuse for lacking the role; only the `someoneElse` assertion exercises the named-approver rule, and a comment now says so.
14. **Known failures, not F-022's** (coordinator, cloud gate suite F-022-20261217T132514-25c4, **Observed** by the coordinator): 61 files failed, gitleaks 0. `access-plants-and-special-users`, `register-owners` and `interaction-form-recovery` pass on the laptop; `relationship-access-log` and `trust-facts` pass alone on this branch (19 of 19) and on the base. These are load. Every other failure is a known base or load failure. Pictures check: admin screenshot `register-filter-retired-role` failed once and passes alone on the base and on this branch (flake); captures CAP-02 and CAP-12 fail on the base too.
15. **Open item OI-F022-CURSOR** (owner): the offset cursor shifts the page boundary when records are added (F-022's ML-105, -106 and -110 sort into page 1); a keyset cursor is considered in a later feature.

**Round 8 tests (Observed, run alone, not the whole `npm test`):** `f022-store-budgets`, `record-cursor` and `f009-roles`: 3 files passed, 20 of 20 tests. `test-results/` is not committed. Build, lint, type check and scan were not re-run this round (the change is a budget number, a comment and docs): **not run**.

## 5. Stale approvals to expect, and files for re-approval

G3 and G4 will read STALE because `tasks.md` has ticks and these plan documents were updated by tasks: `docs/architecture/architecture.md` section 31, `ADR-F022-01` to `-06` status lines,
`contracts/` (F-003 `mock-seed.schema.json`, F-019 `assistant-seed.schema.json` and `assistant-answer-key.schema.json`, F-043 `scenario.schema.json`, F-014 `register-bff.openapi.yaml`).
New files for a person to install: `pipeline/proposed/f022-checks.yml`, `f022-handoff.md`. A person also decides whether to keep `vitest.f022-offline.config.ts`.
`test-results/interaction-store-calls.json` is modified by test runs and is **not** to be committed (ruling).

## 6. Self-check (implement list)

- Output size: the pack suites (`f022-pack-*`) compare the produced counts with the plan's, and the case tests count their cases and fail on 0. **Observed** passing in this run's isolated F-022 runs; I did not recount by hand.
- Behaviour followed to the response: the door tests assert replies and log entries, not function names.
- Each test failed first: recorded per task in `implementation-notes.md`; **not** Observed for the browser suites, which have never run.
- `tasks.md` changed by ticks only: **Observed** (diff).
- Checks: build, lint and type check pass; the test run is not green (section 3), so this is **partial**.

## 7. Pictures for the owner (pr feedback 9)

**Ready for review.** The T085 pictures table is ready for the owner to look at. `npm run test:e2e:shots-issues` now makes F-022's pictures: 408 tests passed and 399 pictures were written to `specs/022-issues-positions-and-message/evidence/screenshots/` (Observed in this job).

Known picture-check failures that are not F-022's (each fails on the base too, Observed by the coordinator):
- capture CAP-02 and CAP-12
- families: "light at 1440: loading, empty, no match and error"
- relationships: "priority map, heat map: loaded, opened, table twin (light)"

The admin and migration picture failures were flakes (pass alone on the base and the branch).

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/022-issues-positions-and-message/spec.md` | as in the working tree | `a09a91dedfbf` |
| `specs/022-issues-positions-and-message/plan.md` | as in the working tree | `e1e60fa00fa7` |
| `specs/022-issues-positions-and-message/tasks.md` | as in the working tree | `7ea0b254473d` |

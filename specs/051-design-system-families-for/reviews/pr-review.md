# Independent review: pr gate

Blocking findings: 0

Pass: 4. Verdict: **Ready for human decision.** The data records are in, both full suites have run on pack 2.11.0, and no app code changed this round.

**Gate state first.**
- G4 is **STALE** for `tasks.md`: the T040 note now matches FR-061. Re-approve it at this gate.
- G2 and G3 pass. The baseline check passes. No plan document is stale.

Reviewed: `sdd/F-051` at `8ab2949`, plus the uncommitted `G5-pack.md`, `implementation-notes.md` and `test-results/contrast-report.json`. The base `chore/sdd-factory-setup` is now two commits ahead (`c7d0dcc`, `386e6ff`). They change only decisions and prompts. I judged the test evidence against the new rules in them (WVR-E2E-01, DEC-TEST-LOAD-01).

## Earlier findings

| Pass 3 | State | What I saw |
|---|---|---|
| Blocking. Not tested at pack 2.11.0 | Fixed | GEN-017 and GEN-009-R7 are on the branch, and their hashes match `generation-log.json`. The pack reports browser suite 1,144 passed, 299 skipped, 0 failed, and `npm test --maxWorkers=3` 818 of 818 files. I did not re-run either full suite. |
| Pack and notes not committed | **Not fixed** | See below. |
| Chip check missed the widest rows | Fixed | New test at `design-polish.spec.ts:118` measures the long pair and the three-mark row at 1280 and 1440 px, and checks that no column is hidden. |
| `tasks.md` T040 contradicted FR-061 | Fixed | Reworded. |
| Squash on merge | Noted | Pack section 1. Do it at merge. |
| Secret scan | **Not fixed** | See below. |
| `npm run probe` incomplete | Disclosed | The pack names the 10 tests that cover the two doors. |
| Waiver records | **Not fixed** | See below. |

## Blocking

None.

## Worth fixing

- `G5-pack.md`, `implementation-notes.md`, `test-results/contrast-report.json`: changed but not committed. Fix: commit them before approving, so the approval names files on the branch. Leave `test-results/themed-performance.json` out.
- `G5-pack.md` opening, sections 4 and 5: the pack was written before DEC-TEST-LOAD-01 and WVR-E2E-01 reached it. It names neither, although the waiver says every gate pack must. It also still asks you to decide about the three-worker run. Fix: name both. The question needs no new decision, because a full run passed and the default-worker failures it lists are all time-outs.
- Secret scan: **not run**, and `gitleaks` is not installed on this computer. WVR-E2E-01 says the security scan is not waived. A search of the branch diff for a few secret words (client secret, private key, account key, password and the like) found nothing, but that is not a scan. Fix: before merging, confirm that the Gitleaks step in `.github/workflows/harness-quality.yml` passes on the pull request, or have a person run it.
- WVR-F051-01 and WVR-PERF-01: neither has a record file, here or on the base. WVR-PERF-01 is only mentioned inside other records. T033 stays deferred on the strength of them. Fix: the product owner places both.
- `tests/infra/compile-template.ts:55`: this is an F-003 file and no F-051 task covers it. The change is small, sound and disclosed (templates compile as the suite loads; no limit or assertion changed). Fix: a code owner accepts it with this approval.

## Assumed defaults and decisions for the approver

All but the last row were accepted in pr feedback 4.

| Item | Where |
|---|---|
| Three marks on one row wrap below 1440 px (now measured) | notes; `design-polish.spec.ts` |
| Search box words end in "…" beside a long page name | notes |
| Traceability at `--stage implement` fails for 7 ids the spec puts out of scope | pack section 3 |
| 45 tasks, over the cap of 40 | pack section 3 |
| Greeting hours and first name (Q6); hero button only with its tile (Q7) | spec Clarifications |
| Dark and contrast pictures use Teams token values | `side-by-side.md` |
| Count line "More than 25"; no column sorting; no period control; bar rows | notes |
| Second-brand check skips the style-guide preview | notes |
| D14, REG-004 and glossary items stay open (OI-F051-04, -05, -07) | open items |

## Checked and found sound

- **I ran:** lint (token-use 0 findings), type check, and `npm test` on `tests/infra`, `tests/unit/shell` and `apps/web/src/features` (55 files, 459 tests passed). I did not run the build, the full suites, the browser tests or traceability.
- **Round 4 changes:** the generation log, the T040 wording, one new browser test, the template test helper and its test, and review notes. No app code, style sheet or test configuration differs from pass 3, so the planted faults and the trial worker cap are gone.
- **New tests:** the chip test would fail if the pair wrapped or a column were pushed out of view. The template test would fail without the compile at load.
- **Hashes:** every hash in pack section 1 and "Sources used" matches the files.
- **Data counted:** 14 directory change records, as GEN-009-R7 says. The log gives 271 records for GEN-017, unchanged since GEN-013. The review record says 274; I infer that it also counts planted test records. Both seed hashes match their approval records and the log.
- **Contrast report:** 420 pairs pass, none fail.
- **Pictures looked at:** stakeholder list and Home (light). No screen changed this round.
- **Approvals:** the two data records and the G2 and G4 re-approvals came in the product owner's commits (`a3be3a2`, `404044b`).
- **"How to read this change":** present in the pack and notes, and it matches the diff.

Needs input

```
STATUS: partial
STAGE: pr (apply feedback 8)  FEATURE: 031-data-quality-stewardship-and
CHANGED: see section 2 (tests, one config value, web first-load split, one fixture); this pack
TRACE: NFR-PERF (F-010 first-load budget), FR-025, FR-026, FR-027, SYN-KEY-06, NFR-004, TS-46
CHECKS: build ✔ test partial (section 3) lint ✔ typecheck ✔ scan not run residency ✔ graph-scopes ✔
MODE: simulated
DELEGATIONS: none
ASSUMPTIONS: none new (the base comparison in section 1 is Inferred where marked)
OPEN QUESTIONS: section 5
INJECTION-SUSPECT: none
NEXT HUMAN ACTION: (1) commit the working-tree changes (the agent's git commit was refused this round), (2) `git checkout -- test-results/.last-run.json specs/031-data-quality-stewardship-and/evidence/screens` (the agent is refused; the Playwright runs rewrote them), (3) confirm `nfr_002` on a quiet machine, (4) review
```

# G5 pack — F-031 Data quality, stewardship and weekly digest (apply feedback 8)

Evidence is **Observed** (run in this session) unless marked **Inferred** or **not run**.

## 1. The 31 new failures: one row each

"Alone on the branch" is the first run of the file on sdd/F-031 at the start of this round (files were run in groups of 3 to 12, not the whole suite). "Alone on the base" is **not run** for every row: creating a worktree at 7ceccb8984 needs approval the agent does not have in this session. Where I say a file is a base failure it is **Inferred** from the cause shown; a person should confirm those rows on the base.

Commits: **none made.** The agent's `git commit` was refused, so the "fix commit" column reads "uncommitted"; the coordinator or a person commits, one cause per commit as listed in section 2.

| # | File | Alone on the branch (before) | Alone on the base | Cause | Fix |
|---|---|---|---|---|---|
| 1 | contract/record-store-f014-faults | failed (4) | not run | The seed holds more than 100 people (F-031 adds some); the whereIn tests sent every seeded id and the connector refuses over 100 (`bad_data`) | test asks for the first 100 ids; passes |
| 2 | contract/record-store-f014-request-id | failed (1) | not run | same | same; passes |
| 3 | contract/record-store-where-in | failed (1) | not run | same: the expected list held all people, the call only 100 | expected list limited to the ids asked; passes |
| 4 | integration/assistant-outside-send | passed | not run | Load only: the file passes alone | none |
| 5 | performance/bundle-size | failed: 180,998 over the 180,000 budget | not run | F-031's code in the first load by 998 bytes | see section 2, cause B; **budget not raised**; passes |
| 6 | security/admin-door-outcomes | passed | not run | Load only | none |
| 7 | security/migration-match-secrecy | failed (3): 429 throttled | not run | One batch per hidden person from one test address; F-031 adds hidden people, so the per-address limit is reached | the file starts its system with the raised-limit test profile (`sweepProfilePath`, as the register sweeps do); no product rule changed; passes |
| 8 | security/reports-live-recheck | passed | not run | Load only | none |
| 9 | system/data-quality-budgets | **failed alone: 4,137 ms against 3,000 ms (26 of 40 store calls)** | not run (F-031's own file) | The known T115 `nfr_002` timing; slow on this machine (earlier rounds: 4.4 to 11 s here, 2.2 s on the coordinator's quiet laptop) | **Not fixed. Budget not raised.** Open for a quiet-machine run (section 5) |
| 10 | system/data-quality-no-steward | failed (1): the paging test passes 5 s | not run | The test reads every page one by one (1 to 7 s per call here) | 60 s limit on that test; check unchanged; passes |
| 11 | system/f022-offline | failed (4 unexpected) | not run | It starts three nested runs of all system, unit and security suites; its "unexpected" list is the failures of the other rows | **not run** (it is a full-suite run, ruling 5); expected to clear with rows 1 to 31 |
| 12 | system/register-create-owner | passed | not run | Load only | none |
| 13 | system/register-own-rights | passed | not run | Load only | none |
| 14 | system/register-rename | failed (1): 5,008 ms | not run | `allCards` pages the whole register; the seed grew | 60 s limit; check unchanged; passes |
| 15 | system/reports-drill | failed (1): timeout | not run | Each call reads the whole seed | 60 s limit; check unchanged; passes |
| 16 | system/reports-escalated | failed (1): timeout | not run | same | same; passes |
| 17 | system/reports-export | passed | not run | Load only | none |
| 18 | system/reports-figures | passed | not run | Load only | none |
| 19 | system/reports-request-id | passed | not run | Load only | none |
| 20 | unit/ai-capture-logging | **failed alone** (t_log_08) | not run | A word of the proposal, "2026-12-18", is also in the access-log row's `createdon` (`2026-12-18T15:18…`): today's wall-clock date. Nothing in F-031 touches capture proposals or logging (`confirm-capture.ts` has one unrelated argument change) | **Not fixed.** **Inferred** base failure, by date (it could not have failed on 17 Dec). Left alone |
| 21 | unit/f009-pack | failed (2) | not run | `data/synthetic/config/directory-changes.json` still named review id `GEN-009-R24`; the committed seed, scenario and log are `GEN-009-R25` | config id set to `GEN-009-R25`; passes |
| 22 | unit/f022-pack-cases | failed (1) | not run | F-031's rows are numbered on after F-022's, inside F-022's range 60001 to 69999, so `f022Rows` returned them | `f022Rows` leaves out ids `PACK-DQ-…`; passes |
| 23 | unit/f022-pack-determinism | failed (1): 137 against 79 | not run | same | same; passes |
| 24 | unit/f022-pack-safety | failed (1): PACK-DQ-0007 not in F-022's review | not run | same | same; passes |
| 25 | unit/f022-pack-seed | failed (1): 2.32.0 against 2.31.0 | not run | F-022's test pins its own pack version | expects 2.32.0 (ruling 1; F-022 holds 2.31.0); passes |
| 26 | unit/generator-access-cases | failed (1) | not run | The scripted large read is 109 records, not 107: F-031 adds two retail-facing issues that reader may open (answer key `data/synthetic/answer-key/access-answer-key.json` holds 109) | expects 109; passes |
| 27 | unit/interaction-form | failed in a 12-file group, **passed alone** (twice) | not run | Load (a different test failed each time); F-031 touches no interaction screen | none |
| 28 | unit/interaction-pack-items | failed (2) | not run | F-031's data quality meetings are linked to external people only (no internal person), so the FR-021 loop flagged 21 | the loop leaves out F-031 meetings by item id, as F-035's canary was left out; the other failure was a 5 s timeout and did not recur; passes |
| 29 | unit/messaging-seed | failed (1) | not run | The fingerprint fixture was recorded before 5ad8456a and the GEN-035 and GEN-009-R25 seeds | re-recorded: sys-001, sys-001-changes, sys-006, sys-008 only (4 lines); volumes unchanged; passes |
| 30 | unit/records-answer-key | failed in a group (5 s), passed alone | not run | One loop over every record of the seed (F-031 added 256) | 60 s limit; check unchanged; passes |
| 31 | unit/register/count-by-organisation-type | failed (3) in the first group, **passed alone and in the last group** | not run | **Cause not isolated.** The first group ran before `npm run generate`, which changed no file; no code of F-031 is on this path | none; a person should watch it in the gate suite |

## 2. What changed, by cause

- **A. Seed grew past 100 people** (rows 1 to 3): `tests/contract/record-store-where-in.test.ts`, `…f014-faults.test.ts`, `…f014-request-id.test.ts`.
- **B. First load over budget** (row 5): the shell is part of the first load. F-031's pieces now load apart: `apps/web/src/features/data-quality/RecordDataQualityLazy.tsx` (new; the record pages load the section's loader, client and words when shown), `data-quality-client-hooks.tsx` (new; the two client hooks moved out of `data-quality-session.tsx`), `digest/digest-title.ts` (new; the page title, so `digest-registrations.tsx` no longer pulls all the words). `PersonRecordPage.tsx` and `OrganisationRecordPage.tsx` use the lazy wrapper. Budget unchanged at 180,000 bytes gzip; `bundle-size.test.ts` 4 of 4 pass.
- **C. Rate limit in one test file** (row 7): `tests/security/migration-match-secrecy.test.ts` only. No rule, threshold or filter changed (ruling 2).
- **D. Pack bookkeeping** (rows 21 to 26, 28, 29): `data/synthetic/config/directory-changes.json` (one id), `tests/support/f022-pack.ts`, `tests/unit/f022-pack-seed.test.ts`, `tests/unit/generator-access-cases.test.ts`, `tests/unit/interaction-pack-items.test.ts`, `tests/fixtures/messaging-seed/seeds-before.json`, `tests/unit/messaging-seed.test.ts` (comment). Only F-031's ids and the counts that follow (DEC-F031-PACK-01).
- **E. Time limits, check unchanged** (rows 10, 14 to 16, 30): `data-quality-no-steward`, `register-rename`, `reports-drill`, `reports-escalated`, `records-answer-key`; and one wait in `tests/e2e/data-quality-page.spec.ts` (us4_s6, 20 s for the first cold list). **This raises limits in earlier features' files; it is the choice a reviewer should judge** (the alternative is to speed the reads up).
- **F. Ruling 4**: `tests/integration/data-quality-offline.test.ts` now names `data-quality-lens` in the third system group; "every F-031 suite is in one of the runs" passes. The group itself was not run (section 3).
- Suggested commits: A, B, C, D, E, F separately.
- Not committed and to be restored by a person: `test-results/.last-run.json` and 14 picture files under `specs/031-…/evidence/screens/` (rewritten by the Playwright runs; `git checkout` is refused to the agent).

## 3. Checks (Observed this session)

- `npm run build` ✔. `npm run lint` ✔ (token-use 0 findings). `npm run type-check` ✔ (no output after the first fix of two `TS6142` errors that I introduced and removed).
- `check_residency.py` ✔ (0 region problems, 12 unrecorded locations, as before). `check_graph_scopes.py` ✔. Security scan: **not run**.
- Tests: the 31 files were run in groups; at the end, all pass except rows 9, 20 and 11 (not run), and row 27 and 31 passed alone. After the last edits I re-ran: bundle-size 4 of 4, data-quality-reading-level, data-quality-no-ai, f009-pack, generator-access-cases, interaction-pack-items, f022-pack-seed, records-answer-key, interaction-form (alone), no-steward and register-rename, reports-drill and reports-escalated (all pass), and the group of 12 unit files (all pass but row 20).
- `data-quality-offline.test.ts`: only "every F-031 suite is in one of the runs" ran (passes); the nested group runs were **not run**.
- Browser (WVR-E2E-01): F-031 specs, register-list-and-pages, shell-frame and sign-in: 64 tests, 61 passed, 3 failed; shell-navigation, route-guard, framework-form and style-guide-access: 36 passed, 2 skipped. The 3 failures re-run alone: `data-quality-page` us4_s6 passes after row-E change (33.5 s); `shell-frame.spec.ts:46` ("/interactions shows the not-ready text") and `register-list-and-pages.spec.ts:85` ("Clear filters" matches two buttons) still fail — **Inferred base failures**: F-031 touches neither the interactions page nor the register list; **not run on the base**. `test:e2e:shots-data-quality`: 31 of 31 pass.
- Full `npm test`: **not run** (ruling 5).

## 4. Files for re-approval

- Plan documents: none changed. Human-owned files: none changed.

## 5. Open items

- Row 9 (`nfr_002`, T115): quiet-machine run needed; if it still exceeds 3,000 ms, a design question for the budget owner.
- Rows 20, 31 and the two browser failures: confirm on the base.
- Row 11: confirm in the coordinator's gate suite.
- Carried unchanged: OI-F031-DEC01 (the 16 tasks stay open), T136 and T139 with their owners, the security-review items for the security lead. T142 and T143 are done by the merge (997bad6247, 2dd5605db4, 538d783b94).

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| specs/031-data-quality-stewardship-and/review/pr-feedback-8.md | pr feedback 8 | not computed |
| prompts/apply-feedback.md, prompts/author-self-check.md | repository root | not computed |

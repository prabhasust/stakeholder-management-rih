# Independent review: pr gate

Pass: 1

Blocking findings: 4

## Gate state (first item)
- `check_gate.py --feature 045 --gate G4`: G3 STALE for `plan.md` only. T112 told the implementer to update it, so this is expected. A person re-approves it at this gate. (Observed.) The pack lists other plan documents (the F-006 contract `policy-work` area enum, F-010 navigation rows); the person re-approves those too.
- Scope note: the diff against `chore/sdd-factory-setup` shows many deleted data-quality, digest and sdd-cloud files. That is the base branch moving on, not a change by this run. I did not raise it.

## Blocking
- `tests/integration/policy-watch/store-budgets.test.ts` (T058, T060 unticked), `services/bff/src/policy-watch/list-watch-items.ts`, `get-watch-item.ts`, `decide-suggestion.ts`, `link-watch-item.ts`: NFR-PERF-10 and FR-006 store-request budgets are broken, and **all 5 budget tests fail** (Observed, this session). Measured against budget: list 14 vs 10; accept 32 vs 13; link 23 vs 6; list of 50 rows 21 vs 11 for one row; item page with 50 people and 50 issues 18 vs 9. The 50-row and 50-suggestion cases show the cost **grows with the data**, which is threat D3 (denial of service) — the exact thing the budget exists to stop. The G5 pack's OI-F045-BUDGETS table shows only 3 cases, with a list of 11, and leaves out accept and link, so it understates the gap; the G6 pack has the current numbers. Fix: product owner chooses (a) raise the budgets, or (b) cut calls (batch the accept/link reads, cache the settings read, avoid the per-value 30-limit split). Until then the requirement is not met. Do not approve by raising budgets without that owner's DEC.
- `specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml`: `tests/contract/record-door-conventions.test.ts` sc_010 fails with 14 findings (Observed): RDC-12 (200 responses and `allOf[0]` without `additionalProperties: false`, on all 7 doors) and RDC-06 (`sort` parameter not pointing at the table's field list on `listWatchItems`). A previously passing convention test is now red because of this feature, and FR-016 asks for the conventions. Fix: T115/T113 under CR-F045-13 — add `additionalProperties: false` and fix `sort`; keep the 7 operation ids (T-CTR-01 passes now).
- `tests/contract/admin-live-replies.test.ts` fr_009: "the settings list and every setting in it fit their schemas" fails (Observed). F-045 adds settings (`settings.test.ts`, `setting-rules.ts`) and the F-034 settings contract no longer matches (G6 pack: 45 differences). This feature broke another feature's passing contract test. Fix: T116 — make the new settings fit the F-034 schema, or raise a change request to that contract with its owner.
- Tests/scans not completed (`tasks.md` T035, T113, T117, T118): `npx vitest run --changed` has never completed cleanly (nine failures from the last 233-file run were never named), Spectral and the secret scan are `not run`, and no security scan command ran. Three failing contract/budget tests above were already known and are only a part of it. Under WVR-E2E-01 the approver cannot know the change is safe without a clean changed-set run. Fix: a person runs `--changed` on an idle machine, Spectral and the secret scan, and records results. (A person's step per coordinator ruling 4, but approval before it leaves the gate undecided.)

## Worth fixing
- `type-check`: my first run printed `apps/web/src/__probe/type-error.tsx(1,14): error TS2322` (a probe file, absent afterwards, probably written by a test running at the same time); later runs printed no error but I did not capture a clean exit code. Mark it `not run` rather than ✔ until a person sees exit 0. Same flaky pattern as the lint stop in the coordinator's G10 decision.
- `governance/packs/F-045/G5-pack.md` is out of step with `G6-pack.md` (budget numbers, number of failing cases). Refresh before approval so one set of numbers stands.
- T058's budget comment says budgets are upper bounds "fewer when a part is not built yet"; with T060 open, the receipts and read-health parts may make the numbers higher still when finished. Re-measure after T060.
- Evidence is simulated only (mocks). Access rules, ring-fencing and receipt reads count only from sandbox (NFR-INT-11); `sandbox-handoff.md` and `uat.md` cover this. Not a defect, but the approver should know no real-service evidence exists.

## Checked and found sound
- 17 of 18 policy-watch test files pass (Observed): 241 of 246 tests, covering suggestion rule, messages, settings, receipts, routes, pack seeds and safety, answer key, simulated-only store, contract files (7 operation ids, undeclared property refused).
- Pack determinism and version bump (`pack-safety.test.ts`) pass: two generations give identical hashes; the Local pack still reconciles within 5 %.
- Source layout is small: no BFF file above 192 lines, one job per file, glossary names; no secrets, no region outside Australia seen in the feature files I opened.
- Security tests for the feature exist (ring fence, no lodging, outbound fields, answer-key isolation, probe); I did not re-run them this pass.
- The coordinator's G10 rulings (no budget raised, no assertion weakened, T060 and T113 left unticked) were followed: the failures are reported honestly rather than hidden.

## Assumed defaults for the approver
None found in this pass.

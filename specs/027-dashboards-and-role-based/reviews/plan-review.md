# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed against `E02`, `E03`, `prompts/author-self-check.md` (Plan and checklist) and `review/plan-feedback-1.md`. I relied on the G2 record and did not run the G3 check. I re-hashed `spec.md`, `plan.md`, `data-model.md`, `threat-model.md`, `test-strategy.md` and `cost-model.md`. All six match G3 pack §1 (first 12 characters: `ca88d6843ace`, `34ab8283e1e3`, `6aacb165227a`, `a0856ab33048`, `44e2416270eb`, `04aa8fbabcf5`). Pass 1 listed one blocking finding and eight worth-fixing items. This pass checks each, then checks what the fixes changed.

## Spec changed since G2 approval
`spec.md` still differs from the G2-approved text by SCH-01 to SCH-05, and now by SCH-06 as well. SCH-06 changes OI-01's "By" column from "Before G3 (record); approval before sandbox use" to "Before the first sandbox run (record and approve)". The plan feedback accepts SCH-01 to SCH-05. SCH-06 narrows the wording and adds no scope. It matches DEC-F027-07, which now has the same gate. SCH-05's status line now reads "SCH-01 to SCH-06" and agrees with the pack.

## Earlier findings
| # | Pass 1 finding | Status |
|---|---|---|
| Blocking | The second check used row values as of the last refresh, which contradicts FR-010 | **Fixed.** `data-model.md` §4.3 now re-reads each row's record as the viewer at the moment of the request. It uses F-006 `listRecords` with `whereIn` 100, drops any row the store does not return, and replaces the row's scope, sensitivity and state with the store's values. A failed read gives `unavailable` (fail closed). Titles in drill-through, export and pack survive only if their record survived step 1. `threat-model.md` no longer lists the lag as a residual risk for access (line 81). `plan.md` P7, "Access design" (line 390), DEC-F027-08 and FR-010 row (282) agree. `research.md` R-05 agrees. `ring-fencing-residency.md` S1 and S2 agree. |
| Failing-first test | Requested in the feedback | **Fixed.** T-RF-03 (`tests/security/reports-live-recheck.test.ts`) is "written first; fails before the code". It raises one record's level and moves another to a scope the viewer lacks after the refresh, with no reseed. For V1 and V4 it checks the figures, every drill page, both exports and the board pack, and a control record. It also covers the `access.mismatch` log and a failed store read giving 503. |
| Store-call budget | Requested in the feedback | **Fixed.** The NFR-PERF-04 row (`plan.md` line 460) states at most `ceil(ids / 100)` store calls per record kind, five kinds, in parallel. T-PERF-01 counts calls against the §4.3 formula as a quick check only (WVR-PERF-01). |
| WF1 | Baseline departure not stated plainly | **Fixed.** G3 pack lines 110-111 name it a baseline departure and cite S14 line 634 and line 111. |
| WF2 | E09 and E12 not run | **Not fixed, and not blocking.** The pack (line 83) says the coordinator runs them before approval (OI-F027-05, "Before G3 approval"). This stays a hand-off to the approver. |
| WF3 | DEC-F027-07 gate inconsistent | **Fixed.** SCH-06 plus DEC-F027-07 and OI-01 now say "before the first sandbox run". The only remaining "Before G3" is OI-F027-05, which is correct. |
| WF4 | Rollback wording contradicted itself | **Fixed.** `plan.md` lines 488-495 say to revert, then restore CR-F027-03's additive keys in a follow-up commit. |
| WF5 | `deletePersonalView` lacked `400` | **Fixed.** `reports-bff.openapi.yaml` line 341 declares `400`, then 401, 403 and 404. |
| WF6 | DEC-F027-21 wording | **Fixed.** It now reads "counts only: access is decided live and never lags". |
| WF7 | Uncommitted working tree | **Not fixed.** `git status` still shows nine modified files, including this round's fixes and the deleted `scratch-f027-edit.py`, that are not in a commit. The pack hashes match the working tree, so the evidence is consistent. See Worth fixing 1. |
| WF8 | Spectral not run | **Unchanged.** Accepted under DEC-F027-11. A person runs it by G5. |

## Blocking
None.

## Worth fixing
1. **Commit before approval.** Commit the working-tree plan, pack and spec edits and the removal of `scratch-f027-edit.py`, so the approver signs the committed hashes. The deleted file is a stray scratch script, and its removal is correct.
2. **Run E09 and E12 first (OI-F027-05).** The pack lists them as not run, and the register says "before G3 approval".
3. **Name the cost of the live re-read in the approver's text.** The re-read adds store calls to every view, drill page, export and board pack. The pack and plan state the formula, but the pack's summary of changes could say so. This is a documentation point only and changes nothing built.

## Assumed defaults for the approver (all proposed; approving G3 confirms them)
| Decision | What is assumed | Concern? |
|---|---|---|
| DEC-F027-01, -02, -14 | Pack 2.16.0, ten fixed viewers, port 3449 | No |
| DEC-F027-03 | `ACCESS-018` re-mapped, new `FILTER-014` | E09 first (Worth fixing 2) |
| DEC-F027-04, -05 | No embedded report; `general` columns only, names from hub reads | Baseline departure, now stated in the pack |
| DEC-F027-06 | Time limits, retry, breaker, size caps | No |
| DEC-F027-08, -09 | Live re-read as the viewer; `leftOut` in the log only | No; this is option 1, consistent with FR-010 |
| DEC-F027-12, -13, -15 to -18, -20, -22, -23 | Own Office writer, chart cap 1,000, owner-only views for six roles, and so on | No; each is the most restrictive or the smallest option |
| DEC-F027-19 | Ring-fenced General or Sensitive rows carried as `general` | Open for the compliance owner (OI-F027-03); interim as the spec |
| CR-F027-01 to -08 | Additive changes to merged features | No |

## Checked and found sound
- **Coverage:** every FR, NFR and SC maps to a component and a test id. This was not changed by the fixes, and the FR-010 row now cites the live re-read.
- **Constitution Check:** all 21 principles map to gate controls. P7 now describes the live re-read, and its condition (simulated early warning only, D14 open) is stated and not marked passed.
- **System view and sequences:** `docs/architecture/architecture.md` §19 is unchanged by the fixes. The extra store read is covered by the failure path (503, fail closed). I did not re-verify the sequence diagram text for the added re-read step. This is low risk, because the plan, data model and threat model all state the same step.
- **Plan, data model and contracts agree** on the second check, the `access.mismatch` diagnostic and the `unavailable` outcome.
- **Threat model (E03):** the I-01 row cites the current-value check. The residual-risk list no longer carries an access lag. The viewer's own token is used on every reporting call, the browser holds no secret, authorisation is server-side with 401, 403 and 429 declared, and mock tokens work only on the mock.
- **Integration, technology, residency and cost:** unchanged and sound. There is no direct call and no new package. CON-10 refuses sandbox and live until the region and permission are recorded. Run cost is stated as zero with the reason.
- **Human-owned files:** none were changed by the run. The permission and licence registers and the catalogue wording are left to their owners.

# E04 NFR review: F-022 plan gate
Blocking findings: 1

Reviewer: independent E04 (`governance/prompts/reviews/E04-nfr-review.prompt.md` 2.7.0), run read-only by a reviewer agent the coordinator arranged (plan feedback 1 asked for E04 at the next review pass). Branch `sdd/F-022` at `1a1b9a5`. **Observed** means read in this checkout; **Inferred** means reasoned. Hashes were not recomputed; `nfr-spec.md` `aa7beebf95af` matches `BASELINE-MANIFEST.md:10` (Observed).

## Blocking
| ID | Severity | Location | Finding | Suggested fix | Requirement ID |
|---|---|---|---|---|---|
| E04-B1 | High | `test-strategy.md:73`; `plan.md:405-407`; `nfr-verification-plan.md:5`; `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md:14-19` | The plan uses WVR-PERF-01 to defer the load runs (NFR-PERF-01, -02, -03, -09), but leaves out 3 of the 4 controls the waiver keeps inside every feature (Observed). **(a) Store-call budgets per door:** there are only two, the position page (≤ 5) and filter paging (≤ 4 store pages). There are none for the issue list, issue page, library list, the two searches or the decision doors. The plan does not say whether CR-F022-05 keeps F-014's person and organisation budgets (≤ 8, ≤ 16). T-SPEED-01 neither fails on a count nor names one. The count of 5 leaves out the access-log write on a read (`data-model.md:150`; Inferred). **(b) No planted-delay test** shows that T-SPEED-01 fails when a reply is slow. **(c) No font-request check** on the four new screens. | Add a D05 budget row and a system test using the store-call counter (as F-014 TS-39 and F-050 TS-06 do), with a number for each read door and each decision door. Count the access-log write, and say whether F-014's budgets still hold. Add a planted-delay case to T-SPEED-01: a records mock slower than 3 s on one page, and the check fails. Assert 0 font requests on the new pages, or register them in `tests/e2e/design-screens.ts`. Precedent: `specs/051-…/tasks.md:258`. | Constitution Part C.5; P12; WVR-PERF-01:14-19; QP-12, QP-13 |

## Worth fixing
| ID | Severity | Location | Finding | Suggested fix | Requirement ID |
|---|---|---|---|---|---|
| E04-W1 | High | `nfr-verification-plan.md:9-11` | Access-rule results have no real-service step. NFR-RF-01 defers only to F-036 release. NFR-SEC-A03 is "simulated" with nothing deferred, although `own_draft` rests on an RS-22 store action that is not proven here (`test-strategy.md:94`). NFR-DAT-01 does not cover audit of the two new tables or of refused direct writes. | Add "sandbox, by a person, after DEC-F022-05" to these rows, and label the simulated results early warning | NFR-INT-11; spec NFR-004 |
| E04-W2 | Medium | `nfr-verification-plan.md:3`; `plan.md:450` | D05 lacks the template's "When (task / gate)" and "Owner" columns, so deferred items have no owner or date. | Add both columns. The performance pass is due at F-036 G4 or 31 Mar 2027 | D05 template |
| E04-W3 | Medium | `plan.md:407` | IA-11 is cited, but there is no total of store requests at peak against the platform limit with 50% headroom, and NFR-PERF-10 is missing from D05. | Show the total at 200 users as **[Confirm]**, and add a D05 row carried to sandbox or F-036 | IA-11; NFR-PERF-10 |
| E04-W4 | Medium | `nfr-verification-plan.md:6`; `test-strategy.md:72` | Reading level, colour-not-only and error messages are review checks under NFR-002, but D05 lists only tests. NFR-UX-10 is missing. | Add a named content and design review (role and gate), and add NFR-UX-10 | NFR-UX-04, -09, -10 |
| E04-W5 | Medium | `test-strategy.md:70-71`; `contracts/issues-positions-ui.md:40` | axe covers "the four screens" only. It leaves out IssueForm, LinkDialog, VersionEditor, DecisionDialog, the blocked message with its discard offer, and the changed person and organisation section. | Add these to T-A11Y-01 and T-KBD-01, or register them in `tests/e2e/design-screens.ts` | NFR-002; QP-06 |
| E04-W6 | Medium | `test-strategy.md:73` | T-SPEED-01 names no user, records or worst cases. | Name `userWithMostRecords`, the position with most versions, the large-meeting issue and a multi-page filter. Any load over budget fails | NFR-001; SC-010 |
| E04-W7 | Low | `plan.md:413-414` | There is no fault test for "access log down → `log_unavailable`", and `outcome_unknown` after an approval is not asserted. | Add a log-down case and an approval-timeout case | QP-23; P11 |
| E04-W8 | Low | `test-strategy.md:36` | T-APR-05 checks only the 3-month default. | Add a case with `review.months.position` set to another value | NFR-DAT-08 |
| E04-W9 | Low | `plan.md:109,154,463`; `G3-pack.md:76` | These say the waiver record is pending, but `governance/decisions/WVR-PERF-01-…md` is now present. | Cite the file | Constitution Part C.5 |

## Checked and found sound
- NFR-001 targets match NFR-PERF-02 and -03. Deferring NFR-PERF-01 and -09 follows spec A-06 and WVR-PERF-01 (Observed).
- Filter paging is bounded at year-3 volumes, at most 4 store pages (Inferred from SIM 6.4).
- There is a degradation table with a user message for each failure (QP-21). An approval is all or nothing (ADR-F022-04; T-APR-09). Each new CON-08 operation has the five fault tests (Observed).
- NFR-UX-04: every status has an icon and a word, and the approved mark is separate from the sensitivity badge. Test widths 1280, 1024 and 375 px fall in the FS 9.7 bands (Observed).
- NFR-003: the tamper test covers 9 roles and direct connector calls, and is carried to sandbox. NFR-004: simulated only, and refused with no store call outside simulated mode (T-CON-04) (Observed).
- No new package or service. WVR-E2E-01: the per-round set fits, and `packages/access-model/` changes start the full access-test rule (Observed).

Verdict: not ready, 1 blocking. Fix E04-B1, then ready for human decision.

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/022-issues-positions-and-message/spec.md` | G2 | `a09a91dedfbf` (G3 pack) |
| `…/plan.md`; `…/nfr-verification-plan.md`; `…/test-strategy.md`; `…/data-model.md` | G3 draft | `634b28a053f3`; `d61244dfd1b4`; `05fc01104198`; `6a2330b95fee` (G3 pack) |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` (manifest) |
| `governance/decisions/WVR-PERF-01-…md`, `WVR-E2E-01-…md` | 7 and 8 Dec 2026 | not computed |
| `governance/standards/quality-performance-observability-standard.md`; `integration-architecture-standard.md` | 2.7.0 | not computed; `7b5197993ef7` (plan) |

INJECTION-SUSPECT: none.

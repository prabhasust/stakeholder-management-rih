# Independent review: pr gate

Pass: 4

Blocking findings: 4

First item (expected, not a finding): G3 is STALE for plan documents the approved tasks told the implementer to update (`plan.md`, `threat-model.md`, the `contracts/` files), and G4 is STALE for `tasks.md` (tick-only rule). A person re-approves them at this gate, with the other features' files changed under the approved CRs (F-005, F-006, F-034 contracts and schemas; F-009's directory config; `access-reads.ts`, `register-facts.ts`, `stakeholder-cards.ts`).

I relied on the earlier gates' records. Evidence is **Observed** (I ran it this session) unless marked **Inferred**. I ran five test files with `--testTimeout=60000` (data-quality-pack, record-model-behaviour, export-lists, role-lens-answer-key, relationship-needs-attention): 11 failed, 34 passed. I did not run build, lint, type check or the browser specs; I rely on the notes for those (**Inferred**).

## Earlier findings (pass 3)
| Pass 3 finding | State |
|---|---|
| 1. Earlier features' guards red | **Partly fixed.** Earlier rows are now untouched (notes: sys-006 earlier rows byte-identical). The five files named in pass 3 are not in my red set. But the fix moved the failure into F-031's own FR-025 tests and into other features' counts (blocking 1, 2). |
| 2. Lead's summary over budget (T115) | **Not fixed.** Notes: 27 store calls (met), 4.1 to 4.5 s cold against 3000 ms. The budget test for `view=all` was added. See blocking 3. |
| 3. Tree not committed, checks not run | **Not fixed.** See blocking 4. |

## Blocking
- `tests/integration/data-quality-pack.test.ts` (TS-39, 6 tests red, **Observed**): FR-025 is not met by the pack as built. 243 records have no steward (spec: 12); only 76 of 307 other records have an eligible steward; 50 review dates are before T (spec: 9 people and organisations, 5 positions); 3 unverified (spec: 14); 142 lack a primary owner (spec: 6). This is the "output is the size the specification says" check: FR-025's counts are a requirement, and the pack is far from them. The notes (OI-F031-PACK-01) say these cannot be met without changing earlier rows. Fix: the owner decides OI-F031-PACK-01 before approval, either granting DEC-F031-PACK-01 (with a change request per affected earlier guard) or relaxing FR-025's counts through a CR. As it stands, approving would ship a requirement whose acceptance test is red.
- F-031's new rows break earlier features' keys, **Observed**: `tests/system/export-lists.test.ts` (2 tests: stakeholders list reply differs; 15 columns against 11), `relationship-needs-attention.test.ts` (ASM-VOLUME list has 32 rows, key has 26), `role-lens-answer-key.test.ts` (`RL-ROLES-ON-TYPES` 25 rows, key 23). The notes also list `export-log-alert`, `export-refresh`, `role-lens-earlier-filters`, and the F-009 and F-015 counts. A key may not change and "red on the base too" was never shown; the coordinator says these pass on the base. Fix: the same owner decision as above (OI-F031-PACK-01), or give F-031's new people and organisations a scope or marker the earlier lists and keys do not read, so earlier answers stay as they were. A decision must be recorded before G5; leaving them red is not a decision.
- `tests/integration/record-model-behaviour.test.ts` T-DM-08 is red (**Observed**, "holds a steward on an organisation and a person only"), and the notes (OI-F031-S3) leave it so. `spec.md` FR-001 and Story scenario 7 say an issue and a position carry a steward, and the test comes from an earlier feature that says otherwise: two approved sources conflict. Per A4 rule 4 this is a G02 conflict for a person, and it is also a security-adjacent test that the coordinator said must not be relaxed. Fix: the owner rules on OI-F031-S3 (confirm CR-F031-02 and a CR for the earlier test, or reverse CR-F031-02), recorded before approval.
- T115 (NFR-002 / NFR-PERF-02) is not met for the S&E lead's `getDataQualitySummary?view=all`: 4.1 to 4.5 s cold against 3000 ms (notes; the test was added and fails on this machine), and the browser spec saw lists still "Loading" at 5 s. WVR-PERF-01 waives load runs, not one slow call. Fix: cut the stale-readings links and interactions reads for the lead's view (the notes' profile puts 1.4 s there), or the owner accepts a budget change through a CR. Also not met: the tree is uncommitted (60 changed files, `scratch-f031/` still present, 9 `test-results/` paths still modified or deleted, `services/bff/src/data-quality/leaver-part.ts` untracked), the security scan, residency and graph-scopes were not run, and `shell-frame.spec.ts` fails in the smoke set. Fix: a person restores `test-results/`, removes `scratch-f031/`, commits by task as the notes list, and runs the scan; show that the `shell-frame` failure is on the base too.

## Worth fixing
- The notice scope is DEC-F031-01 option A (recorded). The G5 pack must carry "not met, OI-F031-DEC01" for FR-016, FR-020, FR-022, SC-008, SC-009.
- The T139 lens keeps people and organisations unfiltered: an assumed reading of F-015 FR-004. The approver confirms.
- CR-F031-03: the data steward may approve a verified record for recertify; `confirmStakeholderDoor` and `registerActionsOf` now ask `facts.verified === false`. A security reviewer reads this diff at merge.
- `RS-39` may be renumbered at merge because F-022 uses RS-38 to RS-44.
- The `messaging-seed` fixture `seeds-before.json` was re-recorded; any later pack change needs a re-record.
- Fail-first was not shown for T007, T008, T043 to T047, T061, T139.
- `implementation-notes.md` has stale text (older rounds say earlier rows change; "Round after pr-feedback-3" item 4 says the speed work is done). The "How to read this change" at the top is current and matches the pack step; keep it matching the final diff (RD-29).
- `tests/unit/framework-pack-items.test.ts` `fr_041` needs a 60 s timeout here; not a finding by itself.

## Checked and found sound
- S1, S2, S4 and S5 of feedback 4 pass (notes; `outlook-mock-security` cycle removed by `leaver-part.ts`). I did not re-run them (**Inferred**).
- The pack now adds 146 `PACK-DQ-0001` to `PACK-DQ-0146` rows and writes no column on an earlier row; `data-quality-earlier-keys` expects 0 changed rows.
- No secret, region change, Graph scope, connector set to live, or edit to `AGENTS.md`, `CLAUDE.md`, `.github/**`, `governance/baseline/**` was found.
- `data-quality-budgets.test.ts` now measures the lead's `view=all` and honestly fails on time; 27 store calls is under 40.
- Notice code is absent, as decided.

## Assumed defaults for the approver
| Item | Default | Note |
|---|---|---|
| Digest "7 days" | 7 Canberra calendar days | T014 |
| Door body limit | 2,000 characters | T021 |
| RS-39 judged on the write | `confirmedOn` only with status confirmed | T007 to T011 |
| Review state from the stored date only | no dependence on `review.months.*` | T061 |
| Lens keeps role-linked issues and positions, leaves people and organisations | F-015 FR-004 reading | T139 |

Verdict: Not ready, 4 blocking. Earlier rows are now untouched, which was right, but F-031's own FR-025 acceptance tests are red, other features' keys are red from F-031's new rows, the issue-steward conflict and the lead's speed budget are unresolved, and the tree is uncommitted. Items 1 to 3 need an owner ruling (OI-F031-PACK-01, OI-F031-S3), not more code.

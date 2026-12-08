# Independent review: pr gate

Blocking findings: 3

Pass: 3. **Blocked.** The closing round did not run: `git merge` was refused (`governance/stops/2026-12-08-F-023-base-merge-needs-approval.md`). All three blocking findings from pass 2 stand. Followed `E06-code-review.prompt.md`. Reviewed commit `a994fab`. All evidence is simulated mode.

**Do this first: the worktree is now mid-merge.** A merge of `chore/sdd-factory-setup` (`b97e7df`) was started by someone else while this review ran. **Observed:** `HEAD` is still `a994fab`, `MERGE_HEAD` is `b97e7df`, and 88 files are in conflict. This review does not cover the merge or any conflict resolution. Keep the workflow's snapshot commits stopped until the merge is resolved, so that none records conflict markers.

## Earlier findings

| Pass 2 finding | State |
|---|---|
| B1: the tree does not start on pack 2.13.0 | **Not fixed** (B1) |
| B2: secret scan stops at `87653c5` | **Not fixed** (B2) |
| B3: screenshots out of date | **Not fixed** (B3) |
| Stale G3 and G4 approvals | Unchanged (expected) |
| G5 and G6 packs and `traceability.md` out of date | **Not fixed** |
| Home card says "Add a filter" with no filter | **Not fixed** |
| `hiddenRecordProblem` repeats the table mapping | **Not fixed**: committed as it was |
| Source files and notes uncommitted | Fixed (`2a91bba`) |

## Blocking
- **B1 (High). `data/synthetic/config/pack.json` (2.13.0 at `a994fab`); `tasks.md` T018, T091:** the committed tree does not start. **Observed** before the merge began, `npm test -- risk`: 24 of 39 files failed and 15 passed; 63 tests failed, 117 passed and 202 were skipped. The failures read include `risk-ring-fence` and `risk-event-not-exposed`, both stopping at "The seed GEN-018 has no review record yet". I did not check the cause of every failure. So the risk access behaviour has no evidence on the delivered pack. The merge in progress also conflicts in access and security code (`packages/access-model/decide-action.ts`, `role-rights.ts`, `mocks/record-store/store.ts`, `mocks/ring-fence-probe/door-registry.ts`, `services/bff/src/server.ts`, `api/register-write-doors.ts`, `tests/security/ring-fencing-surfaces.ts`). Fix: resolve and commit the merge as pr feedback 2 says, finish T018, and run T091 in full. If the GEN-018 or GEN-009-R8 records brought by the merge do not match the regenerated seeds, a person writes new ones. Then review the merge resolution.
- **B2 (Medium). `tasks.md` T089; G5 pack section 5:** no secret scan covers anything after `87653c5`. Pr feedback 2 leaves this to the coordinator at the gate. Fix: scan `87653c5..<final head>`, including the merge commit, with `.gitleaks.toml`, and record the result.
- **B3 (Medium). `G5-pack.md` section 7; `evidence/screens/`; `tasks.md` T098 (FR-030, SC-010):** the pictures predate the screen fixes and the Home "Open risks" card, which has no picture. Fix: after B1, retake every screen as pr feedback 2 lists, compare each with its target, and update section 7. Pr feedback 2 would let the coordinator carry a non-security finding as a follow-up; that is their decision, and the owner judges screens by what is visible.

## Worth fixing
- **Stale approvals (expected; re-approve at this gate).** **Observed** with `check_gate.py --gate G4`:
  - G3 is stale for `plan.md`, `quickstart.md`, `contracts/risk-answer-key.schema.json` and `contracts/risk-screens-ui.md`.
  - G4 is stale for `tasks.md`.
  - This branch also changes two files in F-051's G3 record: `specs/051-design-system-families-for/data-model.md` and `contracts/families-ui.md` (CR-F023-06).
- **Medium. `governance/packs/023-risk-and-escalation-register/G5-pack.md`, `G6-pack.md`:** do not approve from these. Both still report FR-031 as unmet, and `traceability.md` does not list T101. Fix: refresh all three in the closing round.
- **Low. `apps/web/src/features/risks/risk-home-card.ts:12`:** on Home, tell the user to open the risk register, not to add a filter.
- **Low. `services/bff/src/api/risk-link-doors.ts` `hiddenRecordProblem`:** reuse `relatedTableOf` from `risks/risk-page.ts`, or say why not (two copies can drift).

### For the approver to decide
- **CR-F023-06 (status "Proposed" at pass 2).** The 5 × 5 Home grid carries no trust facts, although F-051 FR-041 says a card's trust facts come from the read's reply. Approving confirms that a count grid is outside that rule.
- **Test-first gap (Constitution P10):** T030, T067, T068, T072 and T077. The proof run shows the tests can fail, not that they were written first.
- **"Hub user" names:** the cause is in F-014's start-up sync and is not changed. The pictures will show names that a freshly started local system does not show until the sync runs.
- **Spec wording:** SC-011 says "0 counts" where the card shows no count. FR-030 still says "type strip" (DEC-F023-15).
- **Traceability** gaps: FS-NOT-04, FS-POS-02, FS-R2-02, FS-RPT-01 and FS-SOC-03 (not rerun).

## Checked and found sound
- **Changes since pass 2:** from `846554c` to `a994fab`, only two source files, the implementation notes, the pass 2 review and pr feedback 2 changed. The source change is the one pass 2 had already seen uncommitted.
- **Run in this review on `a994fab`, before the merge began (Observed):** build, lint and type check pass. The risk tests are as in B1.
- **Pass 2's checks** of the Home card, retry, hidden-relation and clearing-note fixes still apply to `a994fab`. They must be checked again after the merge.
- **Not run:** full `npm test`, browser suites, residency, Graph scopes, secret scan.

## Assumed defaults for the approver
| Default (`implementation-notes.md`) | Effect |
|---|---|
| Final pack version is 2.13.0 | The GEN-018 and GEN-009-R8 reviews must match it |
| The 1 to 5 scales have built-in words | Client scale names would be a later change |
| The sensitivity badge shows on Sensitive as well as restricted risks | Matches other record headers |
| "Risk" is added to quick create, and the register has "See escalated risks" | Two extra ways in |
| An escalated risk still offers "Close risk", then says to clear first | The refusal is explained |
| A link made from a risk page has link type `mentioned` | As the pack's risk links |

## Sources used
| Path | Version | Hash (first 12) |
|---|---|---|
| Code under review | commit | `a994fab06e91` |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
| `specs/023-risk-and-escalation-register/review/pr-feedback-2.md` | at `a994fab` | not computed |
| Baseline manifest | not re-verified in this pass | not computed |

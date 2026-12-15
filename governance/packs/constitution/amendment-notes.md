# Constitution Amendment Notes: F-015 Replanning (Role lens)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**).

**Look at this first:** follow-up 1. F-015 is the ninth feature in a row whose seed rows broke
older tests that pin values from the whole pack. It did not type new values into those tests. It
left its own rows out by id (`tests/support/f015-role-lens-rows.ts`), the same workaround F-033
and F-034 used. F-034's replanning set the trigger for a P10 clause as "a ninth feature retypes
pack values after the backlog item is assigned". Neither part is met: F-015 did not retype, and
no owner for the item is recorded (`grep` of `governance/` and `docs/` found none, **Observed**).

## Test applied

`prompts/replan.md` allows an amendment only for one of these:

- (a) a recurring failure the principles did not prevent;
- (b) a decision every later feature must follow;
- (c) a principle that proved wrong or unworkable.

The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- Read in full: `implementation-notes.md` (rounds 3 to 15 and the coordinator notes) and the G5
  approval notes.
- Read in part: `tasks.md` headings, and the headings and verdict lines of `reviews/pr-review.md`.
- Not read: `spec.md`, `plan.md`, `analysis.md` (only `analysis.md` was hashed).
- **Convergence:** `tasks.md` has no Convergence phase. The gaps were closed in PR feedback
  rounds and in the coordinator decisions DEC-F015-COORD-02 to COORD-10.

Checks run in this stage: `check_gate.py --gate G0` passed (**Observed**). No test was run. The
test results below come from the files (**Inferred**).

## Lessons looked at

| Lesson | Where | Why it is not a constitution change |
|---|---|---|
| Older tests that pin whole-pack values broke when F-015 added 98 items and 77 role links. Fixed by leaving F-015 rows out by id (`f015-role-lens-rows.ts`). The new answers are tested separately by `role-lens-earlier-filters` | Round 14, DEC-F015-COORD-07; G5 | P10's answer-key rule (1.6.0) already covers it. The gap is that nobody owns moving older tests onto the key. F-034's trigger for a new clause is not met (see above). See follow-up 1 |
| F-015's own answer key was wrong several times and the hub was right each time: role read from the link name, link scope without the person's scope (RS-03), archived records listed, I-SUG-3 outcome, the F-034 order rule, and a key "world" that left out later features' records | Rounds 5, 6, 15; G5 | P10 worked as written. Tests took their expected results from the key, and comparing the hub with the key found the defects. Each fix was made in the key and recorded as a decision for the reviewer, never by retyping a value into a test. The `worldRows` fix (338df5689) is a key-builder detail and does not need constitution text |
| Test-first was not observed for T014 (two files), T015, T021, T023, T035 (web) and `role-suggestion-log-writer` | Rounds 5, 6, 7, 11 | P10 (1.1.1) asks for such a test to be reported as a gap for the code gate, never as a pass. It was disclosed each time, and G5 decided. The principle worked as written. One feature, with no new kind of failure |
| A user token could not write role suggestions or their outcomes, because F-020's RS-28a forbids it. Changed to the F-020 log-writer service identity (DEC-F015-COORD-02, owner as security lead) | Round 11; G5 | Already P6 (1.2.0): a system-owned record is written by a listed service identity and refused to user tokens. P3 reuse: F-020's writer was extended, and no second writer was built. The decision itself stays in F-020's rule and ADR-F015-05 |
| Mock rule id RS-21 was already used by F-018 and F-023, so F-015's rule became RS-31. The architecture section number, pack version and seed review ids also moved at the base merges | Notes: assumptions, base merges | Side-by-side builds cause this. F-033, F-035 and F-034 found it covered by P3 and WVR-SEED-01. Nothing new here |
| The `x-srih-role-lens` marker is now on every served read door. 13 list doors of other features are listed as pending against SC-005 "100%". F-033's migration contract arrived unmarked and failed the check | Round 6 (T026, T027), round 14; G5 | (b) is met by a test, not by text. `role-lens-coverage` fails on any new unmarked read door and on a pending door that becomes marked. RDC-14 in F-013's door conventions records the rule, and P3 makes later features reuse it. The 13 pending doors are change requests on their owning features |
| Call budgets of earlier features failed as the seed grew: `document-store-calls` 33 against 25, `relationship-budgets` (also fails on the base), F-015 `confirmInteraction` 13 against 10 from F-035 code | Rounds 14b, 15; G5 accepted | Accepted at G5 under FU-PERF-DRAFT-OWNER and FU-PERF-CONFIRM, for the single end-to-end performance pass (WVR-PERF-01). P12 is unchanged. No budget was raised to get a pass. Where the plan gave a formula, F-015 worked the budget out from the seed (3fa5e4f2c). That is the answer-key idea applied to budgets, and it is worth noting for follow-up 1 |
| A document in the RL-ROLES-ON-TYPES layout leaked onto F-024's ring-fence key, and six-week meeting links pushed F-019's citation count past its limit | DEC-F015-COORD-03, COORD-05 | Both were fixed by moving F-015's own layout. The earlier keys, limits and tests were not touched. P7 and the "never weaken a test" part of P10 held |

## Decisions every later feature must follow

None of them needs constitution text. Later features reuse these F-015 designs under P3:

- the role-lens marker `x-srih-role-lens` on each read door (RDC-14), checked by `role-lens-coverage`;
- the shared web lens in `apps/web/src/shared/role-lens/` and the `RoleLens` and `AiSuggestedMark`
  rows of `design/design-system.md`;
- role suggestions and their outcomes written through the F-020 log writer (RS-28a unchanged), and
  judged by RS-31.

## Outcome

- No version bump, no amendment log row and no change to `constitution.draft.md`.
- `G1-pack.md` is left as it is, as in earlier no-change replannings. It still describes F-041's
  amendment (1.6.0).
- Follow-ups for a person, not for this file:
  1. **PROPOSAL, pack owner:** assign the backlog item from F-034 follow-up 1. It moves pinned
     whole-pack expectations in older tests onto the answer key (P10, SYN-KEY-06). This is now
     nine features in a row: F-018, F-020, F-024, F-026, F-033, F-040, F-035, F-034 and F-015.
     There are now three per-feature leave-out helpers (`f033-earlier-rows.ts`,
     `f034-admin-rows.ts`, `f015-role-lens-rows.ts`). The same item could cover the measured
     call budgets that break as the seed grows: work them out from the seed by the plan's
     formula, as F-015 did for `getRoleLensChoices`. Once the item has an owner, a tenth feature
     that types pack values into an older test should lead the next replanning to weigh a P10
     clause.
  2. **Owning features' change requests:** the 13 list doors that are pending the role lens
     (F-018, F-021, F-023, F-024, F-026, F-027), the Home exemption (OI-F015-02) and
     FU-F015-FEED-LENS.
  3. **Performance owner:** FU-PERF-DRAFT-OWNER and FU-PERF-CONFIRM (WVR-PERF-01, end-to-end
     pass before F-036).
  4. **Key owners:** the F-024 and F-025 answer keys may be regenerated to include F-015's links
     (G5 follow-up).
  5. **Housekeeping:** the web type check still fails on the base in `ProposalPanel.tsx`. F-015's
     `tasks.md` and review records keep plan-time ids (RS-21, section 24, pack 2.20.0).
- Still open from earlier rounds: F-034's follow-ups 2 to 4 (git `f96f47624`), F-035's and
  F-033's follow-ups as listed there. Part C rule 6 still says the roadmap "is not present in this
  checkout" (a patch-level fix).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/015-role-lens/tasks.md` | As merged (`82a364031`) | `cd6a46aafc44` |
| `specs/015-role-lens/implementation-notes.md` | As merged | `4caa942d8a58` |
| `specs/015-role-lens/reviews/pr-review.md` | As merged (headings and verdict lines read) | `c24e92bb2a5e` |
| `specs/015-role-lens/analysis.md` | As merged (not read) | `12fd548ba268` |
| `governance/approvals/015-role-lens/G5.yaml` | 2026-12-12 | `ec0aeb188341` |
| F-034 replanning notes (`amendment-notes.md` at `f96f47624`) | As committed | see git `f96f47624` |

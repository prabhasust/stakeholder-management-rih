# Stop note: F-013 analyze blocked, G2 and G3 are STALE

**Needs input**

- Stage: analyze (B07)  Feature: 013-record-screens-framework  Branch: `sdd/F-013`
- Last safe state: HEAD `d583511` plus the uncommitted tasks-stage work in the worktree (see `git status`). This run edited no artifact; it wrote only this stop note. The analysis report (`analysis.md`, `analysis-report.md`, `G4-pack.md`) was **not** produced.

## What blocked
`python3 governance/scripts/check_gate.py --feature 013 --gate G3` exits 1 (**Observed**):

```
✘ G2: STALE — specs/013-record-screens-framework/spec.md changed after approval
✘ G3: STALE — data-model.md, plan.md, research.md,
              contracts/framework-answer-key.schema.json,
              contracts/record-door-conventions.md,
              contracts/records-bff.openapi.yaml changed after approval
```

The speckit-analyze skill says: if G3 is not valid, stop and do not run the core step. The AGENTS.md exception for
expected STALE approvals covers only the implement and converge stages, so it does not apply to analyze.

## Facts
- The G3 approval (`G3.yaml`, 2026-12-04) says the tasks stage applies its decisions to the plan documents first,
  with "expected G3 STALE for those files". It does not say whether analyze may run on those changed files.
- `G2.yaml` was re-hashed for `spec.md` at the plan gate. Then the tasks stage changed `spec.md` again: the Q2
  Clarifications bullet now says "scenarios 2 to 11" (G3 item 4, SCH-19).
- Every diff in the stale files traces to a G3 item (**Observed**, `git diff`). None goes beyond what G3 decided:
  - `contracts/record-door-conventions.md`: F-006's scope-change door is checked (item 1). `outcome_unknown` and
    `identity_unavailable` are added through CR-F013-02 part B (items 3 and 5).
  - `contracts/records-bff.openapi.yaml`: `identity_unavailable` is added to the 503 description (item 3).
  - `contracts/framework-answer-key.schema.json`: `sortedBy` is added per proving list (item 9).
  - `research.md`: a hosted-mode cursor key (OI-F013-04, item 11) and the CR-F013-02 problem types (items 3 and 5).
  - `data-model.md` and `plan.md` were changed at 12:00–12:01, after the approvals were written at 11:58. **Inferred:**
    these are the same G3 items. They were not diffed line by line because the files are untracked.
- Current hashes, for re-approval (first 12 characters):

| File | Approved | Now |
|---|---|---|
| spec.md (G2) | 9eeda122bbe1 | 46d06b2158a4 |
| data-model.md | 022327ab5572 | faf05b27d1ea |
| plan.md | d2a2b012ceff | 2271639b8ee2 |
| research.md | 05538dd26ea4 | 9ca0a591b2c1 |
| contracts/framework-answer-key.schema.json | b7fd23787350 | 0fd46b74fa65 |
| contracts/record-door-conventions.md | ae47bf873477 | 40440ee1ef3a |
| contracts/records-bff.openapi.yaml | c49ac895aa61 | 22f5bc113ee5 |

## Options
1. **Re-approve G2 (spec.md) and G3 (the six files) at the current hashes**, then restart analyze under G10.
   Consequence: the gate passes and analyze reviews the documents as the tasks stage left them. Recommended: the
   changes are the ones G3 asked for.
2. Record in the G3 approval that analyze may run on the expected STALE files, and leave re-approval to G4.
   Consequence: faster, but this departs from the skill's rule, so a person must write it down.
3. Revert the stale files to the approved hashes. Not recommended: `tasks.md` and CR-F013-02 depend on them.

## Also seen
- `governance/approvals/013-record-screens-framework/G2.yaml` has uncommitted changes in the worktree: the hash was
  updated, `role` changed from `product owner` to `product-owner`, and the long notes were replaced with a one-line
  note. **Inferred:** a person made these edits when approving at 11:58. The approver should confirm that losing the
  original G2 notes was intended (they remain in git history at HEAD).

## Decider
Prabha Periasamy (product owner; also architect and tech lead under WVR-001) re-approves G2/G3. The tech lead decides
the restart under G10.

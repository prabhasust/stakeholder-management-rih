# Constitution Amendment Notes: F-034 Replanning (Administration)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**).

**Look at this first:** follow-up 1. F-034 is the eighth feature in a row whose seed growth
broke older tests that pin the whole pack. The rule that covers it (P10, answer key) already
exists. Nobody owns the backlog item that would move those tests onto the answer key.

## Test applied

`prompts/replan.md` allows an amendment only for one of these:

- (a) a recurring failure the principles did not prevent;
- (b) a decision every later feature must follow;
- (c) a principle that proved wrong or unworkable.

The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- Read in full: `tasks.md` Phase 12 and Phase 13 (Convergence) and `implementation-notes.md`.
  Also the G5 approval notes and the verdict and blocking lines of `reviews/pr-review.md`.
- Not read: `spec.md`, `plan.md`, `analysis.md` (only `analysis.md` was hashed).
- **Convergence (T041 to T043):** three gaps, none of a new kind.
  - T041 was a stored-value conflict with merged F-021. The merged contract won (DEC-F034-COORD-03).
  - T042 was two sources for interaction types. The rows became the one source (FR-026,
    DEC-F034-COORD-04 and COORD-10).
  - T043 was a full-suite run that was never finished in one pass. It was closed at G5 by the
    cloud gate suite plus targeted re-runs.

Checks run in this stage: `check_gate.py --gate G0` passed. No test was run. The test results
below come from the files (**Inferred**).

## Lessons looked at

| Lesson | Where | Why it is not a constitution change |
|---|---|---|
| Older tests pinned to whole-pack values broke when F-034 added seed rows. Examples: `commitment-pack` 109, `relationship-pack` 602, `accountability-pack` 139, `messaging-seed` fingerprints, `commitment-links`, `risk-links`, `capture-many-attachments`, `ai-capture-no-user`. Some values were retyped; later fixes left the F-034 rows out by id (`tests/support/f034-admin-rows.ts`) | Notes: verification rounds, verify-failure round 2, code-gate re-run fixes; G5 | P10's answer-key rule (1.6.0) applies to any test that checks seeded records, so the rule exists. Retyping a count into a test does not meet it. The pinned tests are pre-1.6.0, and merged features are not re-opened. F-033 and F-035 weighed this and came to the same view. Adding text cannot fix a backlog of old tests; a person has to schedule the work. See follow-up 1 |
| Two sources of truth for interaction types (F-016's setting and F-034's reference rows) | T042; DEC-F034-COORD-04 and COORD-10 | P3 already requires one definition per shared concept, with a change request for any second one. The conflict was settled that way |
| F-034's stored form for `commitment.reminders` conflicted with merged F-021's object form | T041; DEC-F034-COORD-03 | One instance. P3's reuse rule already says the merged definition wins. P5 contracts held |
| Pack version, mock rule ids (RS-25 to RS-28, now RS-32 to RS-35), row-id codes and the architecture section number clashed at base merges | Notes: deviations and the base merge | This happens when features are built side by side. F-033 and F-035 already found it covered by P3 and WVR-SEED-01 |
| The P21 picture run was blocked for several rounds because the shell refused the env-prefix command. It was solved by an npm script (`test:e2e:shots-admin`) | T039 notes | A tool issue, already in memory and the run-command notes. P21 then did its job: 182 pictures, and one real defect found and fixed test first (d7135648f) |
| P21 named states for row 9 (masked field, failed reference read) were not pictured; accepted at G5 as FU-F034-PICS-01 | G5 notes | P21 lets a case that cannot be met be "recorded with its cause for the code gate to decide". The gate decided. The principle worked as written |
| `usage-marks.ts` reached the membership record, past the F-009 security allowlist | PR review P-01; G5 | Caught by an existing security test and fixed without changing that test (762a00aec). P6 and P7 held |
| `ai-capture-no-user` was changed to compare ids before and after, rather than expect zero rows | DEC-F034-COORD-11, approved by the owner as security lead | A security-test change made by a person's decision. A planted extra row still fails it, so nothing was loosened. One instance |

## Decisions every later feature must follow

None of them needs constitution text. Later features reuse these F-034 designs under P3:

- the reference-value rows as the one source for pick lists (FR-026);
- the admin section registry (`registerAdminSection`);
- the settings catalogue (`packages/settings-catalogue/`);
- mock rules RS-32 to RS-35.

## Outcome

- No version bump, no amendment log row and no change to `constitution.draft.md`.
- `G1-pack.md` is left as it is, as in earlier no-change replannings. It still describes F-041's
  amendment (1.6.0).
- Follow-ups for a person, not for this file:
  1. **PROPOSAL, pack owner:** move the pinned whole-pack expectations in older tests to the
     answer key (P10, SYN-KEY-06), so each test checks only its own feature's items. This is now
     eight features in a row: F-018, F-020, F-024, F-026, F-033, F-040, F-035 and F-034.
     - F-034's helper `f034RowIdsOf` (`tests/support/f034-admin-rows.ts`) is a per-feature
       workaround, and the next feature will need its own.
     - The rule exists, so the gap is ownership, not text. Before 1.6.0, the answer-key gap
       recurred while each replanning proposed a control and none was built.
     - If a ninth feature retypes pack values into an older test after this item is assigned,
       the next replanning should weigh a P10 clause. That clause would say a feature that
       changes such a test moves its expectation to the answer key.
  2. **Coordinator:** FU-F034-PICS-01. Picture the row 9 record-page states (masked field,
     failed reference read).
  3. **Performance owner:** FU-PERF-DRAFT-OWNER (WVR-PERF-01, end-to-end pass before F-036).
  4. **Housekeeping:** the web type check fails on the base in `ProposalPanel.tsx` (F-033
     wording). F-034's plan documents still use plan-time ids (RS-25 to RS-28, section 22,
     pack 2.19.0).
- Still open from earlier rounds: F-035's follow-ups 1, 3 and 5 (git `0f786a555`), and F-033's
  and older rounds' follow-ups as listed there. Part C rule 6 still says the roadmap "is not
  present in this checkout" (a patch-level fix).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/034-administration/tasks.md` | As merged (`9619e113d`) | `b9e367b3b91f` |
| `specs/034-administration/implementation-notes.md` | As merged | `f078a423d561` |
| `specs/034-administration/reviews/pr-review.md` | As merged (verdict lines read) | `fb7c7482f96c` |
| `specs/034-administration/analysis.md` | As merged (not read) | `85248e56eaa4` |
| `governance/approvals/034-administration/G5.yaml` | 2026-12-12 | `f6dac4400114` |
| F-035 replanning notes (`amendment-notes.md` at `0f786a555`) | As committed | see git `0f786a555` |

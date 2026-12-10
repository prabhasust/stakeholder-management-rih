# Constitution Amendment Notes: F-027 Replanning (Dashboards and role-based reporting)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**). The draft is left exactly as it was, as
`prompts/replan.md` asks when nothing qualifies.

**For a person to look at first:** follow-ups 1 and 2 below. A security check was narrowed at the
end of F-027 and needs the security lead's answer. The last code review ran before both base
merges, so that change and an access-rule change were not in what it read.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- `tasks.md` Phase 13: Convergence (T073 to T079), and `analysis.md`.
- `implementation-notes.md`: the failing-run and P10 sections, and everything from "Full suite" on.
- All of `review/` except the two impact files; `reviews/pr-review.md` (pass 2).
- The G5 record, the G6 pack and DLG-001. `spec.md` and `plan.md` were not read in full.
- The write doors of the backend-for-frontend that call `once()`, and commit `eced612224`.

Test results quoted below are from those files (**Inferred**); no test was run in this stage.

## Lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| A repeated export, board pack or personal-view change got the kept reply with no access decision | T073 (critical); PR review B1 | P7's kept-reply rule (1.3.0) already forbids exactly this, and `plan.md` repeated it. The T050 task text contradicted it; convergence caught it **because of** P7. More wording would not help: see "The kept-reply follow-up" below |
| The default period hid later commitments, so Open and In progress showed 0, and every test passed | T074; PR review B2 | The answer key was built from the same wrong rule in `data-model.md`, so P10's answer-key rule could not catch it. First instance seen. The spec already outranks the data model (order of authority). Watch for a second one |
| Seven-door probe run did not test the `reports` door | T077 | P10 already says a record door is run by the access probe; convergence caught it |
| Settings built as constants; marking and totals missing from exports; a filter saved without its table | T075, T076, T078, T079 | P16 and the spec already cover these; one-feature gaps |
| Export files were not in the access sweeps, and the picture task came too early | `analysis.md` H3, H4 | P7 and P21 **worked**: both fixed before any code |
| The plan's second check trusted data as old as the last refresh | Plan feedback 1 | P7 ("current access settings") **worked**: fixed before any code |
| A test marker was planned as AI-written under WVR-002 without its conditions | Plan feedback 2 | The waiver's own conditions caught it |
| F-025's create check counted F-027's personal-view right as a right on the whole business class | Commit `0d4ff36991` | Found by a test after the base merge. The fix reuses `grantCoversTable`; P3 covers it |
| Some tests passed on their first run | Notes, "P10 gaps" | P10 asks that this be reported as a gap, and it was |
| The code review is older than the last code commits | Below, follow-up 2 | Recurring (F-024, F-026). DLG-001 and Article 6 already ask for it and nothing checks it. The same **PROPOSAL** stands: the driver refuses the code gate when the review is older than the last code commit |
| Relationship store-call budget exceeded again | G5 record | Recurring. The test caught it, so P12's control worked; the missing waiver is F-024's follow-up 2, still open |
| Seed review records stopped every started-system test | Stop note in the notes | Recurring; WVR-SEED-01 now covers version-only seeds |

### The kept-reply follow-up

F-027's notes and G6 pack say other write doors answer a repeat before deciding access. **The code
does not bear this out.** **Observed** by reading: the register, interaction, risk, commitment,
relationship, document and settings doors each decide first, then call `once()`, as the header of
`register-write-doors.ts` says. The capture file states the same order in its comments, and its
doors were not read line by line.

Still open: the background service (`services/background/src/api/routes.ts` line 54), which looks
for a kept reply before the decision. It is already on the roadmap. `once()` does not itself make
a caller decide first, so a new door can repeat F-027's mistake. **PROPOSAL** (for the code
owners): make `once()` take the access decision as an argument, so a door cannot leave it out.

## Decisions every later feature must follow

None needs constitution text. The live re-check of report rows (`row-check.ts`) is P7 applied. The
personal-view parts for lists, the one fixed query per table and the file writers are reused
through P3.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md` is
  left as it is, as in the earlier no-change replannings; it still describes F-041's amendment.
- Follow-ups for a person, not this file:
  1. **Security lead: the restricted-content guard.** Commit `eced612224` stops the F-043 guard
     treating a bare date (such as a restricted record's due date) as restricted content. G5 lists
     it as "not blocking". DLG-001 does not delegate changes to security controls, and asks for the
     most restrictive option until they are decided. Accept it in writing, or ask for it to be
     undone. A narrower fix would exempt the report's own run time only.
  2. **Code review after the merges.** Pass 2 was committed at 01:34 on 11 Dec; the base merges
     followed at 01:38 and 06:12. The merge results, follow-up 1 and the access-rule change in
     `0d4ff36991` came later. No later review is on file. Decide whether to run one on the merged
     code, with F-024 and F-026.
  3. **Screenshots.** Pass 2 says the pictures are from before the T073 to T079 fixes and show the
     old figures. The G5 record does not say they were taken again (P21).
  4. **Duplicate id.** `CR-F027-05` now names two things: the personal-view props in
     `change-requests.md`, and the F-051 pack-version pattern in the notes. Renumber one.
  5. **Two failures left on the base:** `design-words` and five `design-shell-theme` cases.
  6. **Architect:** the shared circuit breaker (one view's failed reads can shut reports for
     everyone for 30 s, DEC-F027-06), and who builds the sandbox sign-in.
  7. The two PROPOSALs above.
- Still open from earlier rounds: F-024's follow-ups 1 to 5 (see git `f184cbd117`), and Part C
  rule 6 saying the roadmap "is not present in this checkout" (a patch-level fix, for a person).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/027-dashboards-and-role-based/tasks.md` | As merged (`9e473182e3`) | `9d9a58e67331` |
| `specs/027-dashboards-and-role-based/analysis.md` | As merged | `45315f60de38` |
| `specs/027-dashboards-and-role-based/implementation-notes.md` | As merged | `a04bb99fd098` |
| `specs/027-dashboards-and-role-based/reviews/pr-review.md` | Pass 2, as merged | `95b6dc5bb43e` |
| `specs/027-dashboards-and-role-based/review/pr-feedback-1.md` | As merged | `4383516731f9` |
| `specs/027-dashboards-and-role-based/review/spec-feedback-1.md` | As merged | `fc7112ce5ff4` |
| `specs/027-dashboards-and-role-based/review/spec-feedback-2.md` | As merged | `856de13aa223` |
| `specs/027-dashboards-and-role-based/review/plan-feedback-1.md` | As merged | `79ddf0bc35cc` |
| `specs/027-dashboards-and-role-based/review/plan-feedback-2.md` | As merged | `612d00e05a98` |
| `specs/027-dashboards-and-role-based/review/tasks-feedback-1.md` | As merged | `a031b016a026` |
| `governance/approvals/027-dashboards-and-role-based/G5.yaml` | 2026-12-11 | `13dded1f1fe3` |
| `governance/packs/027-dashboards-and-role-based/G6-pack.md` | As merged | `31a5c59c2d7f` |
| `governance/decisions/agent-delegation.yaml` (DLG-001) | Approved 2026-12-05 | `c311e07c563a` |
| `services/bff/src/api/register-write-doors.ts` | As merged | `38892dc04ebe` |
| `mocks/scenario-engine/content-guard.ts` | As merged | `660b09401a4a` |

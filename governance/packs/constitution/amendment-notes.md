# Constitution Amendment Notes: F-023 Replanning (Risk and escalation register)

**Ready for review.** **Decision: no change. The constitution stays at 1.5.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `78ee5719561f…`, **Observed**).

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed

- `tasks.md`: **two Convergence phases** (Observed by reading the file).
  - Phase 12 (first pass): T092 to T097, 6 tasks.
  - Phase 13 (second pass): T098 to T101, 4 tasks (T101, the Home "Open risks" card, was added
    by PR feedback 1). All ticked.
- `analysis.md`: Critical Issues Count 0; H4 (FR-031 not built) was later reversed by PR
  feedback 1 and built as T101.
- `review/pr-feedback-1.md` to `-3.md` and `reviews/pr-review.md` (pass 4: B1 uncommitted
  removed-interaction fix, B2 secret scan range, B3 Status filter "Any").
- `implementation-notes.md`, read by search for P10, the retry fix and follow-ups for F-014.
- Earlier replanning notes (git history of this file) for each lesson's earlier instances.

## Why the convergence tasks were needed, and lessons looked at

| Lesson | Tasks or finding | Why not a constitution change |
|---|---|---|
| Test-first gap: T030, T067, T068, T072 and T077 had no observed failing run before their code | T092; PR feedback 1 "Approver items"; pr-review "For the approver" | P10 (1.1.1) already says to report this as a gap, never as a pass, and that is what happened: convergence reported it, and the approver had each one re-shown by undoing the code and watching the test fail. **The rule worked as written.** Test-first lapses recur (F-011, F-043, F-004, F-051, F-016, now F-023), so the gap is a **control**, not text. **PROPOSAL (repeated from F-028, W1, F-051 and F-016):** E06 rejects a G5 pack whose test-first tasks lack an Observed failing run, or a mutation step for security and pack-item tests |
| Answer key only partly compared with the running system: only `update` outcomes of four case groups ran; `events` and `ratings` entries were barely read | T093, T094 | SC-001, SC-003, SC-005 and SC-006 already required the comparison, and convergence caught it before merge. Related to the F-050 and F-051 lesson (typed-in expected values in place of the answer key), so this is the **third feature** where tests did not use the whole answer key. As the F-051 replanning found, the rule was already in the feature's own requirements; more constitution wording adds no control. **PROPOSAL (stronger, third instance):** the tasks template asks each answer-key test to count what ran per attempt kind and fail on 0 (the pattern T093 and T094 used), and E06 checks it. If a person prefers a principle, the earned place is a P10 sentence such as "a test that checks seeded cases reads its expected results from the answer key and fails when it ran none"; this draft does **not** add it, because the default is no change and no new control would enforce it |
| A retried create after "could not confirm" made a second record | PR feedback 1 "Worth fixing" (Idempotency); notes line 562 and the F-014 follow-up at line 585 | **Second instance** (F-016 T062 was the first) and a third latent one in F-014's `register-write-doors.ts` (Inferred from the notes; not changed). The rule is baseline correctness (BE-13, API-08), not a principle, and P7's kept-reply half held. F-016 and F-023 were built at the same time, so P3's reuse rule could not apply; F-016 merged `services/bff/src/api/interaction-retries.ts` first and F-023 wrote its own fix in `risk-write-call.ts`. That is two definitions of one shared rule, which P3 already sends to a change request. **PROPOSAL** for the tech lead: one roadmap decision to make a single retry-safe create module (from F-016's), move F-023 to it and fix F-014's doors; later plans then reuse it under P3 |
| Input fields cut text short without saying so (title, description, actions, clearing note) | T095, T099, T100 | FR-024 and P11 ("tell users what failed") already cover it. One feature, fixed in its UI contract. Not a principle matter |
| Screenshots out of date; the Status filter's "Any" hid closed risks, missed by earlier passes | T096, T098; pr-review B3 | P21 (1.5.0) applied: pictures were retaken on the final pack and compared with their targets. The "Any" label is a wording defect seen on screen, left as a follow-up by the coordinator. **P21 worked**, no change |
| Two mock rules numbered RS-20 after the F-016 merge | pr-review "Worth fixing" | P3 (one definition, one identifier list) covers it; it is the same kind as the RS-14 clash. Cause is two features built in parallel. **PROPOSAL:** reserve a rule-id range per feature in `mocks/record-store/SPEC.md` (a mock-owner decision, not constitution) |
| An access fix left uncommitted; the secret scan stopped before the merge | pr-review B1, B2 | Process findings at the code gate, caught by the review. Article 8.2 (approvals name exact versions) already covers approving only the final commit |
| Spec wording out of line with the build (FR-030 "type strip", SC-011 "0 counts") | pr-review "For the approver" | Spec text is human-owned; reported for a person. Not a principle matter |

## Decisions every later feature must follow

F-023 adds the risk and escalation record kinds, the 5 × 5 rating and band rule, the escalation
grant (CR-F023-02), the risk categories left out of the register category list (CR-F023-05) and
the "Open risks" Home card registered through F-051's framework. P3 1.4.0 already makes later
plans reuse these and name them in their Constitution Check. They are feature contracts, not
constitution text. The "Risk matrix" screen pattern is proposed to the design-system owner
(T090), which P21 then makes binding through the design reference.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`.
  `G1-pack.md` is left as it is, as in the earlier no-change replannings (F-007 to F-050, F-028,
  F-016).
- Proposals for a person (none is in the draft): E06 test-first control (repeated); answer-key
  "count what ran, fail on 0" in the tasks template and E06 (third instance); one shared
  retry-safe create module and the F-014 fix (second instance); a rule-id range per feature for
  mock rules.
- Still open from earlier rounds, for a person:
  - Part C rule 6 says the roadmap "is not present in this checkout", but it is there (a
    patch-level fix);
  - the tasks template still says tests are "optional";
  - the constitution's status line still reads "Proposal for G1 review" (a patch-level fix).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.5.0 (current) | `78ee5719561f` |
| `governance/packs/constitution/constitution.draft.md` | 1.5.0 (unchanged) | `78ee5719561f` |
| `prompts/replan.md` | Unversioned | not computed |
| `specs/023-risk-and-escalation-register/tasks.md` | As merged in `91ad7019` | `71aa67c76756` |
| `specs/023-risk-and-escalation-register/spec.md` | Re-approved at G3 | `48f3da5ac64c` |
| `specs/023-risk-and-escalation-register/plan.md` | As merged | `41caed86347a` |
| `specs/023-risk-and-escalation-register/analysis.md` | As merged | `4ea53c082e0d` |
| `specs/023-risk-and-escalation-register/implementation-notes.md` | As merged | `caef30988bd7` |
| `specs/023-risk-and-escalation-register/review/pr-feedback-1.md` | 8 Dec 2026 | `b12cab9f9294` |
| `specs/023-risk-and-escalation-register/reviews/pr-review.md` | Pass 4 | `31d98340de88` |
| `services/bff/src/api/interaction-retries.ts` (F-016) | As merged | `5e4c1f17df10` |

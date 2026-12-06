# Constitution Amendment Notes: F-014 Replanning (Stakeholder register and organisation structure)

**Ready for review.** **Decision: no change. The constitution stays at 1.4.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `973481983343…`, **Observed**).

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed

- `tasks.md`: **no `## Phase N: Convergence` section** (Observed: grep of `^## `). All 40 tasks
  (T001 to T040) are in the original phases.
- `plan.md` Constitution Check cites 1.4.0 (line 99 and Sources used, **Observed**).
- `implementation-notes.md`: Progress table, "Changes to another feature's files outside a CR",
  "Where the run stopped", and pr rounds.
- `review/convergence-feedback-1.md`, `review/midbuild-decisions.md` (B1 to B4, W1 to W8),
  `review/pr-feedback-1.md` to `-3.md`, `review/replanning-items.md`, and `reviews/pr-review.md`
  pass 5 (0 blocking).

## Lessons looked at and not amended

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Test-first lapses: T015 to T020 first-failing runs had to be re-recorded; T023 passed on its first run; T030's tests were written after the sync (T031) was built | Mid-build B3; implementation notes T023, T030 | P10 (1.1.1) already says a test written after its code, or never seen to fail, is reported as a P10 gap for the code gate. The builder reported each one as such (T030 "Deviation", T023 note) and the coordinator held the rest to it. The rule worked as written; this is a builder lapse found by review |
| Edits to other features' files outside a change request: F-005 mock search columns (B1), F-006 shared modules `problem.ts` and `access-settings-routes.ts` (B4), F-005's `records-offline.test.ts`, F-013's `openapi-refs.ts` | Mid-build B1 and B4; PR review pass 5 worth-fixing 6; notes "Changes to another feature's files" | P3 1.4.0 and Article 8 rule 2 already require a change request on the owning feature's artifact. Each was caught and turned into CR-F014-07/08/09 or listed for its owner. This is the **third feature running** (F-009, F-013, F-014) where review, not a control, caught it. More wording would not stop it. **PROPOSAL (repeated from F-013, now more pressing):** an E06 or CI check that flags any changed file owned by another feature with no CR naming it |
| A mock widened (search columns) without the matching change to the real connector, so a requirement (FR-001, FR-008) rested on mock-only behaviour | Mid-build B1; CR-F014-08 adds a mock/real parity test | P18 and AGENTS.md ("a mock applies a copy … never proof") already cover this. One instance, fixed with a parity test that later features reuse under P3 |
| List store-call budget raised 6 → 24 (CR-F014-10) | PR feedback 2 item 1 | Not a loosened MUST: the binding target is NFR-001 timing, which the same test still asserts and which passed. The count is this feature's own plan proxy, changed through a recorded CR. P12 holds. `listUnderMany` goes to F-005's owner as a PROPOSAL |
| Hand-written phone-like values in tests | Mid-build B2 | P10 ("only synthetic or approved masked data") and AGENTS.md "Never" already cover this. One instance, removed; D-001 tracks a fictional range |
| Hidden and visible records told apart by different errors when hierarchy queries were down (200 empty against 503) | Implementation notes T025 (TS-24) | P7 (fail closed, one access rule) already covers it, and the feature's own test found it before the code gate. One instance |
| Runs blocked by human-owned seed review records (GEN-011, GEN-012, GEN-009-R2) | Stop notes 2026-12-05; PR feedback 1 to 3 | The stops were correct under Article 2 rule 4 and Article 8. A process cost (pack version bumps force re-reviews), not a rule gap. Belongs to the roadmap or F-009's review process, not the constitution |
| Commits are `wip` snapshots, not `T### [FR-###]` | PR review pass 5 worth-fixing 4 | An AGENTS.md and sdd-driver matter (RD-27), not a constitution principle. For the approver |
| Checks not run (gitleaks not installed; some sandbox refusals) | Notes T037, pr round 2 item 4 | A6 rule 2 and P10 already require `not run`; they were reported so |

## Decisions every later feature must follow

F-014 adds shared pieces: CON-08 change sets, hierarchy queries and audited history values
(CR-F014-01), the directory-owned rule in the access model (CR-F014-04), the audit call context,
the internal-people sync, and the mock/real search-set parity test (CR-F014-08). P3 1.4.0 already
requires later plans to reuse them and name them in their Constitution Check. They are feature
artifacts, not principles, so no constitution text is needed.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md`
  is left as it is, as in the no-change F-007, F-009, F-010 and F-013 replannings.
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout", but it is there (a patch-level fix, for a person). The tasks template still says tests
  are "optional".

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.4.0 (current) | `973481983343` |
| `governance/packs/constitution/constitution.draft.md` | 1.4.0 (unchanged) | `973481983343` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/014-stakeholder-register-and-organisation/plan.md` | As merged (`9362072`) | `cfc6ea22e2c1` |
| `specs/014-stakeholder-register-and-organisation/tasks.md` | As merged | `e8191e639803` |
| `specs/014-stakeholder-register-and-organisation/analysis.md` | As merged | `1d83c2d4ec9b` |
| `specs/014-stakeholder-register-and-organisation/implementation-notes.md` | As merged | `90a2c3cdf0f9` |
| `specs/014-stakeholder-register-and-organisation/review/convergence-feedback-1.md` | As merged | `b5e13fce15b3` |
| `specs/014-stakeholder-register-and-organisation/review/midbuild-decisions.md` | As merged | `b04c9cf0b71f` |
| `specs/014-stakeholder-register-and-organisation/review/pr-feedback-1.md` | As merged | `4373e1f1eae9` |
| `specs/014-stakeholder-register-and-organisation/review/pr-feedback-2.md` | As merged | `b0c2f8599225` |
| `specs/014-stakeholder-register-and-organisation/review/pr-feedback-3.md` | As merged | `2a2105f6be1d` |
| `specs/014-stakeholder-register-and-organisation/review/replanning-items.md` | As merged | `b23d8e55243a` |
| `specs/014-stakeholder-register-and-organisation/reviews/pr-review.md` | Pass 5, as merged | `66a822926294` |

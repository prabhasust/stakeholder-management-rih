# Constitution Amendment Notes: F-017 Replanning (Outlook mail and calendar connectors)

**Ready for review.** **Decision: no change. The constitution stays at 1.4.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `973481983343…`, **Observed**).

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed

- `tasks.md`: **no `## Phase N: Convergence` section** (Observed: grep of `^## `; phases 1 to 10
  are Setup, Foundational, seven user stories and Polish).
- `review/convergence-feedback-1.md`: a G10 decision to finish T016, T039 and T040 (pack version,
  final checks, traceability carry-overs). No missed requirement was added as new work.
- `review/midbuild-decisions.md` (decisions 1 to 4), `review/replanning-items.md` (asks 1 to 7 for
  F-018, F-004, F-032, F-036, F-043), `implementation-notes.md`, and `reviews/pr-review.md`
  (latest pass: 0 blocking).

## Lessons looked at and not amended

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Seed pack version collided with other open features (F-014, F-019 also at 2.5.0); two version tests failed on the branch until the coordinator assigned 2.7.0 at the code gate, and the bump forced new human seed reviews (GEN-013, GEN-009-R3) | Mid-build 2; convergence feedback 1; notes "T016 decided", "Code gate decision 1"; PR review "Conditions" | Merge order already decides the version (rule D4, cited by DEC-F017-14), and the builder correctly stopped (G01) instead of changing F-006 and F-009 pins outside a CR. This is the **second feature running** (F-014, F-017) where pack bumps cost re-reviews, so it is a process cost, not a rule gap. **PROPOSAL** for the roadmap and synthetic-data owner: assign the pack version at merge by one coordinator step, and let a version-only seed change reuse the earlier review |
| Edits to other features' files | Notes line 249 to 250; CR-F017-05 | The rule worked: the builder stopped instead of raising another feature's schema pins, and the pins changed only under CR-F017-05, re-approved at G5. P3 1.4.0 and Article 8 held. The CI check proposed after F-013 and F-014 is still open for a person |
| Test-first evidence for T014 (T-MODE-02) and T020 (scan) had to be re-shown by mutation runs | Mid-build 3h; notes item 3h | P10 1.1.1 already requires a failing-first run and reporting a gap; the coordinator held the builder to it. One rule, working as written |
| Health in down mode (breaker open counts as `unavailable`) | Mid-build 1 | A feature-level contract decision on F-017's own port, recorded in `outlook-ports.md`. Not a project-wide rule |
| Long files over RD-04's 300-line target | PR review "Worth fixing" | A readability-standard matter (`governance/standards/`), accepted with reasons at code gate decision 1. Not a principle |
| G5 pack went stale against the branch; full-run counts thin | PR review "Worth fixing" | A6 rules 2 and 3 already require Observed evidence and `not run`. Review caught it as the process intends |

## Decisions every later feature must follow

F-017 adds shared pieces: the CON-02 and CON-03 ports (`contracts/outlook-ports.md`), the
dedicated Outlook mocks (ADR-F017-02), the stateless calendar connector with caller-held state
(ADR-F017-03), and owners drawn from seeded hub users (ADR-F017-04). P3 1.4.0 already requires
later plans (F-018 first) to reuse them and name them in their Constitution Check. P10's "served
when started" rule already applies to the new mocks. They are feature artifacts, not principles,
so no constitution text is needed.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md`
  is left as it is, as in the no-change F-007, F-009, F-010, F-013 and F-014 replannings.
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout", but it is there (a patch-level fix, for a person). The tasks template still says tests
  are "optional".

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.4.0 (current) | `973481983343` |
| `governance/packs/constitution/constitution.draft.md` | 1.4.0 (unchanged) | `973481983343` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/017-outlook-mail-and-calendar/plan.md` | As merged (`061b532`) | `ef189b1e3dd4` |
| `specs/017-outlook-mail-and-calendar/tasks.md` | As merged | `67715f0d6509` |
| `specs/017-outlook-mail-and-calendar/analysis.md` | As merged | `a73773ea3bf1` |
| `specs/017-outlook-mail-and-calendar/implementation-notes.md` | As merged | `ca8d6eefcc30` |
| `specs/017-outlook-mail-and-calendar/review/convergence-feedback-1.md` | As merged | `808d62318865` |
| `specs/017-outlook-mail-and-calendar/review/midbuild-decisions.md` | As merged | `a1a316dbddb5` |
| `specs/017-outlook-mail-and-calendar/review/replanning-items.md` | As merged | `0f16805def59` |
| `specs/017-outlook-mail-and-calendar/reviews/pr-review.md` | Latest pass, as merged | `2ea5efff24c5` |

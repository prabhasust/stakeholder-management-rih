# Constitution Amendment Notes: F-009 Replanning (Joiners, movers and leavers)

**Ready for review.** **Decision: no change. The constitution stays at 1.4.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `973481983343…`, **Observed**). That hash is the 1.4.0 text proposed at the W1
replanning, so 1.4.0 is the version in force.

## Test applied

`prompts/replan.md`: amend only for (a) a recurring failure the principles did not prevent, (b) a
decision every later feature must follow, or (c) a principle that proved wrong or unworkable.
Default is no change. Never loosen a MUST.

## Timing that matters

F-009's spec, plan and tasks were approved up to G4 before 1.4.0 was adopted. Commit `6c5ee5a`
(10:12) came before `6001a2a` (11:16), **Observed** from git log. The 1.4.0 log names F-009 as
affected, but its G3 Constitution Check was done under 1.3.0. So F-009 shows how the build went
without the 1.4.0 rules. It cannot show that those rules failed.

## Evidence reviewed

- `tasks.md` Phase 10: Convergence, which has one task, T061.
- `review/convergence-feedback-1.md`, `review/pr-feedback-1.md` and `pr-feedback-2.md`, and
  `reviews/pr-review.md`. The final pass has 0 blocking findings; the three earlier blocking findings are fixed.
- `implementation-notes.md`: "First failing runs (P10 evidence)", "Existing tests changed" and
  "Waiting for a person".

## Lessons looked at and not amended

| Lesson | Where | Why not a constitution change |
|---|---|---|
| The default local start refused everyone. The default simulated profile held only the small seed's groups, and an e2e-only workaround in `global-setup.ts` hid this | PR review blocking 2; fixed under PR feedback 1 decision 2 | This is the third case of the P10 served-when-started gap (F-007 T098, F-006 T120, now F-009). P10 1.4.0 already covers it: "a part that works only when a test wires it by hand is reported as a gap". F-009 was planned before that rule existed. It is evidence that the rule was needed, not that it failed. **PROPOSAL (repeated from W1):** a shared start-path test helper, so the rule becomes a control and not only a review item |
| The relay contract did not declare the backend's 400. A test excused six operations through `BACKEND_400_NOT_DECLARED` | Convergence T061; CR-F009-06 | P5 (contract first) and P10 ("do not weaken a test") already forbid this. The excuse list was written down in the open, and the change-request route closed it. `git log -S NOT_DECLARED` finds it only in F-009 commits (**Observed**), so it has happened once |
| An elevated support administrator kept their other hub roles | PR review blocking 1; CR-F009-04 | P7 already requires "ring-fencing rules are not weakened". This is a bug in one module that F-009 owns (`support-access.ts`), and the fix is that module's rule. Later features reuse it under P3, so no new principle is needed |
| Cross-feature changes to F-006's access model and F-043's engine | CR-F009-04, CR-F009-05 | P3 1.4.0 (a change request on the owning feature's artifact) and Article 8 rule 2 worked as written |
| Tests written after their code (T019 to T021, T025 to T030, T042, T052) | `implementation-notes.md` P10 table | P10 1.1.1 already makes this a reported gap. Here it was reported, and in most cases a revert-and-rerun showed the test could fail. This keeps the W1 conclusion: it needs a control (E06 reject rule, commit-order check), not new wording |
| A G02 conflict between FR-026 and F-006 D5 | Convergence feedback 1 decision 2 | Order of authority and A4 rule 4 worked: the agent raised the conflict and a person decided |
| Checks not run (secret scan is pipeline-only) | Closing run | Same as W1: this is a tooling gap that was already handed to W2 |

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md`
  is left as it is (it still describes the 1.4.0 round), as the no-change F-007 and F-010
  replannings did.
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this checkout",
  but it is there (patch-level, for a person). The tasks template still says tests are "optional".

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.4.0 (current) | `973481983343` |
| `governance/packs/constitution/constitution.draft.md` | 1.4.0 (unchanged) | `973481983343` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/009-joiners-movers-and-leavers/tasks.md` | As merged (`a513b3e`) | `167faa0d285e` |
| `specs/009-joiners-movers-and-leavers/implementation-notes.md` | As merged | `afd7a71e80da` |
| `specs/009-joiners-movers-and-leavers/review/convergence-feedback-1.md` | As merged | `54e3128419e1` |
| `specs/009-joiners-movers-and-leavers/review/pr-feedback-1.md` | As merged | `3a73a78cff83` |
| `specs/009-joiners-movers-and-leavers/reviews/pr-review.md` | As merged | `896487f78cef` |
| `specs/009-joiners-movers-and-leavers/change-requests.md` | As merged | `0ad382ea82ed` |

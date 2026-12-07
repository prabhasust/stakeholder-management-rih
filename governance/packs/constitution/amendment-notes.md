# Constitution Amendment Notes: F-028 Replanning (Ask in plain English and Copilot assistant)

**Ready for review.** **Decision: no change. The constitution stays at 1.4.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `973481983343…`, **Observed**).

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed

- `tasks.md`: **one Convergence phase**, Phase 12 (T037 to T042; Observed by reading the file).
  T037: first-load bundle 184 bytes over F-010's budget. T038: `start-command` `fr_001`/`fr_002`
  failing on a held port. T039: NFR-030 and NFR-034 without a task tag (traceability script).
  T040: `npm run probe` record and assistant doors `not-tested`. T041: mutation checks for the
  pane tests written after their code. T042: the pack-version step deferred to the rebase.
- `implementation-notes.md` (first failing runs, deviations, regression-guard and mutation tables,
  and its record of PR feedback 1 and 2), and `analysis.md` "Constitution alignment" and findings
  (no MUST violated; M1 foresaw the P10 risk). The `review/` and `reviews/` files are hashed below
  but were read only through the implementation notes' account of them (**Inferred**).

## Why the convergence tasks were needed, and lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Tests written after their code: the pane (T014 to T019) was built before its component and browser tests, and T020, T022, T027, T029 are regression guards | Notes "Deviations", "Regression guards and mutations"; T041; analysis M1 | P10 1.1.1 already says a test written after its code is a reported P10 gap. It was reported, analysis M1 predicted it, and T041 showed by mutation that each test can fail; one real gap (`aria-expanded`) was found and closed test-first. This recurs across features (F-004 to F-019), and the W1, F-014 and F-019 replannings concluded the missing piece is a **control**, not wording. **PROPOSAL (repeated):** a person adds an E06 reject rule or a commit-order check, and the tasks template stops calling tests "optional" |
| First-load bundle over F-010's 173,532-byte budget; F-050 was over the same budget at the same time | T037; notes "Pr feedback 1" | The budget was **not** raised; the pane moved to lazy chunks (36 bytes margin). The rule held. A shared performance budget is NFR and plan material (NFR-PERF-05, F-010's notes), not a principle. **PROPOSAL** for the tech lead and F-010's code owner: give each later feature that adds to the shell a stated share of the budget at plan time, since 36 bytes is left |
| Unit tests passed while the browser failed ("Illegal invocation" on `fetch` with another `this`; 23 browser tests) and an import cycle the lint did not catch | Notes "Pr feedback 1" | Caught by the started-system browser run and the dependency-cruiser boundary tests, which is what P10 1.4.0 "served when started" asks for. A unit test now plants the fault. One instance; the rule worked |
| `start-command` and e2e runs blocked by ports held by another worktree's run (F-050) | T038; notes "Verify failure", T036 | Environment of parallel runs, not a rule gap (same as F-050's notes). Passed 5 of 5 on a quiet machine |
| Probe doors `not-tested` until run against a started system | T040 | Covered by P10 1.4.0 (record doors run by the access probe). Closed with `result=pass` |
| Trace ids NFR-030, NFR-034 in `traceability.md` without a task | T039; analysis M5 | Traceability script caught it, as designed. One instance |
| Pack-version collision: built on 2.8.0, planned 2.9.0, took 2.10.0 at rebase; new seed reviews GEN-016 and GEN-009-R6 needed before any started-system test could pass | T042; notes "Pr feedback 2" | **Fifth feature running** (F-014, F-017, F-019, F-050, F-028). Merge order decides the version (rule D4, DEC-F017-14); a process cost, not a product principle. **PROPOSAL (repeated):** one coordinator step assigns the pack version at merge, and a version-only seed change reuses its earlier review |
| Edits outside F-028's folder (F-010 shell and `shell-frame.spec.ts`, F-019 contracts, port, reader and mock, F-006 and F-043 ring-fence lists, F-006/F-009/F-050 contract consts) | Notes "Plan documents updated", CR-F028-01 to 07 | Covered by P3 1.4.0 and Article 8 rule 2; each was under a CR and listed for its code owner at G5. **Sixth feature running.** **PROPOSAL (repeated from F-013 onward):** a CI or E06 check fails a change to a file outside the feature's paths unless a CR or G5 row names it |

## Decisions every later feature must follow

F-028 adds the `declined` assistant outcome (one value end to end, body `outcome` and `requestId`
only, counted as nothing given by the probe), the Ask pane that keeps nothing (NFR-ARC-01), the
suggested-questions route, the assistant configuration file (`assistant/`, read by no code) and the
`ask-pane` ring-fence surface. P3 1.4.0 already makes later plans reuse these and name them in their
Constitution Check; P7 (fail closed), P8 and the existing AI and ring-fence rules already cover the
behaviour. They are feature contracts, not constitution text. The proposed
`no-read-of-assistant-configuration` dependency rule is a control for a person to add to the
human-owned `.dependency-cruiser.cjs`.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md`
  is left as it is, as in the no-change F-007, F-009, F-010, F-013, F-014, F-017, F-019 and F-050
  replannings.
- For the product owner (analysis M3, G3 condition 2): confirm F-036 as the carrier of the
  seven-year rule for AI query entries (DEC-F028-07). FR-012's link-opens part is carried to F-024
  (DEC-F028-06). OI-02 (security lead, DEC-F019-05) is still open.
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout", but it is there (a patch-level fix, for a person). The tasks template still says tests
  are "optional".

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.4.0 (current) | `973481983343` |
| `governance/packs/constitution/constitution.draft.md` | 1.4.0 (unchanged) | `973481983343` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/028-ask-in-plain-english/spec.md` | As merged (`187b121`) | `bd225cda44ea` |
| `specs/028-ask-in-plain-english/plan.md` | As merged | `4837be19cbd0` |
| `specs/028-ask-in-plain-english/tasks.md` | As merged | `df9e98f5f9e8` |
| `specs/028-ask-in-plain-english/analysis.md` | As merged | `15995aa6560b` |
| `specs/028-ask-in-plain-english/implementation-notes.md` | As merged | `63547ad38559` |
| `specs/028-ask-in-plain-english/review/pr-feedback-1.md` | As merged | `092f28469f64` |
| `specs/028-ask-in-plain-english/review/pr-feedback-2.md` | As merged | `c84b25dacf1b` |
| `specs/028-ask-in-plain-english/review/tasks-feedback-1.md` | As merged | `fbec72f207a7` |
| `specs/028-ask-in-plain-english/review/tasks-feedback-2.md` | As merged | `1d65c7a88f3a` |
| `specs/028-ask-in-plain-english/reviews/pr-review.md` | As merged | `20c41dd0b161` |
| `governance/packs/constitution/amendment-notes.md` (F-050 replanning, `3b34a47`) | As committed | see git `3b34a47` |

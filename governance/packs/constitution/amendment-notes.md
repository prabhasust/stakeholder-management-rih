# Constitution Amendment Notes: F-016 Replanning (Interaction history)

**Ready for review.** **Decision: no change. The constitution stays at 1.5.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `78ee5719561f…`, **Observed**).

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed

- `tasks.md`: **two Convergence phases** (Observed by reading the file).
  - Phase 15 (first pass): T041 to T061, 21 tasks.
  - Phase 16 (second pass): T062 to T072, 11 tasks. T069 (organisation timeline store calls,
    41 measured against 14 planned) is still open.
- `analysis.md`: no CRITICAL finding; "Constitution alignment" found one coverage gap, C1 (P7
  kept-reply cases), closed in `review/tasks-feedback-1.md` blocking 2.
- `review/pr-feedback-4.md` to `-6.md` and `reviews/pr-review.md` (pass 6, no blocking finding).
- `implementation-notes.md`, read by search for constitution references and the P21 round.

## Why the convergence tasks were needed, and lessons looked at

| Lesson | Tasks | Why not a constitution change |
|---|---|---|
| Hidden or removed interactions reachable on other surfaces: F-013's generic record doors served removed interactions and `sourceLink`; opinion fields read by source doors; drafts, removed items and hidden people not asserted on every surface; the canary phrase missing from the pack | T041, T042, T050, T051, T055 | P7 ("one access rule on every surface") and P10 (record doors run by the access probe) already require this. The text was not the gap; the first build missed surfaces. One new pattern is worth watching: a feature that adds a **state** to a record kind (here soft delete and archive) must check the merged shared doors that serve that kind (F-013's generic doors). First instance. **PROPOSAL** for the tech lead: the plan template's ring-fencing section lists merged shared doors that serve the feature's record kinds |
| Idempotency behaviour: a retried create after an unconfirmed first try made a second record; a repeat restore answered 400; one key replayed across Soft delete and Archive | T062, T064, T065 | The access half is P7 1.3.0 (kept-reply rule), and it held: the tasks review added the refused-repeat cases (C1). These three are correctness of BE-13 and API-08, which are baseline rules, not principles. No other feature's convergence had an idempotency task (searched `specs/*/tasks.md`, Observed). First instance |
| Screen states and messages: no-match text, failed choices with no retry, conflict with no Reload, false refusal messages, the record page not built on F-013's frame; then four design differences found in PR feedback 6 | T054, T056, T063, T067, T068; PR feedback 6 blocking | F-016 was planned and analysed under 1.4.0. P21 (1.5.0) was added on 8 Dec 2026 during F-016's code gate, and PR feedback 6 applied it: the four differences were fixed and 48 pictures taken. **The new principle worked**, so no change |
| Weak tests: always-true checks, catch-all handlers that count any error as "absent", one test giving the same check to two different cases | T051, T058, T070 | P10 already says a test never seen to fail is a gap, not a pass. A vacuous check cannot fail, so an honest first failing run catches it. As in the F-028 and W1 replannings, the gap is a **control**. **PROPOSAL (repeated):** E06 or a mutation step for security and pack-item tests |
| Code and contracts disagreed (`If-Match` on restore; required `choices`) | T071 | P5 covers it; caught by convergence. One instance |
| A temporary debug test and its output left in the tree | T060 | P2 and NFR-003 cover it. One instance |
| Organisation timeline makes 41 store calls against 14 planned | T069 (open) | P12 covers it. Long speed runs are deferred to the end-to-end pass under the owner's rule (WVR-PERF-01). Not a principle matter |
| Cross-feature finding: F-050's card view always sends a null last contact | PR feedback 6 "Decided" | Raised as a change request on F-050, as P3 1.4.0 requires. The rule worked |

## Decisions every later feature must follow

F-016 adds the timeline building block (Story 8), the interaction record kind with drafts,
soft delete and archive, the confirm rule, the Canberra-time date rule (FR-028) and interaction
types and topics as settings. P3 1.4.0 already makes later plans reuse these and name them in
their Constitution Check, and P16 already makes types and topics settings. They are feature
contracts, not constitution text.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`.
  `G1-pack.md` is left as it is, as in the no-change F-007 to F-050 and F-028 replannings.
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
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/016-interaction-history/spec.md` | As merged (`9a1d42d`) | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` | As merged | `5e1481453895` |
| `specs/016-interaction-history/tasks.md` | As merged | `064602a4f285` |
| `specs/016-interaction-history/analysis.md` | As merged | `a960ff589e4e` |
| `specs/016-interaction-history/implementation-notes.md` | As merged | `839f3481a1f2` |
| `specs/016-interaction-history/review/tasks-feedback-1.md` | As merged | `e8494f05bad7` |
| `specs/016-interaction-history/review/pr-feedback-1.md` | As merged | `2f1799a0ef8e` |
| `specs/016-interaction-history/review/pr-feedback-5.md` | As merged | `f0533407207f` |
| `specs/016-interaction-history/review/pr-feedback-6.md` | As merged | `34eaff4ab184` |
| `specs/016-interaction-history/reviews/pr-review.md` | Pass 6, as merged | `771b60176c76` |
| `governance/packs/constitution/amendment-notes.md` (F-028 replanning, `c5b2c44`) | As committed | see git `c5b2c44` |

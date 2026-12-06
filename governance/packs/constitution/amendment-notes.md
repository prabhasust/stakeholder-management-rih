# Constitution Amendment Notes: F-019 Replanning (Assistant connector and AI controls)

**Ready for review.** **Decision: no change. The constitution stays at 1.4.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `973481983343…`, **Observed**).

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed

- `tasks.md`: **two Convergence phases** (Observed: grep of `^## `). Phase 11 holds T040 (CRITICAL:
  CR-F019-05 for edits outside F-019's folder that no CR named), T041 (carried requirements need a
  named carrier and gate) and T042 (four `CON11_*` settings read by code but not in the data model
  or connector specification). Phase 12 holds T043 (the sandbox on-behalf-of token source is not
  built) and T044 (a test for the "no assistant token" path).
- `review/convergence-feedback-1.md` (Decision CF1, pack version), `review/pr-feedback-1.md` to
  `pr-feedback-5.md` (code gate decisions 1 to 5), `implementation-notes.md` §5, §6, §13 and §14,
  and `reviews/pr-review.md` (pass 7: 0 blocking).

## Why the convergence tasks were needed, and lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| Edits to other features' files (F-006 contracts and unions, F-048 plant schema, F-003/F-013 tests, start-system files) with no CR naming them; caught only at convergence as a CRITICAL task | T040; notes §5 "Edits outside F-019's folder", §6 T040 check | P3 1.4.0 and Article 8 rule 2 already require a CR on the owning feature's artifact, and T040 mapped every file to a CR before G5. This is the **fourth feature running** (F-009, F-013, F-014, F-019) where review, not a control, caught it; the F-014 replanning already concluded that more wording would not stop it. The gap is a missing control, which Article 2 rule 5 already says to name rather than claim. **PROPOSAL (repeated from F-013 and F-014, now escalated):** a person adds an E06 or CI check that lists every changed file outside the feature's own paths and fails unless a CR row names it. The T040 `git diff --stat` command with its exclusions is a working starting point |
| Pack-version collision: F-019's own bump (DEC-F019-01) was reverted (CF1), then re-assigned 2.8.0 at merge, forcing new seed reviews (GEN-014, GEN-009-R4) | Convergence feedback 1; PR feedback 1 item 3, PR feedback 2 | Merge order decides the version (rule D4, DEC-F017-14) and the builder stopped correctly. **Third feature running** (F-014, F-017, F-019). Still a process cost of seed review, not a product principle. **PROPOSAL** (repeated from F-017) for the roadmap and synthetic-data owner: one coordinator step assigns the pack version at merge, and a version-only seed change reuses its earlier review |
| Sandbox on-behalf-of token source not built; in sandbox the ask route answers 503 | T043; notes §5 T038 check item 2 | P6 and P18 hold: simulated mode works, sandbox fails closed, and a person runs sandbox. F-005, F-006 and F-019 each record the same "not built" gap, so this is a **missing roadmap carrier**, not a rule gap. **PROPOSAL** for the architect and roadmap owner: name the feature that builds the product-wide sandbox token source (T043's `[NEEDS CLARIFICATION]`) |
| Four `CON11_*` settings read by code but absent from the plan documents | T042 | Article 2 rule 2 and P5 already cover undocumented names; T042 added them and a test that fails on any unlisted setting. One instance |
| Carried requirements had no machine-checked carrier | T041 | P1 already requires traceability; T041 reuses F-013's carried-requirements test pattern, which P3's reuse rule already asks later features to adopt |
| Register probe test failed after the merge (assistant door not passed); treated as a possible leak | PR feedback 3 and 4; notes §13 | Cause (b), a test-setup defect: an older F-014 test did not pass `--assistant-door`. P7 fail-closed worked as written (a run without the plan is `incomplete`), and P10's probe rule was met by F-019's own door. Not a rule gap |
| Offline wrappers failed (1 MiB capture buffer; 620 s over a 600 s limit) | PR feedback 5; notes §14 | Test-harness sizing, fixed without raising a limit or loosening an assertion. P10 held. `records-offline` headroom (PR review W1) is a test-infrastructure item for a person |
| Document sources in the AI query log as uuid v5 of `<driveId>:<itemId>` | PR feedback 1 item 1 | A data rule later AI features (F-020, F-028 to F-030, F-034, F-036) must reuse, but P3 1.4.0's reuse rule ("a shared rule … reuses it") already binds them. The decision record belongs in `governance/decisions/` (PROPOSAL row already handed to the product owner). Not constitution text |

## Decisions every later feature must follow

F-019 adds shared pieces: the CON-11 assistant connector and mock (port 3447), the ask route and
AI control routes, the assistant door in the access probe (`--assistant-door`), the uuid v5
document id in the AI query entry, the source checks SCK-01 to SCK-07, and the
`assistant-offline` wrapper. P3 1.4.0 already requires later plans to reuse them and name them in
their Constitution Check; P7 and P8 already cover the AI surface; P10's "served when started" rule
already covers the new mock and routes. They are feature artifacts, not principles.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md`
  is left as it is, as in the no-change F-007, F-009, F-010, F-013, F-014 and F-017 replannings.
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout", but it is there (a patch-level fix, for a person). The tasks template still says tests
  are "optional".

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.4.0 (current) | `973481983343` |
| `governance/packs/constitution/constitution.draft.md` | 1.4.0 (unchanged) | `973481983343` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/019-assistant-connector-and-ai/plan.md` | As merged (`78a8084`) | `725d56f7d3f8` |
| `specs/019-assistant-connector-and-ai/tasks.md` | As merged | `2ba63a3ec064` |
| `specs/019-assistant-connector-and-ai/analysis.md` | As merged | `d33feedeab6d` |
| `specs/019-assistant-connector-and-ai/implementation-notes.md` | As merged | `9a7fa9538d78` |
| `specs/019-assistant-connector-and-ai/review/convergence-feedback-1.md` | As merged | `204fb8f98cb7` |
| `specs/019-assistant-connector-and-ai/review/pr-feedback-1.md` | As merged | `2b9e00d8791f` |
| `specs/019-assistant-connector-and-ai/review/pr-feedback-3.md` | As merged | `fcdaebe941df` |
| `specs/019-assistant-connector-and-ai/review/pr-feedback-5.md` | As merged | `3128a71186f9` |
| `specs/019-assistant-connector-and-ai/reviews/pr-review.md` | Pass 7, as merged | `07297dce5e34` |
| `governance/packs/constitution/amendment-notes.md` (F-014 replanning, `39d12bb`) | As committed | see git `39d12bb` |

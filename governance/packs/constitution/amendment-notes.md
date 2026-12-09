# Constitution Amendment Notes: F-018 Replanning (Capture)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**). The draft is left exactly as it was, as
`prompts/replan.md` asks when nothing qualifies.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- `tasks.md`: two Convergence phases. Phase 14 (T083 to T086) and Phase 15 (T087), all ticked.
- `reviews/pr-review.md` (pass 1, 1 blocking: the first-load budget).
- `implementation-notes.md` (failing runs first, planted faults, continuation runs 1 to 3, the
  coordinator's budget decision CR-F018-08 and ADR-F018-07) and `analysis.md` "Constitution
  alignment" (built against 1.5.0; H4 kept-reply finding resolved before build).
- Earlier implementation notes of F-014, F-023, F-028 and F-050, to count earlier first-load
  budget breaches.

## Lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| First load 565 bytes over F-010's budget (NFR-PERF-02); owner raised it to 180,000 bytes | T087; pr-review blocking 1; notes "Coordinator, 9 Dec about 18:20" | Recurring (F-023 472 bytes, F-028 184 bytes, F-050 over budget, now F-018). Each time `bundle-size.test.ts` failed before merge, so P12 and its control **did prevent** a breach reaching `main`. The raise is an NFR threshold change by the owner with an ADR and a G3 change request, the route Part A already requires; it does not loosen a MUST in the constitution. **PROPOSAL** (for a person, not constitution text): a screen feature's plan states its first-load bytes and what it loads on demand, so the budget is met at G3, not found at convergence |
| Spectral and gitleaks are refused to the agent; a person ran them | T083, T085 | Tool policy by design (Article 5). Same as earlier features |
| Base merge and pack version (2.13.0 in plan, 2.15.0 set) | T084; pr-review "Assumed defaults" | Coordination of a branch base, settled under DLG-001. Not a rule gap |
| `start-command` and `tls-web-dev-server` failed only on port contention | T086 | Environment, covered by DEC-TEST-LOAD-01 and the whole-suite waiver. Passed alone |
| Kept replies on five Idempotency-Key doors | analysis H4; tasks.md rules | P7 kept-reply rule (1.3.0) caught it at analysis, before build. **The rule worked** |
| Pictures in the previous theme until the F-052 merge; retaken on the merged base | notes "The pictures are in the previous theme"; commit `dd6f2ebb6` | P21 applied at the code gate. Same as the F-052 proposal ("retake all pictures after the last base merge"), still a task-level control |
| Contract replies checked with Ajv; planted faults seen to fail | notes "Replies checked against the contract"; planted faults T075, scenarios | P10 test first (1.1.1) kept. **The rule worked** |

## Decisions every later feature must follow

F-018's decisions (problem kind `source_throttled`, Teams nested sign-in, calendar matching
switched off, capture inbox on `srih_captureitem`) are feature contracts and ADRs. Later features
reuse them through P3's existing reuse rule; none needs constitution text.

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md`
  is left as it is, as in the earlier no-change replannings (F-007 to F-028, F-050, F-052).
- Follow-ups for a person, not this file: OI-03 (`features.yml` does not list F-007 in F-018's
  `depends_on`) is for the roadmap replanning. The first-load budget PROPOSAL above.
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout" (a patch-level fix, for a person).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/018-capture/spec.md` | As merged (`6c4405024`) | `b7c507508356` |
| `specs/018-capture/plan.md` | As merged | `425959970eeb` |
| `specs/018-capture/tasks.md` | As merged | `69cfca60d93c` |
| `specs/018-capture/analysis.md` | As merged | `c1b9904a1677` |
| `specs/018-capture/implementation-notes.md` | As merged | `1cf32f83b30f` |
| `specs/018-capture/reviews/pr-review.md` | Pass 1, as merged | `93381da5e56d` |
| `specs/018-capture/review/tasks-feedback-1.md` | As merged | `74265899f9a9` |

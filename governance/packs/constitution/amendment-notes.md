# Constitution Amendment Notes: F-041 Replanning (SaaS product connector)

**Ready for review.** **Decision: one MINOR amendment, 1.5.0 → 1.6.0.** P10 gains an
answer-key rule. No other principle changes and nothing is loosened.
`.specify/memory/constitution.md` was not edited.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- `specs/041-saas-product-connector/tasks.md`: **one Convergence phase** (Phase 10, T050 to
  T057, all ticked), plus T045 (pack version) finished in the convergence rounds.
- `review/convergence-feedback-1.md` (not converged; T050 to T057 and T045) and
  `review/convergence-feedback-2.md` (finish T045; owner decision on "record store down").
- `reviews/pr-review.md`: 0 blocking; R-01 to R-09 worth fixing or advisory.
- Earlier replanning notes for F-050, F-051 and F-023 (git history of this file), to count
  earlier instances of each lesson.

## Why the convergence tasks were needed, and lessons looked at

| Lesson | Tasks or finding | Outcome |
|---|---|---|
| The outbound filter read ring-fenced scopes from the seed file, not from the running hub's current settings | T050 (Critical) | **No change.** P7 already says every request is decided against the current access settings. Convergence feedback 1 cited P7 by name and the fix was built test first. **The rule worked.** First instance of "seed file in place of settings" |
| The settings reader for limits and the webhook window was used only by tests; the started system ignored the `CON23_*` and `SAAS_WEBHOOK_*` variables | T054 | **No change.** P10's served-when-started rule (1.4.0) covers it ("a part that works only when a test wires it by hand is a gap"), and convergence applied it. Third convergence gap of this kind (F-007, F-006, F-041), but the principle exists and caught it. PROPOSAL (repeated): the tasks template asks for one start-path test per new setting |
| Retry, breaker and jitter rules differed from FR-013 and data-model §7 | T051, T052, T057 | **No change.** Feature correctness against the feature's own approved text. CON-23 kept its own mapping and F-002's shared mapping was not changed, which is P3 working |
| Webhook door address: FR-009 and F-043's guard disagreed | T053; PR review R-05 | **No change.** A one-feature conflict decided by a person (convergence feedback 1 item 4). Spec and plan text are to be corrected by a person (R-05) |
| Answer-key not used: only T-WH-06 read its expected result from the key; T-DCF-01 used a made-up record; the others were compared with the generator's own rules | PR review R-04 | **Amend P10.** See below |
| Send can end `not_sent` after the product stored it; run book suggests a new key | PR review R-01 | **No change.** Same family as the retried-create lesson in F-016 and F-023 (baseline BE-13, API-08). Nothing is sent in this build. The F-023 PROPOSAL for one shared retry-safe module stands |
| `bad_data` closes deliveries as `rejected` with no alert | PR review R-02 | **No change.** P11 (clear failure) and data-model §5.4 already say this. One feature |
| Unknown source class could pass as general | PR review R-08 | **No change.** P7's fail-closed rule (1.2.0) already requires `restricted`. Advisory; no real source reader exists yet |
| Commits not one per task | PR review R-09 | **No change.** AGENTS.md rule; a process control, not constitution text |

## The amendment: why it is earned now

**Recurring failure the principles did not prevent (replan.md rule a).**

| Feature | Instance | What the replanning did |
|---|---|---|
| F-050 | Lessons F-1, F-2: typed-in expected values | Proposal: lint or review rule |
| F-051 | Convergence T044: typed-in values in Home and header tests | Proposal repeated; "more wording would not prevent it" |
| F-023 | Convergence T093, T094: only part of the answer key compared | Proposal stronger; "if a person prefers a principle, the earned place is a P10 sentence" |
| F-041 | PR review R-04: one test of about 30 key entries read the key | **This amendment** |

Three replannings in a row chose a control over wording. No control was put in place, and the gap
came back a fourth time. The rule lives in the baseline (SYN-KEY-06) and in each feature's own
requirements, but no principle names it, so no G3 Constitution Check or E06 review asks for it.
Putting it in P10 makes it a named check at G4 (tasks name the answer-key cases) and G5 (E06
evidence). The sentence is the one F-023's notes proposed, with the "count what ran, fail on 0"
pattern that F-023 T093 and T094 used.

**Text added to P10** (after the served-when-started sentences):

> A test that checks seeded records takes its expected results from the answer key, not from
> values typed into the test, a made-up record or the generator's own rules. It counts the
> answer-key cases it ran and fails when that count is zero.

Sources added to P10: SYN-KEY-06, and the four instances above. Version 1.6.0 (MINOR: a
materially new rule, Part C rule 2). Nothing is removed or loosened.

## Decisions every later feature must follow

F-041 adds the generic SaaS slice and connector (ADR-F041-01), the signed webhook entry point in
the backend-for-frontend (ADR-F041-02), the SaaS domain ports on F-012's jobs (ADR-F041-03) and
the `sys-017` seed (ADR-F041-04). P3's reuse rule (1.4.0) already makes later plans reuse these
and name them in their Constitution Check. They are feature contracts, not constitution text.

## Outcome

- Draft amended: sync report, version line, P10, one amendment-log row, two source rows.
- `G1-pack.md` refreshed for this round.
- Proposals for a person (none is in the draft):
  - tasks template: an answer-key test task "counts what ran and fails on 0" (supports the new
    rule);
  - E06 test-first control (repeated);
  - one shared retry-safe create module (repeated; F-041 R-01 is a further instance);
  - a start-path test per new setting variable (T054).
- Still open from earlier rounds: Part C rule 6 says the roadmap "is not present in this
  checkout" (a patch fix); the tasks template still says tests are "optional".
- F-041 follow-ups R-01 to R-08 are for the feature owner. Merged features are not re-opened.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/replan.md` | Unversioned | see G1 pack |
| `.specify/memory/constitution.md` | 1.5.0 (current) | see G1 pack |
| `specs/041-saas-product-connector/tasks.md` | As merged in `2cb7781` | see G1 pack |
| `specs/041-saas-product-connector/review/convergence-feedback-1.md`, `-2.md` | As merged in `2cb7781` | not hashed |
| `specs/041-saas-product-connector/reviews/pr-review.md` | As merged in `2cb7781` | not hashed |
| `governance/baseline/synthetic-data-spec.md` (SYN-KEY-06) | v1.3 | `dcb73641ab2f` |
| Earlier notes in this file | git `3b34a47`, `73f5d8a`, `69cd7d7` | see git |

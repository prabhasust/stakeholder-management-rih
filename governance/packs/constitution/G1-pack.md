**Ready for review.** This is a G1 pack for the F-041 replanning. It proposes **one MINOR
amendment**, 1.5.0 → 1.6.0: P10 gains an answer-key rule. It does not approve anything.

# G1 pack: constitution replanning after F-041, prepared by an agent for human review

## 1. What you are approving

This is a project-level replanning stage on branch `sdd/R-F-041`. There is no active feature.

| Artifact | Version | SHA-256 |
|---|---:|---|
| `governance/packs/constitution/constitution.draft.md` (proposed) | 1.6.0 | `b181f3125d7d31bd2d401c35a749de0970a9768c019111385883f3fa1b0a0ba9` |
| `.specify/memory/constitution.md` (current, not edited) | 1.5.0 | `78ee5719561fdefa4810e53fa85b490d8d89a66a47ac95688dc1f59de2a594bf` |
| `governance/packs/constitution/amendment-notes.md` | F-041 replanning | `68a45fb3c3dcfac71fc812c9f25c1fa8e77869f5bdaf1b1d75f54af1db995d07` |

## 2. Summary in five lines

- **P10 amended:** a test that checks seeded records takes its expected results from the answer
  key, not from typed-in values, a made-up record or the generator's own rules. It counts the
  answer-key cases it ran and fails on zero.
- **Why:** this is the fourth feature in a row with this gap: F-050 (F-1, F-2), F-051 (T044),
  F-023 (T093, T094) and F-041 (PR review R-04, where one test of about 30 key entries read the
  key). Three replannings chose a control over wording; no control was put in place.
- **Not amended:** T050 (P7, current settings) and T054 (P10, served when started) were caught by
  principles that already exist. T051, T052, T053 and T057 were one-feature correctness issues.
- **Nothing is loosened.** No other principle text changes.
- **Baseline already requires it** (SYN-KEY-06). The amendment makes it a named Constitution
  Check and E06 item.

## 3. Trace coverage

Only P10 changes. Every other principle keeps the sources and checks it has in 1.5.0.

| Principle | Source | How it is checked |
|---|---|---|
| P10 Test first, with synthetic data (amended) | AGENTS.md, NFR-SEC-D07, NFR-INT-07, NFR-INT-09, NFR-INT-10, **SYN-KEY-06**; F-050 F-1/F-2, F-051 T044, F-023 T093/T094, F-041 R-04 | G4: tasks name the answer-key cases. E06/G5 (reviewer): tests read the key and count what ran. CI: GTE-TEST-01 runs the tests. **Review-only for the key rule:** the gate catalogue has no control that detects typed-in expected values |
| P1 to P9, P11 to P21; Articles 1 to 9 | Unchanged from 1.5.0 | Unchanged from 1.5.0 |

## 4. Review results

**Observed checks (this session)**
- `python3 governance/scripts/check_gate.py --gate G0` printed `GATE CHECK PASSED` (waiver
  WVR-001 in force until 2027-03-31).
- Before editing, `diff -q` showed the live constitution and the draft were identical.
- `.specify/extensions.yml` has no `before_constitution` or `after_constitution` hook.
- A grep of the draft for the template placeholder tokens found none.

| G1 checklist item | Result |
|---|---|
| E00 constitution review has no Critical findings | Not run. An independent reviewer should run E00 on the draft |
| Amendment procedure followed (Part C) | Yes. MINOR bump, dated 2026-12-08, one log row, affected features and gates named |
| No MUST loosened | Yes. The rule only adds a requirement |
| Security lead consulted | Not required by Part C rule 1 (no guardrail, tool or approval change) |
| Approval record created | Not run. This is a human action |

Build, test, lint, type-check, scan, residency and Graph-scope checks do not apply to a
documentation-only stage, and none were run.

## 5. Assumptions and open questions

- **Needs human decision:** accept or reject the P10 rule. If you reject it, copy
  `.specify/memory/constitution.md` over the draft; "no change" at 1.5.0 then stands, and the
  gate can auto-approve.
- **ASSUMPTION:** "a test that checks seeded records" means a test whose input comes from the
  synthetic pack. Unit tests on hand-built inputs (no seed) are not covered.
- **PROPOSAL:** the tasks template asks each answer-key test task to count what ran and fail on 0;
  E06 checks it.
- **Still open:** Part C rule 6 says the roadmap is "not present in this checkout" (a patch fix);
  the tasks template still says tests are "optional". F-041 follow-ups R-01 to R-08 are for the
  feature owner.

## 6. Changes since last approval

The last approved version is 1.5.0, identical to the draft before this round. This round changed:
- `constitution.draft.md`: the sync report, the version line, P10, one log row and two source
  rows;
- `amendment-notes.md`;
- this pack.

## 7. Agent self-check

- Did not edit `.specify/memory/constitution.md`, any `specs/` folder, any template or any
  human-owned file.
- Followed `prompts/replan.md`.
- Skipped Spec Kit's template propagation, because governance step 3 allows it only on a
  person's request.
- No stop events. No injection-suspect content.

## 8. Recommendation

**Recommendation only:** accept 1.6.0. Three replannings deferred this lesson to a control that
was never built, and it recurred. The rule asks for evidence the baseline already requires.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (proposed) | `b181f3125d7d` |
| `.specify/memory/constitution.md` | 1.5.0 (current) | `78ee5719561f` |
| `governance/packs/constitution/amendment-notes.md` | F-041 replanning | `68a45fb3c3dc` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/041-saas-product-connector/tasks.md` | As merged | `59f4d01f66af` |
| `specs/041-saas-product-connector/reviews/pr-review.md` | As merged | `af3a338a6483` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not re-hashed |

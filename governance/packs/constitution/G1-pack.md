**Ready for review.** This is a G1 pack for the wave W1 replanning. It proposes **two MINOR
amendments**, 1.3.0 → 1.4.0: a P3 reuse rule and a P10 served-when-started rule. It does not
approve anything.

# G1 pack: constitution replanning at the end of wave W1, prepared by an agent for human review

## 1. What you are approving

This is a project-level replanning stage on branch `sdd/R-W1`. There is no active feature.

| Artifact | Version | SHA-256 |
|---|---:|---|
| `governance/packs/constitution/constitution.draft.md` (proposed) | 1.4.0 | `9734819833431bf4dd0ccedbd1e9682bdc9e34eb15439c78b6fb79377a87d066` |
| `.specify/memory/constitution.md` (current, not edited) | 1.3.0 | `f2aec5bc14b1d98bd59af6cb83a29060aa3cf7f0d6a0818ce0343beb78c3d3aa` |
| `governance/packs/constitution/amendment-notes.md` | W1 replanning | `b1beba9303cd5fd975de86942a07d35fdfcf03a9bc0af810fb797ad448b476fe` |
| `docs/roadmap.md` (W2 handoff added, proposed items only) | W1 replanning | `01e05818b523565c940e13595484b70b464f0447f9aec3da6de5f3c7e9d2e8a4` |

## 2. Summary in five lines

- Wave W1 is closed. All 13 W1 features in `features.yml` are merged; F-009 moved to W2.
- **P10 amendment:** a new route, door, job or mock counts as built only when the started system
  serves it and a test reaches it through the start path. This gap reached convergence in F-007
  (T098) and F-006 (T120).
- **P3 amendment:** each shared concept has one definition, reused from merged features. Four
  duplicates appeared across F-006, F-008, F-010 and F-012: the role mapping, the door value, rule
  id RS-14 and the fail-closed default.
- Other recurring lessons (test-first gaps, checks not run, cross-feature contract edits, glossary
  backlog) are already covered by existing rules. They need tooling or controls, so they go to
  the roadmap's "Handoff to W2" and not into the constitution.
- The two amendments are separate edits, and each can be accepted alone.

## 3. Trace coverage

Only P3 and P10 change. Every other principle keeps the sources and checks it has in 1.3.0.

| Principle | Source | How it is checked |
|---|---|---|
| P3 The simplest approved solution (amended) | BI-20, NFR-MNT-02; reuse rule from W1 replanning (F-006 notes: door value, RS-14 / CR-F006-02, hub-roles; F-008 and F-012 fail-closed, 1.2.0 log) | Plan review and E06 (reviewer); each plan's Constitution Check names what it reused. No catalogue control, so this is review-only |
| P10 Test first (amended) | AGENTS.md, NFR-SEC-D07, NFR-INT-07, NFR-INT-09, NFR-INT-10; served-when-started rule from F-007 T098 and F-006 T120 | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 (CI and reviewer); E06 reviews the start-path evidence. **Review-only until** a shared start-path test helper exists (W2 prerequisite) |
| P1, P2, P4 to P9, P11 to P20; Articles 1 to 9 | Unchanged from 1.3.0 | Unchanged from 1.3.0 |

## 4. Review results

**Observed checks (this session)**
- `python3 governance/scripts/check_gate.py --gate G0`: `GATE CHECK PASSED` (waiver WVR-001 in
  force until 2027-03-31).
- `diff` of the live constitution against the draft before editing: identical.
- A grep of every `## Phase N: Convergence` section in `specs/0*/tasks.md` gave the evidence table
  in `amendment-notes.md`.
- No `[ALL_CAPS]` placeholder tokens are left in the draft (grep count 0).
- `git diff --stat`: three files changed (draft, amendment notes, roadmap), plus this pack.

| G1 checklist item | Result |
|---|---|
| E00 constitution review has no Critical findings | Not run. An independent reviewer should run E00 on the draft |
| Amendment procedure followed (Part C) | Yes: MINOR bump, dated 2026-12-04, two log rows, affected features and gates named |
| No MUST loosened | Yes. Both amendments only add restrictions |
| Security lead consulted | Not required by Part C rule 1 (no guardrail, tool or approval change); approvers may consult anyway |
| Approval record created | Not run. This is a human action |

Build, test, lint, type-check, scan, residency and Graph-scope checks do not apply to a
documentation-only stage, and none were run.

## 5. Assumptions and open questions

- **Needs human decision:** Accept P10, P3, both or neither. If you reject one, delete its
  sentence block and its log row, and set the version to match.
- **Needs human confirmation:** F-008's `handoff.md` says T098, T099, T102 and T112 were not built
  because start-local mounts no mocks. `tasks.md` ticks all four. The code now mounts the three
  mocks through F-043's local environment (`mocks/scenario-engine/local-environment.ts:66-68`,
  started by `scripts/start-local.ts:18`; **Inferred**), so `handoff.md` looks stale. It is not
  counted as evidence for P10.
- **ASSUMPTION:** The P3 rule "look for an existing definition in the merged features" is read at
  plan stage. It does not require any search tool beyond reading `specs/` and the code.
- **PROPOSAL:** The tasks template adds one "served when started" test task per new route or
  door, and drops "tests are optional" (pending since 1.1.0).
- **Patch for a person:** Part C rule 6 says the roadmap is "not present in this checkout". It is
  now present; this round did not change that wording.
- The W2 foundation prerequisites and carried debt are in `docs/roadmap.md` → "Handoff to W2".
  Everything there is marked `(proposed)`. `features.yml` was not edited.

## 6. Changes since last approval

The last approved version is 1.3.0 (after F-006, identical to the draft before this round). This
round changed `constitution.draft.md` (P3, P10, version, header, two log rows, three source rows),
`amendment-notes.md`, `docs/roadmap.md` (F-009 annotation, F-012 replay annotation, new "Handoff
to W2" section) and this pack.

## 7. Agent self-check

- Did not edit `.specify/memory/constitution.md`, `features.yml`, any `specs/` folder, any
  template or any human-owned file.
- Followed `prompts/wave-replan.md`, `prompts/replan.md` and `prompts/roadmap.md` (UPDATE mode:
  no item deleted or reordered).
- Skipped Spec Kit's template propagation (governance step 3: only on a person's request).
- Extension hooks: `.specify/extensions.yml` has no `before_constitution` or
  `after_constitution` hook.
- No stop events. No injection-suspect content.

## 8. Recommendation

**Recommendation only:** Accept 1.4.0. Both rules are cheap to follow and address gaps that each
cost a convergence round. If you reject both, copy `.specify/memory/constitution.md` over the
draft to reset it to 1.3.0, and "no change" stands. The roadmap handoff is independent of this
decision.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `governance/packs/constitution/constitution.draft.md` | 1.4.0 (proposed) | `973481983343` |
| `.specify/memory/constitution.md` | 1.3.0 (current) | `f2aec5bc14b1` |
| `prompts/wave-replan.md` | Unversioned | `82adfcb0f88b` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `prompts/roadmap.md` | Unversioned | `6b0fbeb9cb1a` |
| `docs/roadmap.md` | After this round | `01e05818b523` |
| `specs/006-access-model/implementation-notes.md` | As merged | `8528a64a8334` |
| `specs/006-access-model/tasks.md` | As merged | `54690420476a` |
| `specs/007-document-store-connector/tasks.md` | As merged | `610b6a5f47ed` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not re-hashed |

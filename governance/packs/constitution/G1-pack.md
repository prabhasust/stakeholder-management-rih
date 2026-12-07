**Ready for review.** This is a G1 pack for the F-051 replanning. It proposes **one MINOR
amendment**, 1.4.0 → 1.5.0: a new principle, P21 ("A screen is built when it is seen"). It does
not approve anything.

# G1 pack: constitution replanning after F-051, prepared by an agent for human review

## 1. What you are approving

This is a project-level replanning stage on branch `sdd/R-F-051`. There is no active feature.

| Artifact | Version | SHA-256 |
|---|---:|---|
| `governance/packs/constitution/constitution.draft.md` (proposed) | 1.5.0 | `78ee5719561fdefa4810e53fa85b490d8d89a66a47ac95688dc1f59de2a594bf` |
| `.specify/memory/constitution.md` (current, not edited) | 1.4.0 | `9734819833431bf4dd0ccedbd1e9682bdc9e34eb15439c78b6fb79377a87d066` |
| `governance/packs/constitution/amendment-notes.md` | F-051 replanning | `a9eecc2d2bf5f3c887765ca1a375464e72d6662344c97bc036f1d8dad25a7b55` |

## 2. Summary in five lines

- **P21 added:** a screen that a feature adds or changes follows the accepted design reference. It
  is built only when pictures of the started system were compared with that reference, and each
  difference was fixed or recorded.
- **Why:** in F-050 and F-051 the tests passed while the screens differed from the design. The
  differences were found only from pictures: F-051 convergence T041 to T043 and T045, the
  phase-1 coordinator review, PR feedback 1 item 5 and PR feedback 3 item 3.
- **Also in P21:** a screen check is not moved to another size, theme or state to make it pass.
  This is the approver's F-051 decision against the 1440 px move, put in writing.
- **Nothing is loosened.** No existing principle text changes.
- **Not added:** other lessons (tests after code, typed-in test values, pack-version collisions,
  cross-feature edits) need controls, not wording. They stay as PROPOSALs (see
  `amendment-notes.md`).

## 3. Trace coverage

Only P21 is new. Every other principle keeps the sources and checks it has in 1.4.0.

| Principle | Source | How it is checked |
|---|---|---|
| P21 A screen is built when it is seen (new) | NFR-UX-01; F-051 FR-064, FR-065; `design/design-system.md` v2; F-050 PR feedback 1; F-051 T041 to T043, T045, coordinator phase-1 review, PR feedback 1 item 5, PR feedback 3 item 3 | Plan review: the Constitution Check lists screens, viewports, themes and states. E06/G5 (reviewer): the pictures and the side-by-side comparison. **Review-only**: the gate catalogue has no design-conformance control |
| P1 to P20; Articles 1 to 9 | Unchanged from 1.4.0 | Unchanged from 1.4.0 |

## 4. Review results

**Observed checks (this session)**
- `python3 governance/scripts/check_gate.py --gate G0` printed `GATE CHECK PASSED` (waiver
  WVR-001 in force until 2027-03-31).
- Before editing, `diff -q` showed the live constitution and the draft were identical.
- `.specify/extensions.yml` has no `before_constitution` or `after_constitution` hook.
- A grep of the draft for `[ALL_CAPS]` placeholder tokens found no matches.
- `git diff --stat` showed two files changed (the draft and the amendment notes), plus this pack.

| G1 checklist item | Result |
|---|---|
| E00 constitution review has no Critical findings | Not run. An independent reviewer should run E00 on the draft |
| Amendment procedure followed (Part C) | Yes. MINOR bump, dated 2026-12-08, one log row, affected features and gates named |
| No MUST loosened | Yes. P21 only adds restrictions |
| Security lead consulted | Not required by Part C rule 1 (no guardrail, tool or approval change) |
| Approval record created | Not run. This is a human action |

Build, test, lint, type-check, scan, residency and Graph-scope checks do not apply to a
documentation-only stage, and none were run.

## 5. Assumptions and open questions

- **Needs human decision:** accept or reject P21. If you reject it, copy
  `.specify/memory/constitution.md` over the draft; "no change" at 1.4.0 then stands.
- **Needs input (product owner):** `design/design-system.md` still says "version 2, a draft for the
  product owner's acceptance". P21 cites "the design reference the product owner has accepted
  (today `design/design-system.md`)". Confirm that version 2 is accepted. The first screen was
  accepted on 7 Dec 2026 (`review/owner-acceptance.md`) and F-051 is merged. Update the file's
  status line.
- **ASSUMPTION:** "someone compared each picture" can be the implementer, the coordinator or the
  owner. P21 does not require the product owner to view every screen in the browser.
- **PROPOSAL:**
  - the tasks template adds a "pictures compared with the design reference" task for each
    changed screen;
  - a G5 rule fails a feature that changes a screen and has no side-by-side file.
- **Still open:**
  - Part C rule 6 says the roadmap is "not present in this checkout" (a patch fix for a person);
  - the tasks template still says tests are "optional".

## 6. Changes since last approval

The last approved version is 1.4.0, identical to the draft before this round. This round changed:
- `constitution.draft.md`: the sync report, the version line, P21, one log row and five source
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

**Recommendation only:** accept 1.5.0. The rule asks for evidence that F-051 already had to
produce by amendment, and it would have saved at least two review rounds in each of F-050 and
F-051.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `governance/packs/constitution/constitution.draft.md` | 1.5.0 (proposed) | `78ee5719561f` |
| `.specify/memory/constitution.md` | 1.4.0 (current) | `973481983343` |
| `governance/packs/constitution/amendment-notes.md` | F-051 replanning | `a9eecc2d2bf5` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `design/design-system.md` | Version 2 | `36081df7bf72` |
| `specs/051-design-system-families-for/tasks.md` | As merged | `436ae6b7ab1d` |
| `specs/051-design-system-families-for/implementation-notes.md` | As merged | `220177d1f26f` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not re-hashed |

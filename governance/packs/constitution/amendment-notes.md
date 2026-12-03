# Constitution Amendment Notes: F-010 Replanning

**Ready for review.** **Decision: no amendment.** The constitution stays at **1.2.0**.
`.specify/memory/constitution.md` and `constitution.draft.md` are byte-identical (SHA-256
`37cd950b5362…` for both, **Observed**), and neither was edited. With an unchanged text, the gate
can auto-approve (`prompts/replan.md` rule 1).

## Evidence reviewed

- `specs/010-web-app-shell/tasks.md`: 12 build phases and a **`## Phase 13: Convergence`** section
  (T108 to T112), all ticked (**Observed**)
- `review/convergence-feedback-1.md` and `-2.md`; `reviews/pr-review.md` (pass 1)
- `implementation-notes.md`: "P10 gaps" (lines 284–304), "Deviations and decisions made while
  building" (lines 306–345) and the fail-closed analysis for web modes (lines 16–43)
- `analysis.md` "Constitution alignment" (line 84): no MUST principle broken

## Why convergence was needed (the `Phase 13` question)

| Task | Cause | Kind of gap | Principle gap? |
|---|---|---|---|
| T108 | FR-012 "backend down at opening" clashed with F-004's sign-in message | Spec ambiguity across features; the PO decided F-004's message is acceptable | No. Resolved by the normal decision route |
| T109 | F-004's answer-key schema refused the board reader (`hub_user_active` + `not_allowed`) | Cross-feature contract; G02 raised, then an additive 1.1.0 change to F-004's schema | No. P5 and the change-request route worked as intended |
| T110 | Long display name cut off when focused | Accessibility defect (US5/AC5) | No. P13 already covers it, and the test caught it |
| T111 | Strip says "unknown" when web and backend modes disagree | An unrequested PROPOSAL; the PO accepted it | No. It is a feature-level fail-safe |
| T112 | `frame-ancestors` also on the dev server | Unrequested; the PO kept it for parity | No |

Convergence feedback 2 (T064, T069): non-simulated web modes could not sign in against the
mocks. The cause was correct fail-closed behaviour (`msal-client.ts` uses mock OIDC only in
`simulated` mode). The fix narrowed the tests. The app did not change. P18 and the 1.2.0
fail-closed rule in P7 already point that way.

None of these is the same kind of gap as one an earlier feature's convergence found.

## Tests against `prompts/replan.md`

| Reason to amend | Found in F-010? | Evidence |
|---|---|---|
| A recurring failure the principles did not prevent | P10 gaps again (sixth feature). Not amended; see below | `implementation-notes.md` lines 284–304 |
| A decision every later feature must follow | No new one. The candidates below are already covered or belong to a standard | See "Candidates" |
| A principle that proved wrong or unworkable | No | `analysis.md` line 84; no waiver was asked for |

## P10 (why it is not amended again)

- F-010 lists 15 rows of P10 gaps. Most are guard tests that cannot fail first, or end-to-end
  specs written after the H2 wait, once the code already existed. Each is reported as a gap
  with a reason, and no failing-first run is claimed for them. That is exactly what the 1.1.1
  wording asks for, and `analysis.md` C1 checked it at G4.
- The F-005 threshold is still not met ("amend only if the gap recurs after the controls are
  installed"). A grep of `governance/prompts`, `governance/scripts`, `governance/evals`,
  `governance/gates` and `.specify/templates` for "fail-first", "first failing run", "red run"
  and "assertion-level" still finds nothing (**Observed**). Changing the words again would not fix
  the work order.
- **Needs human decision (repeated from F-005 and F-008):** install the controls: (a) an E06
  reject rule, (b) a commit-order check, (c) tasks-template wording.
- **New observation (Inferred):** in F-010, some gaps came from the H2 human prerequisite. The e2e
  specs had to wait for a reviewed seed, so they could only be written after their code.
  **PROPOSAL:** the tasks template should put an e2e spec that depends on a human prerequisite
  *before* its code, with `test.fixme` or a skipped status, so it can be seen to fail once the
  prerequisite lands. This is a template change (human-owned), not a principle.

## Candidates looked at and not amended

1. **Fail closed on the environment mode** (a non-simulated web app never signs in against the
   mocks; the strip says "unknown" when the modes disagree). These are feature behaviours under
   NFR-INT-02/05 and P18, and P7 1.2.0 already sets fail-closed as the default stance.
   **PROPOSAL:** the architect records the web-mode rule in the connector or frontend standard.
2. **Cross-feature contract change** (F-004 `identity-answer-key.schema.json` 1.0.0 → 1.1.0,
   additive). This is the second time after F-008 CR-F008-03, and the change-request route worked
   both times. **PROPOSAL (repeated):** the architect adds "additive contract change = minor
   version" to the API standard.
3. **Glossary terms missing (H4):** "hub user", "navigation item" and "environment mode" are used
   in code but are not in `glossary.yaml`. Article 3 already covers this. The gap is the
   register, not the rule. **PROPOSAL:** the term owners add them (and F-006's role identifiers,
   as asked at F-008).
4. **Human prerequisites still open at G5 (H3, H5, H7):** the dependency-cruiser rule for
   `data/synthetic/answer-key`, the CI proposal and the Year 8 reading-level review. Article 8 and
   Part C rule 5 already cover how an approver carries or waives these. This is gate
   housekeeping.
5. **Committed `test-results/` evidence** being overwritten by later runs. This is an evidence
   storage matter for A6 and the pack template. **PROPOSAL:** a person updates `.gitignore` and
   the F15 pack guidance.
6. **One task per commit, and size against RD-27 (about 14,000 lines).** These are AGENTS.md and
   readability-standard rules, enforced at merge. They were reported again, and a person decides.
7. **Tools missing:** the coordinator could not run commands that set an environment variable
   (fixed with npm scripts). This is permission and tooling, not a principle.

## Outcome

- The constitution is unchanged at 1.2.0 (`37cd950b5362…`). The draft is unchanged.
- `governance/packs/constitution/G1-pack.md` is unchanged, because no new G1 decision is needed.
- No MUST was loosened. The mission and tech stack are unchanged. No file under `specs/` was
  touched.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `.specify/memory/constitution.md` | 1.2.0 (approved) | `37cd950b5362` |
| `governance/packs/constitution/constitution.draft.md` | 1.2.0 (unchanged) | `37cd950b5362` |
| `specs/010-web-app-shell/tasks.md` | As merged (`0a0c826`) | `14b9a4aeae38` |
| `specs/010-web-app-shell/implementation-notes.md` | As merged | `5ef6aeb20cfe` |
| `specs/010-web-app-shell/analysis.md` | G4, as merged | `ff7615249ee8` |
| `specs/010-web-app-shell/reviews/pr-review.md` | Pass 1 | `8697ab91117f` |
| `specs/010-web-app-shell/review/convergence-feedback-1.md` | As merged | `bdec8bbe6252` |
| `specs/010-web-app-shell/review/convergence-feedback-2.md` | As merged | `6bc438cfc8fd` |

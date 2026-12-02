**Ready for review.** This is a G1 pack for one PATCH amendment, 1.1.0 → 1.1.1. It does not
approve anything.

# G1 pack: constitution amendment after F-004, prepared by an agent for human review

## 1. What you are approving

This is a project-level replanning stage on branch `sdd/R-F-004`. There is no active feature.

| Artifact | Version | SHA-256 |
|---|---:|---|
| `governance/packs/constitution/constitution.draft.md` | 1.1.1 (proposed) | `189269216006c37bd0dbba6620d264136f90fc89457ce82e89c517c56cef4835` |
| `governance/packs/constitution/amendment-notes.md` | F-004 replanning | reasons and evidence for the change |
| `.specify/memory/constitution.md` (current, not edited) | 1.1.0 | `9d434b4e4a811f76c821f71d1dd307dd74a2be75da06a4cd920518a260d7a118` |

## 2. Summary in five lines

- F-004 is the third feature in a row (after F-011 and F-043) where tests were not seen to fail
  before their code. In F-004, the code for T037 to T044 was written before its tests.
- The pr review called the missing red runs "not blocking", so P10 was treated as advisory.
- P10 now says: run the test and see it fail before writing the code, record that run as Observed
  evidence, and report a test never seen to fail as a P10 gap, never as a pass.
- The MUST is not loosened, and no other principle, article or the mission changes.
- The human-owned controls (E06 rule, commit-order check, tasks-template wording) are still
  proposals for the tech lead.

## 3. Trace coverage

Only P10 changed. Its source and checks are the same as in 1.1.0.

| Principle | Source | Check and evidence |
|---|---|---|
| P10 (amended) | AGENTS.md ("a test must fail before the code makes it pass"), NFR-SEC-D07, NFR-INT-07, NFR-INT-09, NFR-INT-10; A6 rule 3 (Observed or Inferred) | E06 review of the recorded failing runs at G5; GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01. **Review-only today:** no script checks that the test commit came before the code commit |
| P1 to P9, P11 to P20 | Unchanged; see the 1.1.0 G1 pack table in git history | Unchanged |

**Evidence for the change** (from `amendment-notes.md`): F-004 `implementation-notes.md` lines
154 and 192, `reviews/pr-review.md` lines 21 and 28, `pr-feedback-1.md` item 1, F-011
`implementation-notes.md` lines 36 and 44, and the F-043 notes (T136).

## 4. Review results

**Observed checks (this session)**
- `python3 governance/scripts/check_gate.py --gate G0` passed. Waiver WVR-001 is in force until
  2027-03-31.
- A grep of `governance/prompts`, `scripts`, `evals` and `gates` for a fail-first control found
  none.
- `git diff --stat` shows that only the draft, the amendment notes and this pack changed.

| G1 checklist item | Result |
|---|---|
| E00 constitution review has no Critical findings | Not run |
| Each principle is testable and has a source | P10: yes. Its control is review-only (stated in the text) |
| Amendment procedure followed (Part C) | Version bump, dated Amendment log, affected open features and earliest gate recorded |
| No MUST loosened | Yes. The change only tightens how compliance is shown |
| Security lead consulted | Not needed under Part C rule 1, because guardrails, tool governance and human approval are untouched |
| Approval record created | Not run. This is a human action |

Build, test, lint, type-check, scan, residency and Graph-scope checks do not apply to a
documentation-only stage, and none were run.

## 5. Assumptions and open questions

- **Needs human decision:** PATCH or MINOR. The agent proposes PATCH because it clarifies how an
  existing MUST is evidenced. If you read the recording duty as a new rule, use 1.2.0 with the
  same text.
- **Needs human decision:** Install the controls in amendment-notes candidate 2:
  (a) an E06 reject rule;
  (b) a commit-order check under `governance/scripts/`;
  (c) tasks-template wording.
  Without them, P10 stays review-only.
- **Needs human decision:** Allow the gitleaks, depcruise and Spectral commands in non-interactive
  sessions. This is the fourth `not run` in a row.
- **Open features affected:** F-005 and F-008. Their G5 packs should show Observed failing runs.

## 6. Changes since last approval

Text changes from 1.1.0: P10 wording, the version and date line, the sync impact report, and a
new Part C "Amendment log" table. No principle or article was added or removed. No template or
human-owned file was edited, and nothing under `specs/` was touched.

## 7. Agent self-check

- Did not edit `.specify/memory/constitution.md` or any other human-owned file.
- Followed `prompts/replan.md`: the default is no change, and this change is earned under its
  "recurring failure" test. It meets the threshold the F-043 notes set in advance.
- No injection-suspect content was found.

## 8. Recommendation

**Recommendation only:** Accept 1.1.1 together with at least control (a) from amendment-notes
candidate 2. If you accept, copy the draft over `.specify/memory/constitution.md` and create the
G1 approval record for that file's hash. If you reject, the constitution stays at 1.1.0. Then
revert the draft to match it and record the gap only as a proposal.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `governance/packs/constitution/constitution.draft.md` | 1.1.1 (proposed) | `189269216006` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/004-sign-in-with-entra/implementation-notes.md` | After pr feedback #3 | `e72cd2866b6d` |
| `specs/004-sign-in-with-entra/reviews/pr-review.md` | Final pass | `6dfa2942e462` |
| `specs/004-sign-in-with-entra/analysis.md` | G4 | `ad77ac02654f` |
| `specs/011-azure-hosting-as-code/implementation-notes.md` | After converge | `395baa11b432` |

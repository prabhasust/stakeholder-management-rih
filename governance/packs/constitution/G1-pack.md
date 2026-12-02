**Ready for review.** This is a G1 pack for replanning after F-005. It proposes **no
amendment**: the constitution stays at 1.1.1. It does not approve anything.

# G1 pack: constitution replanning after F-005, prepared by an agent for human review

## 1. What you are approving

This is a project-level replanning stage on branch `sdd/R-F-005`. There is no active feature.

| Artifact | Version | SHA-256 |
|---|---:|---|
| `governance/packs/constitution/constitution.draft.md` (unchanged) | 1.1.1 | `189269216006c37bd0dbba6620d264136f90fc89457ce82e89c517c56cef4835` |
| `.specify/memory/constitution.md` (current, not edited) | 1.1.1 | `189269216006c37bd0dbba6620d264136f90fc89457ce82e89c517c56cef4835` |
| `governance/packs/constitution/amendment-notes.md` | F-005 replanning | Reasons for making no change |

The current file's hash is already approved in `governance/approvals/project/G1.yaml`
(**Observed**).

## 2. Summary in five lines

- F-005 had no Convergence phase, and all 98 tasks are ticked.
- Eight tests were written after their code. This is the fourth feature in a row with that gap.
  But P10 1.1.1 worked as written: the gap was reported, not passed, and it was evidenced before
  G5.
- Rewording P10 again would not help. The proposed controls are still not installed: the E06
  reject rule, the commit-order check and the tasks-template wording.
- The shared connector pieces and the backlog items F-005 raised belong in ADRs, standards and
  `features.yml`, not in the constitution.
- No MUST loosened; mission, tech stack, principles and articles unchanged.

## 3. Trace coverage

There is no change. Every principle keeps the sources and checks it has in 1.1.1:
- P1 to P9 and P11 to P20: see the 1.1.0 G1 pack table in git history.
- P10: see the 1.1.1 G1 pack in git history (commit `22bac2d`).

| Principle | How F-005 tested it | Result |
|---|---|---|
| P10 Test first | Eight tests came after their code. Each was shown able to fail by a temporary break of its behaviour, recorded as Observed evidence (`implementation-notes.md` lines 57–75) | Gap reported and handled. Control is still review-only |
| P7 One access rule | Mock is early warning only; real evidence waits for the Dataverse solution feature (S-16) | Condition, not a breach |
| P12 Performance | NFR-003 headroom is moved to F-036 | Condition, not a breach |
| P18 Connector and mock | Connector and mock built in simulated mode; sandbox items handed to a person | Met (Observed in the F-005 G5 evidence) |

## 4. Review results

**Observed checks (this session)**
- `python3 governance/scripts/check_gate.py --gate G0` passed. Waiver WVR-001 is in force until
  2027-03-31.
- `shasum -a 256`: the draft and `.specify/memory/constitution.md` are identical
  (`189269216006…`).
- A grep of `governance/prompts`, `scripts`, `evals`, `gates` and `.specify/templates` for a
  fail-first control found none.

| G1 checklist item | Result |
|---|---|
| E00 constitution review has no Critical findings | Not run (no text change) |
| Amendment procedure followed (Part C) | Not triggered: no amendment, no version bump |
| No MUST loosened | Yes, nothing changed |
| Security lead consulted | Not needed: nothing changed |
| Approval record created | Not run. This is a human action; the existing G1 record already covers this hash |

Build, test, lint, type-check, scan, residency and Graph-scope checks do not apply to a
documentation-only stage, and none were run.

## 5. Assumptions and open questions

- **Needs human decision:** Was pr feedback #4 (the break-and-restore evidence for eight tests)
  the waiver Part C rule 5 requires? If not, write a waiver record with an owner, compensating
  control and expiry.
- **Needs human decision (repeated):** Install the P10 controls:
  (a) an E06 reject rule;
  (b) a commit-order check under `governance/scripts/`;
  (c) tasks-template wording.
  Proposed threshold: if the gap recurs after they exist, consider a MINOR amendment.
- **Needs human decision (repeated):** Allow or install Spectral, gitleaks and depcruise. This is
  the fifth `not run`.
- **PROPOSAL:** The architect records F-005's shared connector pieces in an ADR or the connector
  standard: the rate limiter, the shared contract loader, the write-once rule and vendor names
  only in `mapping.ts`.
- **For the product owner (from `review/replanning-items.md`):**
  - add the real Dataverse solution feature
  - name a carrier for NFR-PRV-05 and DC-10
  - add NFR-DAT-10 to F-028

## 6. Changes since last approval

None to the constitution. Only `amendment-notes.md` and this pack were rewritten. No template,
human-owned file or file under `specs/` was edited.

## 7. Agent self-check

- Did not edit `.specify/memory/constitution.md` or any other human-owned file.
- Followed `prompts/replan.md`: the default is no change, and no test for amending is met.
- No injection-suspect content was found.

## 8. Recommendation

**Recommendation only:** Accept "no change". The constitution stays at 1.1.1 and there is
nothing to copy, because the draft already matches the approved file. Record the human decisions
in section 5 separately.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `governance/packs/constitution/constitution.draft.md` | 1.1.1, unchanged | `189269216006` |
| `.specify/memory/constitution.md` | 1.1.1 (approved) | `189269216006` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/005-record-store-connector-and/implementation-notes.md` | After pr feedback #4 | see git `c816c87` |
| `specs/005-record-store-connector-and/reviews/pr-review.md` | Pass 4 | see git `c816c87` |
| `specs/005-record-store-connector-and/analysis.md` | G4 | see git `c816c87` |

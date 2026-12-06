Ready for review

# G4 pack — F-051 Theme across every screen — prepared by agent for human review

Approver: tech lead (held by the product owner under WVR-001); the coordinator for A-11.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/051-design-system-families-for/tasks.md` (38 tasks) | `25730d40598675e8ff6c55172a8dcc089d3dad484d64efe1f00c8382f3e5c798` |
| `specs/051-design-system-families-for/analysis.md` (copied to `analysis-report.md` in this folder) | `a8ca1cf6f7fbaf12c5f4e648a42198848b06e8456334edeb92c873d4959302c0` |

`spec.md` (`4c5c8f30f3dc…`) and `plan.md` (`bff9bf7b4f57…`) are unchanged since G3 (**Observed**: hashes equal the G3 pack and `G3.yaml`). Hashes **Observed** with `shasum -a 256` in this session.

**Before recording G4**: `tasks.md` is untracked in git (`??` at the start of this stage). Commit it so the approved hash is a committed file.

## 2. Summary in five lines

- **38 tasks** (cap 40). Phase 1 (T001 to T018): pack and contracts, tokens, `Page`/`Card`/`SectionTitle` and icons, shell, sign-in, count read, Home, stakeholder list and person page, then the phase-1 screenshots and a **STOP** for the coordinator. Phase 2 (T019 to T038): every other screen, the FR-057 checks, dark and contrast, accessibility, performance, words, evidence, security, documents.
- Every kept FR, NFR and SC has a test task before its build task. The three G3 decisions (decorative accent line and strips; sidebar group-title tint; amber middle band) are carried in T004, T005, T014, T015.
- Analysis: **0 Critical**, 1 High (C1), 5 Medium, 8 Low.
- No new package, service, licence or font. One new read-only door (count read) as approved at G3.
- No task writes a human-owned file; the G5 pack is left to the pack skill.

## 3. Trace coverage

`check_traceability.py --feature 051 --stage tasks`: **TRACEABILITY PASSED** (**Observed**). Requirements without tasks: none; tasks without trace IDs: none; IDs not in spec: none. Moved-out ids appear only in T038's verification-only check.

## 4. Review results

| Check | Result |
|---|---|
| `check_gate.py --feature 051 --gate G3` | PASSED (**Observed**) |
| `check_traceability.py --feature 051 --stage tasks` | PASSED (**Observed**) |
| Task count | 38 (**Observed**, `grep -c`) |
| Constitution P1 to P20 against tasks | No breach (read against the files, **Inferred**) |
| `check-prerequisites.sh` | not run (permission refused); folder read directly |
| build, test, lint, type check, scan | not run (analyze stage; no code changed) |

Findings needing a decision (full table in `analysis-report.md`):

| ID | Severity | Decision needed |
|---|---|---|
| C1 | HIGH | FR-025, NFR-002 and SC-008 ask for performance on every screen; plan TS-18 and T033 measure five pages. Widen T033 to the route list, or accept the five as representative and amend the spec wording later |
| C2 | MEDIUM | DEC-F051-14 (counting method) is due at G4: choose aggregate-as-user or the capped page walk |
| G1 | MEDIUM | A-11 (F-016 and F-028 screens merge before G5), due G4 with the coordinator |
| I1 | MEDIUM | T001's contract test cannot pass until T005 and T013; accept as a note in `implementation-notes.md` |
| I2 | MEDIUM | Add a 429 case to T014 (spec edge case says 429 or 503) |
| I3 | MEDIUM | T008's "every route" excludes sign-in, access refused and hub unavailable (no shell) |

## 5. Assumptions and open questions

| ID | Question | Owner | When |
|---|---|---|---|
| C1 | Performance scope: all screens or five representative pages? | tech lead | G4 |
| DEC-F051-14 | Counting method for the count read | tech lead | G4 |
| A-11 | F-016 and F-028 screens on the base before G5? | coordinator | G4 |
| OI-F051-09 | Sign-in mark letter: `appName` when loaded, else "S" (carried in T010, T011) | tech lead | G4 |
| OI-F051-04, OI-F051-05 | D14 and REG-004 interim defaults | compliance owner | G5 |
| OI-F051-07 | Glossary terms "Home card", "type strip", "design target" | glossary owner | G5 |
| OI-F051-11 | Keep or drop the Home help line | coordinator | phase-1 review |

## 6. Changes since last revision

First G4 pack for F-051. New files: `specs/051-design-system-families-for/analysis.md`, `governance/packs/051-design-system-families-for/analysis-report.md`, this pack. `spec.md`, `plan.md` and `tasks.md` were not edited.

## 7. Agent self-check

- A1, A4, A6 followed. Read-only for spec, plan and tasks. No human-owned file edited.
- No stop event. No injection suspect.
- No hook registered for `before_analyze` or `after_analyze` in `.specify/extensions.yml`.

## 8. Recommendation (agent's, not a decision)

Approve G4 once `tasks.md` is committed and the tech lead has recorded C1 and DEC-F051-14 in the approval; MEDIUM items I1 to I3 can be carried as implementer notes.

<!-- id: F15 | stage: converge -->
# G6 pack — 020-ai-capture-inbound — prepared by agent for human review

**Needs input.** Convergence found 4 remaining items; 4 tasks (T088–T091) were appended as Phase 14. The feature's own behaviour is built; the unmet part is a green full test run (T002, T017 unticked).

## 1. Gate state
`check_gate.py --feature F-020 --gate G4` failed only because G3 is STALE for five files under `contracts/` that T001, T025, T057 and T083 were told to update (listed in `implementation-notes.md`). Expected under the AGENTS.md stale-approval rule; carried on. A person re-approves at the code gate. G5 PR merge was not confirmed by this run.

## 2. Findings
| ID | Gap | Sev | Source | Evidence | Task |
|---|---|---|---|---|---|
| C1 | partial | HIGH | T017, FR-038 | **Observed:** `npm test -- tests/unit/f009-pack.test.ts` → 2 failed, 23 passed. Committed `tests/scenarios/f009/every-change-kind.yaml` says `GEN-009-R12`; the build gives `GEN-009-R13` | T088 |
| C2 | partial | HIGH | T002 | **Inferred** from `implementation-notes.md`: last full run 23 files red; several not shown to be load-only | T089 |
| C3 | contradicts | MEDIUM | NFR-INT-09 dependency rule | **Inferred** (notes, not re-run): cycle `ai-capture-cases.ts` ↔ `ai-capture-seed.ts` | T090 |
| C4 | partial | MEDIUM | T002, T017 | Full run not green; `test-results/` tracked files deleted | T091 |

Open for a person, not tasks: FR-037 item 4 says 15 traps in capture items, the key has 12 (decision recorded in notes); `instructions/capture-proposal.md` 1.0.0 needs E09 and person review; `traceability` fails only on four carried ids (FS-ADM-03, FS-KCS-02, FS-MIG-05, FS-R2-12).

## 3. Metrics
Tasks 87 → 85 ticked, 2 unticked. Findings: partial 3, contradicts 1, missing 0, unrequested 0. Severity: HIGH 2, MEDIUM 2. Constitution: no MUST breach seen beyond C3 (**Inferred**). Only f009-pack was run in this session; everything else is from the implementer's notes.

## 4. Evidence mode
All evidence is simulated (mocks). Access rules, AI behaviour and report security count only from real services (NFR-INT-11). **A person must still run in sandbox:** T-SBX-02 (real quality, no tool on topic), T-SBX-03 (WVR-F020-01 precondition), `gitleaks detect` (refused to the agent), and the by-hand run-book steps.

## 5. Next
UAT drafted in `specs/020-ai-capture-inbound/uat.md`. Run `/speckit-implement` for T088–T091, then converge again.

## Sources used
| Path | Version | Hash |
|---|---|---|
| specs/020-ai-capture-inbound/{spec,plan,tasks}.md | G3/G4-approved | not hashed |
| specs/020-ai-capture-inbound/implementation-notes.md | unversioned | not hashed |

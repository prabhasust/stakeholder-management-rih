# G6 pack — 018-capture — prepared by agent for human review

**Needs input.** The agent prepared this pack and approves nothing. Four tasks (T083 to T086) were appended; two need a person's decision or sign-off first.

## 1. What you are approving
| Path | Note | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/tasks.md` | Phase 14: Convergence appended (T083 to T086); nothing else changed | `df84fac6c5ca` |
| `specs/018-capture/uat.md` | Draft scenarios UAT-01 to UAT-10; none run | new |
| `specs/018-capture/spec.md` | unchanged | `b7c507508356` |

G4 check: fails only as STALE for G3 plan documents (`plan.md`, `data-model.md`, `contracts/capture-bff.openapi.yaml`, `contracts/capture-screens-ui.md`) that T001 to T003 told the implementer to update. Expected; re-approve here.

## 2. Summary
- 80 of 82 tasks ticked before this run (T002, T020 open). All FR, NFR and acceptance scenarios are met in simulated mode except the items below (**Observed** in implementation-notes; **Inferred** by this review, with only the pack label, Spectral refusal and file state re-checked here).
- Findings: 4, all `partial`, none CRITICAL. Nothing `missing` or `contradicts`; nothing `unrequested` found.

## 3. Findings
| ID | Gap | Severity | Source | Evidence | Task |
|---|---|---|---|---|---|
| F1 | partial | HIGH | FR-033 (T002) | Spectral refused to the agent again this run; no 0-error result recorded (**Observed**) | T083 |
| F2 | partial | HIGH | FR-034, SYN-SEED-04 (T020) | `pack.json` reads 2.14.0; no GEN-021 review records; base is 134 commits ahead; `capture-pack` seed-version test fails (**Observed**) | T084 |
| F3 | partial | MEDIUM | NFR-SEC-D03 (T077) | gitleaks not run | T085 |
| F4 | partial | LOW | NFR-003 (T082) | three port-contention files failed in the full run, passed alone | T086 |

## 4. Classification of requirements
Met in simulated mode: all other FR/NFR/AC (evidence in `implementation-notes.md` and `traceability.md`). Six ids are out of scope with named carriers (FS-AIC-04, FS-ROL-03, FS-NOT-06, FS-R2-08, NFR-PRV-01, NFR-UX-08).

## 5. Mode of evidence
All **simulated** (mocks). Access rules, AI behaviour, report security and Microsoft platform limits are early warning only (NFR-INT-11). A person must still run in sandbox: calendar parity TS-46; record-store, mail and document contract tests; real Teams desktop, mobile and Edge; Dataverse ownership settings; threat T-25 check after OI-02; DEC-F018-19 [Confirm] items; the ring-fence pack on real services (E13).

## 6. Open questions
- Which pack version and merge route for the moved base (G03)? Plan says 2.13.0, notes say 2.15.0, base is 2.14.0.
- Add-in (DEC-F018-13) and calendar switch default (DEC-F018-27) remain open decisions.

## 7. Agent self-check
Appended only to `tasks.md`; wrote `uat.md` and this pack. No code, spec or plan changed. Hook `before_converge` (gate check) ran. Injection suspects: none.

## 8. Recommendation (agent's, not a decision)
Run T083 and T085, decide T084, then re-run converge. Run UAT-01 to UAT-10 before sign-off.

# G6 pack — 018-capture — prepared by agent for human review

**Needs input.** The agent prepared this pack and approves nothing. Round 2 of convergence: T083 and T085 are now done (Observed by the coordinator). One new task (T087, Phase 15) was appended for the first-load budget. T084 and T086 stay open from round 1.

## 1. What you are approving
| Path | Note | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/tasks.md` | Phase 15: Convergence appended (T087); nothing else changed | `09838d8c5f6a` |
| `specs/018-capture/uat.md` | Draft scenarios UAT-01 to UAT-10; none run; unchanged this round | not rehashed |
| `specs/018-capture/spec.md` | unchanged | `b7c507508356` |

G4 check: fails only as STALE for G3 plan documents (`plan.md`, `data-model.md`, `contracts/capture-bff.openapi.yaml`, `contracts/capture-screens-ui.md`) that T002 and T003 told the implementer to update. Expected; re-approve here.

## 2. Summary
- Round 1 findings now closed: F1 (Spectral 0 errors, 20 warnings, run by the coordinator) and F3 (gitleaks, no leaks). Both **Observed** in `implementation-notes.md`, not re-run here.
- F2 (pack version and review records): resolved in files. `pack.json` reads 2.15.0 (**Observed**); `directory-review-GEN-021.yaml` and `change-records-review-GEN-009-R11.yaml` exist (**Observed**). T084 stays open only because its whole-suite criterion fails on F5.
- F4 (port contention): `start-command` and `tls-web-dev-server` passed in the later whole run per the notes (**Inferred** from notes). T086 can be ticked once F5 is cleared and the suite is re-run.
- New finding F5 below. Nothing `missing`, `contradicts` or `unrequested`. None CRITICAL.

## 3. Findings
| ID | Gap | Severity | Source | Evidence | Task |
|---|---|---|---|---|---|
| F5 | partial | HIGH | NFR-PERF-02, NFR-003 (T075, T082) | `npm test -- tests/performance/bundle-size.test.ts`: 174,097 > 173,532 bytes gzip, 565 over (**Observed** this run). Moving the Home card's code to on-demand loading did not help (continuation run 3). | T087 |
| F2 (rest) | partial | MEDIUM | FR-034 (T020) | Waits on F5 for a green whole suite | T084 |
| F4 (rest) | partial | LOW | NFR-003 (T082) | Needs the whole-suite re-run after F5 | T086 |

## 4. Classification of requirements
Met in simulated mode: all other FR/NFR/AC (evidence in `implementation-notes.md` and `traceability.md`). Six ids are out of scope with named carriers (FS-AIC-04, FS-ROL-03, FS-NOT-06, FS-R2-08, NFR-PRV-01, NFR-UX-08). Partial: NFR-PERF-02 (first-load budget).

## 5. Mode of evidence
All **simulated** (mocks). Access rules, AI behaviour, report security and Microsoft platform limits are early warning only (NFR-INT-11). A person must still run in sandbox: calendar parity TS-46; record-store, mail and document contract tests; real Teams desktop, mobile and Edge; Dataverse ownership settings; threat T-25 check after OI-02; DEC-F018-19 [Confirm] items; the ring-fence pack on real services.

## 6. Open questions
- Budget: slim the F-018 shell code, or raise the F-010 budget by 565 bytes with an ADR and a G3 change request? (G03; needs a person.)
- Add-in (DEC-F018-13) and calendar switch default (DEC-F018-27) remain open decisions.

## 7. Agent self-check
Appended only to `tasks.md`; rewrote this pack. No code, spec or plan changed. The only command run beyond reads was the bundle-size test. Hook `before_converge` (gate check) ran; its G3 STALE result is the expected kind. Injection suspects: none.

## 8. Recommendation (agent's, not a decision)
Decide the budget route, run `/speckit-implement` for T087, then the whole suite for T084 and T086. Run UAT-01 to UAT-10 before sign-off.

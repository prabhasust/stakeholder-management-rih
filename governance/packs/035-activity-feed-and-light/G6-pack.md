<!-- id: F15 | version: 2.0.0 | owner: tech-lead | stage: converge | status: draft -->
# G6 pack — 035-activity-feed-and-light — prepared by agent for human review

**Needs input.** Convergence found the build close to its spec. One gap is appended as a task; three earlier tasks stay open and need a person or an approval.

## 1. Gate state
- G4 check: fails only on G3 STALE for `quickstart.md`, `threat-model.md`, `contracts/activity-bff.openapi.yaml`, `contracts/activity-answer-key.schema.json` and `contracts/activity-screens-ui.md`. Each was changed by a task that told the implementer to update it (T001, T020/T022, T081); expected, listed for re-approval at the code gate.
- **G5 merge not confirmed.** The branch `sdd/F-035` is not merged and the tree has uncommitted changes; the skill asks for human-merged G5 PRs. The run went on because it was started non-interactively on purpose. A person decides whether G6 may be read before G5 is merged.

## 2. Findings (Observed unless marked)

| ID | Gap | Severity | Source | Evidence | Action |
|---|---|---|---|---|---|
| C1 | missing | LOW | FS-DQ-05 (out of scope, A-06) | `check_traceability.py --feature 035 --stage implement`: "Requirements without tests: FS-DQ-05" | **T085 appended** (Phase 12) |
| C2 | partial | MEDIUM | NFR-001, NFR-PERF-02, SC-008 | T076 open: the 3-second page-load check is deferred under WVR-PERF-01 (DEC-F035-COORD-03); store-call budgets pass | Already T076; no new task |
| C3 | partial | MEDIUM | NFR-SEC, T083 | gitleaks **not run** (needs an approval the run lacked). Security suite passed in run 9; `access-mock-parity` passes now | Already T083; a person runs gitleaks or approves it |
| C4 | partial | MEDIUM | FR-029, FR-026, T084 | Final checks not all green: F-025's `relationship-budgets` and `design-words`, `start-command`, `accountability-offline` fail and are **Inferred** not F-035's | Already T084 |
| C5 | unrequested | MEDIUM | DEC-F035-COORD-04 (post cards) | Owner decision in implementation notes, but no spec, plan, task or CR covers it; it would add a property to `FeedItem`, a per-interaction merge in the BFF and new pictures | No task: a change request (public interface) must come first |

Counts: missing 1, partial 3, unrequested 1, contradicts 0. Constitution MUST principles: no violation found (not exhaustively re-audited this run, **Inferred** from the security and residency results of run 9).

## 3. Met, partial, missing (per area)
- **Met (Observed this run):** contract parses and obeys the record-door conventions (`activity-bff-contract`, 8 tests); no-literal lint (3 tests); access answer key parity with the mock (3 tests). Earlier runs (see `implementation-notes.md`): ten doors, four tables, pack 2.24.0 with key, screens, a11y, offline, release notes, NFR verification.
- **Partial:** NFR-PERF-02 / SC-008 time measure (deferred), secrets scan, final green run.
- **Missing:** a test naming FS-DQ-05 (T085).
- **Not re-run this session:** build, lint, type check, full `npm test`, e2e, gitleaks. A wider `tests/security` run timed out at 550 s here and is **not run**.

## 4. What a person must still run in sandbox (NFR-INT-11)
Access rules, party-only and append-only behaviour, and ring-fence refusals are proved on the mock only. Run `record-store-f035.test.ts` and `record-store-f035-history.test.ts` with `mode=sandbox` against the UST tenant (`sandbox-handoff.md`, T075), and the UAT scenarios marked sandbox in `uat.md`.

## 5. Next steps
1. `/speckit-implement` for T085, then the open T076 (waiver), T083 (gitleaks), T084.
2. Raise a change request if the post cards of COORD-04 are wanted.

## Sources used
| Path | Version | Hash (first 12) |
|---|---|---|
| specs/035-activity-feed-and-light/tasks.md | as of this run | not computed |
| specs/035-activity-feed-and-light/spec.md, plan.md | G3-approved | not computed |

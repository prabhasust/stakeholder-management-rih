# G4 pack — 037-public-feeds-and-consultation — prepared by agent for human review

**Ready for review.** Second submission, after tasks gate feedback 1. The analysis has 0 critical, 0 high, 6 medium and 3 low findings. Both blocking findings of review pass 1 are addressed. The agent does not approve.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/037-public-feeds-and-consultation/tasks.md` | `7ab0175d40f5fc02c17e3c6ecc11473ec765d35c0f3d69d64a2c2de664904a26` |
| `specs/037-public-feeds-and-consultation/traceability.md` | `f957ae9da831df4417db71ecbd7a981648d9ff68c18d1fcd4d4cbe0dbb3a0ace` |
| `specs/037-public-feeds-and-consultation/analysis.md` | `557a6045f5cca8e3cb9c98a1af982e23aefc044acae2edc9c2cce9fdb941ac69` |
| `specs/037-public-feeds-and-consultation/test-strategy.md` (one row added) | `c5a5d1c4bbade8006788395c510dac14ce14661f1f2f6ead44aef6282945fa3e` |

Unchanged and still approved: `spec.md` (G2, `a241ec10b892`) and `plan.md` (G3, `148f16e53279`). Hashes are **Observed** (`shasum -a 256`, this session). `analysis-report.md` in this folder is a copy of `analysis.md`.

## 2. Summary

1. There are 76 tasks in 12 phases. The order is: pack and answer key, mocks, the safe connector core, the reads, faults, the scenario engine and probe, then evidence. Task numbers are labels: T069 runs before T022, T076 before T032, T071 before T070.
2. All 31 requirements (FR-001 to FR-027, NFR-001 to NFR-004) have test and build tasks.
3. Each behaviour has a test task before its build task. Some tests only check what is already built, and the implementer records them as such (analysis T2).
4. Human actions: H1 review records (blocks every task that starts the whole system), H2 OI-04 (before any sandbox or live use of CON-16), H3 secret scan, H4 OI-02 (before F-045's plan).
5. No new package, screen, Graph scope, region or charge. Mode is simulated only.

## 3. Feedback 1, point by point

| Point | Done in |
|---|---|
| B1 `local-start-simulation.test.ts`, two rows only | T027; `test-strategy.md`; `analysis.md` |
| B2 OI-04 moved, with the reason | `tasks.md` H2 and note 1; `analysis.md`; section 4 below |
| T032 test-first | New T076 before T032 |
| T069 offline test before T022 | T069 moved to Phase 4; T043 and T046 add the connector reads |
| T024, T025 recorded failure; H1 task list | T024, T025, task rules, H1 |
| `no_progress` part passes from T052 | T035, T037, T040, T052 |
| Wrong-persona and unknown credential per port | T028 |
| Re-published consultation | T056 |
| T029 on every operation; named in T043, T046 | T029, T043, T046 |
| Three further position refusals | T035 |
| Same contract file; `bad_data` fails the contract | T017, T018, T019, T036, T038 |
| T-SEED-02 for the portal mock | T019 |
| `BASE_PACK_VERSION` | T015 |
| One critical count; pack claim and hashes | `analysis.md`; this pack |
| Joined table rows | `tasks.md` story table |

Added by the author's self-check, beyond the feedback: page-shape and receipt-schema cases (T044, T048); a departure step with no item (T055); T071 before T070; T073 names the plan texts to correct; T016 and the H1 note say what to do while H1 is missing.

## 4. For the approver to record in `G4.yaml`

- **OI-04 moves** from "before G4" (`G3.yaml` notes) to **before any sandbox or live use of CON-16**. Reason: the build does not depend on the answer. DEC-F037-16 keeps the restrictive handling: the receipt identifier is handled as not published, sent only in the one read back to the portal that issued it, never logged or put in an error, and sent to the loopback mock only. CON-16 is never set to live. The catalogue owner and the compliance owner set the class before then.
- **B1 edit** to `tests/integration/local-start-simulation.test.ts` accepted under CR-F037-04.
- **D1**: `local-start-simulation-failure.test.ts` (port list) and `tests/helpers/pack-version.ts` accepted under CR-F037-04 and CR-F037-05.

## 5. Checks run (Observed, this session)

| Check | Result |
|---|---|
| `check_gate.py --feature 037 --gate G3` | PASSED (WVR-001 note) |
| `check_gate.py --baseline` | PASSED |
| `check_traceability.py --feature 037 --stage tasks` | PASSED: no requirement without a task, no task without an id, no unknown id |
| build, test, lint, type check, scan | not run (planning only, as the feedback says; WVR-E2E-01) |

## 6. Risks carried

- H1: if the review records are late, the start-path tasks and what depends on them wait.
- OI-04 and OI-02: open, with the dates above.
- OI-01 and OI-05: no feature carries them (replanning).
- RF-F037-01 and OI-03: real sources and their location, before live.
- DEC-F037-20: F-045 decides.
- Approved plan texts with an old pack version, old review ids, "five" engine items and no P21 row: T073 corrects them, so G3 shows stale at G5 until re-approved.

## 7. Human gate

G4: the tech lead approves and the QA lead is consulted (WVR-001: one approver until 2027-03-31).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/037-public-feeds-and-consultation/analysis.md` | Revision 2 | `557a6045f5cc` |
| `specs/037-public-feeds-and-consultation/tasks.md` | Draft, revision 2 | `7ab0175d40f5` |
| `specs/037-public-feeds-and-consultation/spec.md` | G2 | `a241ec10b892` |
| `specs/037-public-feeds-and-consultation/plan.md` | G3 | `148f16e53279` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `specs/037-public-feeds-and-consultation/review/tasks-feedback-1.md` | Feedback 1 | — |
| `governance/approvals/037-public-feeds-and-consultation/G3.yaml` | 2026-12-08 | — |

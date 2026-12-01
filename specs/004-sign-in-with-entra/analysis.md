# Specification Analysis Report — F-004 Sign-in with Entra ID

**Ready for review** — 0 critical findings after tasks feedback #1. Every finding of the first analysis is closed in `tasks.md`, `plan.md` or `quickstart.md`, or is a named human step that no task needs before it runs.

Stage: analyze (re-run after `review/tasks-feedback-1.md`, 2026-12-01). Gate check at the start of the first run: `check_gate.py --feature 004 --gate G3` → GATE CHECK PASSED (Observed; waiver WVR-001 noted). Per `prompts/apply-feedback.md` the gate check is not re-run to apply feedback; G3 shows as stale for `plan.md` and `quickstart.md` because this feedback changed them, and the person re-approves them with G4 (AGENTS.md).
Severity follows `prompts/analyze-report.md`: CRITICAL = violates the constitution, a requirement with no task, or tasks that contradict the plan.
Evidence labels: **Observed** = checked against a file in this session; **Inferred** = reasoned, not run.

## Findings

Status of each finding from the first run. "Closed" means the file named now says what the fix asked for (Observed by reading the edited text; no code exists to run).

| ID | Severity | Status | How it is closed |
|---|---|---|---|
| I1 | CRITICAL | Closed | T010 now says every `/api/*` operation declares 401, 403, 429 and `X-Request-Id`, and the `/health/*` operations declare `security: []`; this matches `contracts/bff-auth.openapi.yaml` |
| I2 | CRITICAL | Closed | T009 is the first task of Phase 1, before T007; "Dependencies" and "Implementation strategy" say so. H1 is done on the base branch (the register lists `access_as_user` approved and `Directory.Read.All` approved for the UST internal environment only), merged into this branch before implement |
| I3 | HIGH | Closed | plan.md "Decisions for G3" records DG-03, DG-05, DG-06, DG-07, DG-10 (known limit), DG-12, DG-13, DG-14 (closed) and DG-25 as decided on 2026-12-01 at tasks feedback #1, with owner |
| G1 | HIGH | Closed | H1 done; H2 (UST profile) is a person's step before the pilot and tasks use the fixture profile until then; H4 is now a script (T140, T141) over F-048's name lists, and T104 waits for F-048 to be merged |
| U1 | HIGH | Closed | Three packages approved (`@types/react`, `@types/react-dom`, `@testing-library/dom`); T001 installs the eighteen, pinned exactly; plan.md lists them in "New packages and licences" and "Changes to the G3-approved plan" |
| U2 | HIGH | Closed | T055 accepts `--identity-seed` only when a test harness sets it; T054 holds a test that fails for any other caller; both options are in plan.md "Commands", quickstart.md step 5 and "Changes to the G3-approved plan" |
| I4 | MEDIUM | Closed | H table: H3 and H4 block T104; H5 blocks T125 |
| I5 | MEDIUM | Closed | Source is F-048 (DG-07). H4, T104, T140 and T141 say so |
| G2 | MEDIUM | Closed | T070 serves HTTPS from the Vite dev server with the local certificate; T044 tests TLS 1.1 refused, TLS 1.2 accepted and plain HTTP refused for the backend and for the dev server with its `/api` proxy |
| G3 | MEDIUM | Closed | T036 adds a `live` profile case to the pure `decideAuthOutcome` test |
| U3 | MEDIUM | Closed | T008 reads the pack version from `data/synthetic/config/pack.json` and never writes a literal |
| G5 | MEDIUM | Closed | DG-05 decided: a profile setting; T007 holds a test-only placeholder value; the real value is set before sandbox mode (T131) |
| G4 | MEDIUM | Closed | T137 carries client approval of `Directory.Read.All` (with the narrower pair to the security lead before a client deployment) and not showing an unscreened seed to a client |
| A1 | LOW | Open, no change needed | Term drift ("timed out" in FR-014, `timeout` in code and tasks) is a naming note; the code uses the F-002 category name. The `BI-009` / `BI-09` format difference is the traceability script's (owner: script owner) |
| G6 | LOW | Closed | T038 asserts that a token with no multi-factor claim is accepted (FR-010) |
| G7 | LOW | Closed | T138 includes the list of every user-facing message for the named reviewer (NFR-001, DG-24) |
| U4 | LOW | Closed | T113 reads the active hub user count from the answer key |
| D1 | LOW | Open, no change needed | The 45 and 25 counts are stated in four places; point to FR-025 if they change |
| G8 | LOW | Closed | T066 cites T-27; T107 cites T-26 and PV-05; PV-02 is reviewed at F-008 |

New finding raised by this run: none. One note: T140 and T141 are numbered after T139 so no other task number moves; they sit in Phase 8 straight after T104, and "Dependencies" and "Parallel execution" say so.

## Coverage summary

Requirements with at least one task: **53 of 53** (FR-001 to FR-037, NFR-001 to NFR-004, SC-001 to SC-012). Requirements with no task: **none**. Tasks with no trace ID: **none**. `check_traceability.py --feature 004 --stage tasks` → TRACEABILITY PASSED (Observed, this session; `traceability.md` regenerated from the current `tasks.md`). The per-requirement task lists are in `traceability.md` and in the "Coverage" table of `tasks.md`.

Changes since the first run: FR-010 now also has T038; FR-024 and FR-033 now also have T140 and T141; FR-033 also has T054 and T055; NFR-002 also has T070.

## Constitution alignment

- **P6 (identity and security)**: T009 runs first, so no task writes a scope name before the register shows it approved (Observed: the register on this branch lists both). T055's refusal keeps "review before use" (FR-033) from being bypassed.
- **P10 (test first)**: every behaviour task comes after a failing-test task; T140 (test) comes before T141. T010 now matches the approved contract, so no test needs weakening.
- **P15 (approved technology)**: the three added packages are a named G3 change, approved at tasks feedback #1, installed with exact versions, lock file reviewed at G5.
- No other principle is in conflict.

## Unmapped tasks

None. Every task carries at least one trace ID. T009, T056, T080, T087, T103, T104 and T139 are run or gate tasks and change no files.

## Metrics

- Total requirements: 53 (37 FR, 4 NFR, 12 SC)
- Total tasks: 141
- Coverage: 100% (53 of 53 requirements have at least one task)
- Ambiguity count: 1 (A1)
- Duplication count: 1 (D1)
- Open findings: 2 (both LOW, no change needed)

Critical Issues Count: 0

## Next actions

1. Re-approve G3 documents that this feedback changed (`plan.md`, `quickstart.md`) together with G4.
2. Before T104: F-048 merged and this branch up to date with the base branch. H2 (UST profile) and H6 (SYS-001 residency) are not build blockers.
3. After the seed is generated: the named reviewer records the review (H5); the tasks stop at T125.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/spec.md` | G2-approved (re-approved at G3) | `e47ecd0ebdc5` |
| `specs/004-sign-in-with-entra/plan.md` | G3 with tasks feedback #1 changes | `89c29797fd77` |
| `specs/004-sign-in-with-entra/tasks.md` | G4 candidate, after tasks feedback #1 | `e373382b5b9f` |
| `specs/004-sign-in-with-entra/research.md` | G3-approved | `d91e6c313e02` |
| `specs/004-sign-in-with-entra/threat-model.md` | G3-approved | `bfc4ec6dd53b` |
| `specs/004-sign-in-with-entra/quickstart.md` | G3 with tasks feedback #1 changes | `028e1777030c` |
| `specs/004-sign-in-with-entra/traceability.md` | Tasks stage, regenerated | `74f82aa40abb` |
| `specs/004-sign-in-with-entra/contracts/bff-auth.openapi.yaml` | G3-approved | `2a506a7c8a3e` |
| `specs/004-sign-in-with-entra/contracts/environment-profile.schema.json` | G3-approved | `e6deb7bba32c` |
| `specs/004-sign-in-with-entra/review/tasks-feedback-1.md` | Tasks feedback #1 | not calculated |
| `governance/standards/graph-permission-register.yaml` | On this branch (base commit d4cd202) | not re-hashed |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `features.yml` (F-048 entry) | Backlog | not calculated |
| `prompts/analyze-report.md` | Analysis protocol | not calculated |

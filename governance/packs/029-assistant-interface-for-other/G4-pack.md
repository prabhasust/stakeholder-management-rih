Needs input

# G4 pack — 029-assistant-interface-for-other — prepared by agent for human review

Addressed to the tech lead, the G4 approver (held by the product owner under WVR-001). Prepared 2026-12-21 by the analyze agent (role B07). The approver is a named person, not an agent, and not the author of the tasks.

## 0. Analysis result

Critical Issues Count: 0

Full report: `specs/029-assistant-interface-for-other/analysis.md`. Summary: `analysis-report.md` in this folder. The pack says **Needs input** because H4 asks for the approver's written decision on reviews that the plan dated "before G3".

| ID | Severity | What a person decides or does |
|---|---|---|
| H1 | HIGH | SC-001 (every CON-18 item × 4 users matches the answer key) has no test. The `T-C18-REFUSE` and `T-C18-FLT` expectations written in T009 are read by no test. Add a 20 × 4 sweep against `T-C18-IT119`, and make T015, T022 and T029 read REFUSE and FLT. Or make this a G4 condition. |
| H2 | HIGH | P10: only T-LEAK-03 states "count the answer-key cases and fail at zero". Extend this to every answer-key-driven test in T021, T022, T024 and T027 (T-ASK-01 runs over a filtered set that could be empty). |
| H3 | HIGH | T029's stated failure reason is already met by T022/T023. T-OUT-01 and T-WRITE-01 pass after T023. Record them as regression guards with a named mutation, never as failing first. |
| H4 | HIGH | DEC-F029-10: E04, E07, E09, E12 and E14 were due "before G3 approval" (the spec's AI flag asks for E09 before G3; MS-29). G3 was approved with no conditions, and `reviews/` has no record of these reviews (**Observed**). State in the G4 record whether they run before implement or by G5, or were held elsewhere. |
| M1 | MEDIUM | G3 tasks-stage items not yet in `tasks.md`: (a) the nameless refusal entry before the token (T015); (b) the 30 s statement for a name read near its limit (T033/T020); (c) a named elevation route in T-AUTH-04 (T015). |
| M2 | MEDIUM | Add OI-F029-RATE-KEY (G3 decision 2) to the T032 sandbox hand-off. |
| M3 | MEDIUM | T026: a `not run` probe is recorded as a P10/FR-008 gap, never as done. |
| M4–M7 | MEDIUM | Slow-fault outcome to fix (M4); whole-run store snapshot for SC-004 (M5); ring-fenced read case in T-LOG-01 (M6); T035's diff check needs an allow-list for the approvals and packs (M7). |
| L1–L6 | LOW | Optional. See the report. |

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/029-assistant-interface-for-other/tasks.md` | `a2ad6ae99ea762465aea3f736393dec27d8c9cbf79998b4085bd6efd51ffc601` |
| `specs/029-assistant-interface-for-other/analysis.md` | `8f231efe2dc4bb848a9acb4cfc19be8bd0ba3084d22fc4f26f3f7dc87c2a9047` |

**Confirmed by hash** (**Observed** with `sha256sum` in this step). Each equals `G3.yaml` where it is listed there.

| File | SHA-256 (12) |
|---|---|
| `spec.md` (G2-approved) | `0e69d7cda069` |
| `plan.md` | `0e94880c5321` (= G3.yaml) |
| `data-model.md` | `ac040c5488dd` (= G3.yaml) |
| `threat-model.md` | `7fb1e9491b2a` (= G3.yaml) |
| `research.md` | `6b4f8330881d` (= G3.yaml) |
| `quickstart.md` | `cef64c5f840c` (= G3.yaml) |
| `cost-model.md` | `888a8b198048` (= G3.yaml) |
| `contracts/assistant-interface.openapi.yaml` | `d20aad324bfb` (= G3.yaml) |
| `contracts/changes-to-other-features.md` | `5cc96c69c82d` (= G3.yaml) |
| `test-strategy.md` | `3c22b980a1d3` |
| `architecture/change-requests.md` | `f423b3f90916` |

## 2. Summary in five lines

1. There are 37 tasks in 12 phases (DEC-F029-12 limit 40). Setup is T001–T002 (base record, contract parse). The CR deltas are T003–T007. Then come the US6 pack and key (T008–T011), US6 client mock (T012–T014), US4 approved callers and modes (T015–T018), US2 class and name check (T019–T020), US1 route (T021–T023, MVP), US2 leak sweeps and probe (T024–T026), US3 read-only (T027–T028), US5 faults and logs (T029–T030), US7 hand-off (T031–T032), and closing (T033–T037).
2. In every phase, the test task comes before its code. T-LEAK-01 to 04 and T-FENCE-02 are already declared regression guards with mutations. H3 asks for the same treatment for parts of T027 and T029.
3. No task edits `spec.md` or a human-owned file. The Spectral lint, gitleaks and the dependency rule are hand-offs in `implementation-notes.md`.
4. The run stops at the Phase 7 checkpoint for the coordinator's mid-build look. F-029 is simulated only (SYS-018 `not_approved`).
5. The analysis found 0 critical, 4 high, 7 medium and 6 low issues. H1–H3 and M1–M3 are task-wording fixes or G4 conditions. H4 needs the approver's written decision.

## 3. Trace coverage

- FR-001 to FR-030 and NFR-001 to NFR-004: each has a task and a test task (100%).
- SC-001 to SC-013: 11 are fully covered. SC-001 (H1) and SC-004 (M5) are partial.
- `check_traceability.py --feature 029 --stage tasks`: **Observed** PASSED. Requirements without tasks: none. ID-form drift: L2.

## 4. Review results

- Analyze: 0 CRITICAL, 4 HIGH, 7 MEDIUM, 6 LOW.
- `reviews/` holds no independent tasks review (E05) for this stage. A builder does not arrange its own review, so the coordinator decides whether to ask for one.
- Carried from G3: independent plan review pass 2, 0 blocking (`reviews/plan-review.md`). E04, E07, E09, E12 and E14 are still open (H4).

## 5. Assumptions and open questions

| Item | Owner | Due |
|---|---|---|
| H4: E04, E07, E09, E12, E14 (DEC-F029-10) | Coordinator; product owner | G4 decision |
| DEC-F029-08: contract parse at T002, Spectral lint by a person | Tech lead | First implement task; G5 |
| DEC-F029-09: seven-year rule for AI query entries (carrier F-036) | Security lead; compliance owner | Replanning; G7 at the latest |
| DEC-F029-11, OI-02, OI-04: vendor facts, real hub client ids, what Copilot keeps | UST architecture; security lead; compliance owner | Before the first sandbox run |
| DEC-F029-13: name read limit of 5,000 people (ASSUMPTION) | Tech lead; compliance owner | Revisit at P-01 |
| OI-F029-RATE-KEY: rate-limit key for unverified callers | Architect (change request) | Before sandbox (M2) |
| P-01 / WVR-PERF-01: real timing deferred, record pending | Product owner | Before F-036 |
| OI-03, OI-06, OI-07, OI-08 | As spec | As spec |

## 6. Changes since last approval

Not a re-approval. `tasks.md` and `analysis.md` are new. No G3-approved file changed (hashes in §1).

## 7. Agent self-check

- Rules followed: A1, A4, A6. Read-only for `spec.md`, `plan.md` and `tasks.md`. Wrote only `specs/029-assistant-interface-for-other/analysis.md` (as `prompts/analyze-report.md` asks), and `analysis-report.md` and this pack in this folder.
- Checks run (**Observed**): `check_gate.py --feature 029 --gate G3` PASSED; `check-prerequisites.sh --json --require-tasks --include-tasks` (run with `bash`; the script is not marked executable) OK; `check_traceability.py --stage tasks` PASSED; hashes in §1.
- Not run: build, test, lint, type check, scan, residency and graph scopes (no code at this stage).
- `.specify/extensions.yml`: no `before_analyze` or `after_analyze` hook.
- Stop events: none. Injection suspects: none in the artifacts read.

## 8. Recommendation (the agent's, not a decision)

Approve G4 **only after** H4 is settled in writing: the open reviews are waived to G5, are to run before implement, or are recorded as held. Then either fix H1–H3 and M1–M3 in `tasks.md` and re-run analyze, or add them to the G4 record as conditions for the implementer: (1) the SC-001 sweep and the use of the REFUSE/FLT keys; (2) the zero-count guard on every answer-key test; (3) regression-guard records with mutations for the T027/T029 sub-tests that cannot fail first; (4) the three G3 carry-ins and OI-F029-RATE-KEY in the hand-off; (5) a `not run` probe counts as a gap. The implementer also stops at the Phase 7 checkpoint (already in `tasks.md`).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/tasks.md` | tasks stage | `a2ad6ae99ea7` |
| `specs/029-assistant-interface-for-other/analysis.md` | run 1 | `8f231efe2dc4` |
| `specs/029-assistant-interface-for-other/spec.md` | G2-approved | `0e69d7cda069` |
| `specs/029-assistant-interface-for-other/plan.md` | G3-approved | `0e94880c5321` |
| `governance/approvals/029-assistant-interface-for-other/G3.yaml` | 2026-12-21 | `87226f4d4bc2` |
| `.specify/memory/constitution.md` | 2.0.0 | `afe2b91f4295` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not hashed |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |

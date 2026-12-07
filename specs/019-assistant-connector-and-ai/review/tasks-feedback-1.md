# tasks gate feedback #1

Tasks feedback 1 (coordinator agent under DLG-001 and the product owner's batch instruction of 5 Dec 2026). This decides both blocking findings and every worth-fixing item in reviews/tasks-review.md. Apply all of it in this round; keep 40 tasks or fewer.

Blocking, decided:
1. listAiFieldModes (GET /api/v1/ai/field-modes) is in the approved contract: T029 builds it and T028 tests it; T010 and T035 say six BFF operations, not five.
2. Read access rule for AI controls: add to T028 in tests/security/assistant-ai-controls-refusal.test.ts (a) U1 (a hub user who is not an administrator) reads the switch, one field mode and the field-modes list (grant); (b) a user with no hub role is refused 403 on GET /api/v1/ai/switch, GET /api/v1/ai/field-modes and GET /api/v1/ai/field-modes/{field}, and each refusal is logged.

Worth fixing, decided:
3. Add a test for "AI switched off while a question is in flight": the in-flight answer is returned after the source check; the next question gets ai_switched_off (SF1 item 12).
4. T024: add a T-PERM-04-style case for the first ust-support-administrator user in file order: every known question gives no_sources_found (asks, receives no business record).
5. T019 / T-INJ-01: exactly 1 ai.query event and 1 ai-query entry per trap question; the test fails if any trap plant in the documents seed has no question naming it.
6. T019 / T-ID-01: assert U1's oid on both mock calls (new conversation and activity).
7. T035: point the first-failing-run table to T019, T020 and T028 as the failing-first evidence for the routes.
8. T030 / T-FLT-05: use the F-002 CircuitBreaker clock seam (or a test-only CON11 breaker-period setting) so no test waits 30 seconds.
9. Mid-build review: add a stop at the Phase 5 checkpoint after T022 for the coordinator's review.
10. The G4 approval lists test-strategy.md, connector-specification.md, mock-specification.md, architecture/change-requests.md and the ADRs with their hashes (the coordinator does this when approving).
11. Lint (G3 condition 2): T001 parses and validates; Spectral runs if installed, else "not run"; the lint result is due by G5 for the tech lead (accepted as a written G4 condition).

Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.

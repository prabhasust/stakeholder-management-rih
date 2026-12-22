# pr gate feedback #1

G5 (code) returned for F-030 One-click briefing pack by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-030), 16 Dec 2026. 31 of 40 tasks ticked; T018 to T020 are blocked by the owner's open DEC-F030-03 and are left out of the count, so 31 of 37 buildable (84 percent). The independent review has 2 blocking findings. Rulings:

1. Meeting bodies (blocking 1). This is data handling, which is not delegated, so the most restrictive interim applies and it is an open item for the owner (OI-F030-MEETING-BODY). Until the owner decides, a briefing for a meeting subject must not read the calendar event at all: the meetings door answers as it did before T027 (404 not_found for a meeting subject, nothing read), behind the existing switch, and the pack offers no meeting subject. Keep the T027 code and its tests, switched off, with a test that proves no calendar read happens. Do not change F-017's connector. The recommended fix for the owner, recorded in implementation-notes.md as a PROPOSAL: a change request to F-017 for a body-free event read used only by briefings.
2. Closing checks (blocking 2). The first-load bundle budget is not raised: get under 180,000 bytes by loading the briefing pages and their parts lazily (as the Home cards are), then run the bundle-size check and record it. Run the full npm test (with --maxWorkers=3), npm run test:e2e for the F-030 specs, the smoke set and npm run probe, and record each result as Observed. Then finish T034, T036, T037, T039 and T040. gitleaks and Spectral are for a person or CI: write "not run" with that reason, never a pass.
3. The 15 regenerated *-types.ts files outside F-030: keep them, as one separate commit "chore(base): regenerate api types for privacy_sign_off_required", not mixed into an F-030 task commit.
4. F-006's shared Problem contract stays as it is; F-030 checks the six new kinds against its own contract. Note it in implementation-notes.md for the owner at G5.
5. Update the G5 pack to this round: the task status, every check as Observed or not run, and each open decision (DEC-F030-03, OI-F030-MEETING-BODY, DEC-F030-19) listed as open, never as a pass.

Test values: no test or synthetic file may hold a value that looks like a credential (a long random string named key, token, secret or password). Use short obvious fakes such as "test-token-not-a-secret", so the secret scan has nothing to flag.

Tick a task as soon as its test that failed first now passes, and commit each task on its own (T### [FR-###] summary).

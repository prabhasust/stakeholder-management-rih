# tasks gate feedback #1

Tasks gate decision for F-037, tasks review pass 1, product owner (also security lead and compliance owner under WVR-001), 8 Dec 2026. **Not approved.** Fix the two blocking findings and apply every "worth fixing" item, then return to this gate.

The coordinator committed the G4 pack, the analysis and the review (`1f49ab9`). The base is already merged (`2c82aa1`).

## Blocking
- **B1, `tests/integration/local-start-simulation.test.ts`:** add it to T027. Change only its two rows, `sys-013` → `public-feeds-mock` and `sys-023` → `consultation-portal-mock`, with every other assertion unchanged. I accept the edit under CR-F037-04. Also list it in `test-strategy.md` "Existing tests this feature changes" and in `analysis.md`.
- **B2, OI-04 (receipt identifier class): moved to a named later gate, with the reason.**
  - OI-04 is now due before any sandbox or live use of CON-16, not before G4.
  - The reason: the build does not depend on the answer. DEC-F037-16 keeps the restrictive handling: the receipt identifier is handled as not published, sent only in the one read back to the portal that issued it, never logged or put in an error, and sent to the loopback mock only. CON-16 is never set to live.
  - The catalogue owner and the compliance owner set the class before then.
  - Record this in `tasks.md` H2 and note 1, in `analysis.md` and in the G4 pack.

## Worth fixing: all accepted
**Test-first order (P10):**
- T032: write the 5,000 ms abort, the 1 MiB ceiling and the error-category cases before T032, or build those three behaviours in T051 and T052.
- T069: write the offline test before T022.
- T024 and T025: the recorded failure must be the missing part or the refusal. List every start-path task (T024, T058) in H1.
- T035, T037 and T040: say that the "every element rejected → `no_progress`" part of T-POS-03 passes from T052.

**Missing or loose tests:**
- T028 or T044: one case per port with a wrong-persona credential and an unknown credential, asserting `unauthorised` or `forbidden` and exactly one request.
- T056: the re-published consultation (same `itemId`, new `closesAt`).
- T029 covers every operation of both ports; name T029 in T043 and T046.
- T035: add a position of another organisation, `seenAtSince` above 200, and a request identifier that is not a UUID v4.
- T018 or T021: assert that the connector and the mock load the same contract file, and that a `bad_data` reply fails the contract.
- T019: T-SEED-02 for the portal mock as well.

**Instructions and records:**
- T015: set `pack.json` to the new version, and `BASE_PACK_VERSION` to the base version (2.11.0 today).
- `analysis.md`: report B1 and the T032 order, and give the critical count in one place. Correct the G4 pack's "one planned exception" and refresh its hashes.
- `tasks.md` line 212: split the two joined table rows, so the US5 row shows.

## Tests (WVR-E2E-01)
Planning only; no test suites.

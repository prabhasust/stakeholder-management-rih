# E12 integration and connector review — F-028 (plan gate)

An independent reviewer agent ran this read-only review on 6 Dec 2026, at the coordinator's request, in simulated mode only. Hashes were not computed (no shell).

**Verdict: Ready for human decision.** 0 critical, 0 high, 2 medium, 2 low, 1 advisory.

## Medium
| ID | Location | Finding | Fix |
|---|---|---|---|
| E12-M1 | test-strategy.md:26 (T-DECL-02), :38 (T-MSG-02); connector-and-mock-changes.md:19,28 | The `duplicate` fault mode is not tested on the new `declined` path. The mock applies `duplicate` after the reply is built (mocks/assistant/server.ts:318), so a declined reply could arrive as two `srih.declined` events. F-019 T-FLT-04 covers only `answered` | Add a T-DECL case: under `duplicate`, a declined question gives one `declined` reply, one access-log entry and one outbox event. Add a connector-spec §7 row: "event `srih.declined` twice → one `declined`" |
| E12-M2 | architecture/change-requests.md:16-18; connector-and-mock-changes.md:3,16-31 | No CR covers the edits to F-019's connector specification (D11), its mock specification (D15) and `mocks/assistant/SPEC.md`. Left unedited, the §12 certification checklist ("no tools… except the change-request topic") would contradict the configured decline topics | Add the three files to CR-F028-02 and CR-F028-03, or say the delta file overrides them and certification reads both |

## Low
- E12-L1: the section numbers in connector-and-mock-changes.md do not match F-019's connector specification (§2→§3 Operations, §7 is Errors, §6 is "Limits and behaviour"). Correct them.
- E12-L2: state the AST-12 order as token → fault (AST-09) → planted → AST-12 → AST-03, then duplicate. Add `mocks/assistant/server.ts` to CR-F028-03.

## Advisory
- E12-A1: adding `declined` to the outcome enum is non-breaking under API-10. Repeat in the 1.2.0 `outcome` description that clients must treat an unknown outcome as a non-answer (ADR-F028-01), so F-020, F-030 and F-034 are bound by it.

## Checked and found sound
- The change is additive and backward compatible (1.1.0 → 1.2.0). The `allOf` rule already restricts a declined body, and no web app code uses the route yet.
- The AI query event reuses the existing `step` key, and `declined` results match `refused`.
- Contract tests come first (T-CTRD-01 a to e). ADR-F028-01 and CR-F028-01 to 05 cover the contract, port, vendor contract, seed schema, answer key and probe.
- Connector and mock parity: both use the same `srih.declined` event, and no text is parsed.
- down, slow, throttled and bad_data fail before the reply kind is chosen. A decline counts as a success for the breaker.
- No direct call (NFR-INT-06), no new connector, Graph scope or permission, simulated mode only. The integration catalogue needs no change.
- Sequences S1 to S7 have failure paths. Processing location for SYS-009 is treated as a condition, not a pass.

INJECTION-SUSPECT: none.

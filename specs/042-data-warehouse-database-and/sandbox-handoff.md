# Sandbox hand-off — F-042 (warehouse, reference database, reporting tool)

**Needs input** (a person, once a product is named). Nothing here can run now. Only simulated mode exists; live is refused everywhere.

## Why nothing can run now

| Target | Sandbox today | Reason |
|---|---|---|
| CON-24 / SYS-016 warehouse | None; the sandbox mode is refused | No warehouse product is named (SIM A7); no test system exists |
| CON-25 / SYS-025 reference database | None; the sandbox mode is refused | No database product is named |
| CON-26 / SYS-026 reporting tool | Allowed only while `CON26_SANDBOX_SYSTEM` is set, with a request limit (P-03) and an https address; no vendor test system is named (OI-02, SIM Q11) | No vendor test system |

## What a person proves once a product is named

| # | What | Test or evidence | Needs |
|---|---|---|---|
| 1 | Parity: the real product answers as the contract says, for load, status, page, named query, push and report status | T-PAR-01 (recorded "not run, no sandbox") | A sandbox product, then the contract files in `contracts/` compared with its replies |
| 2 | Limits and headroom: batch size (5,000 rows), request rate, time-outs (8,000 ms; 1,000 ms for the reference backend path), the breaker | `S/nfr-verification-plan.md` rows | Product limits, then `WIDER_LIMITS` in `connectors/shared/wider-guard.ts` checked against them |
| 3 | Location: each product processes data in Australia | `check_residency.py` after the location is recorded | The catalogue entries for SYS-016, SYS-025 and SYS-026 (the compliance owner) |
| 4 | Access evidence: the product's own sharing and row-level security honour the audience (FS-RPT-04) and a hidden row is not returned | Evidence from the real product, never the mock (CF-21, NFR-INT-11) | The product and a test audience |
| 5 | **OI-01 data classes**: which classes may go to each target | A catalogue change by the owner of `governance/semantics/`; until then every connector is `blocked` | The compliance owner |
| 6 | **OI-03 identity**: who acts when no person is present (a scheduled load) | A decision. Today every flow has a user present and no service identity is accepted | The product owner and security lead |
| 7 | Contract lint (Spectral) | `quickstart.md` step 9a, recorded `not run` here (Spectral is not installed) | A person, **before G4 is approved** |

## Steps for a person (after 1 to 6 are decided)

1. Set the `CON2x_*` variables for the sandbox system in the sandbox environment (never a client tenant).
2. Run the contract parity check, then the fault checks of `test-strategy.md` T-FLT-01 to T-FLT-05 against the sandbox.
3. Record each result in the G5 pack's follow-up section.

No test here may use a real person, real address or real credential. The mock tokens are obvious fakes such as `test-token-not-a-secret`.

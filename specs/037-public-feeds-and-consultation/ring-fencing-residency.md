# Ring-fencing and residency assessment (D14): F-037

**Status**: draft for the compliance owner (G3). Triggered by the spec's governance flag "Adds a surface where a record can be seen: Yes (two feeds and each mock's status page)".

## 1. Surfaces added

| Surface | What can be seen | Who may see it | Control | Evidence (simulated, early warning only) |
|---|---|---|---|---|
| Feeds mock people read | directory changes (Network, General) | `MOCK-FEEDS-SERVICE-PERSONA` only | PF-01; `permittedViewers` | T-ACC-01, T-RFP-01 |
| Feeds mock policy and consultations reads | policy items, consultations (Network, General) | same | PF-01 | T-ACC-01, T-RFP-01 |
| Portal mock receipt read | receipt, status (lodger's scope, General) | `MOCK-PORTAL-SERVICE-PERSONA` only | PP-01 | T-ACC-01, T-RFP-01 |
| New mocks' status view (`GET /status`) and request log | counts, fault and feed mode, parameter, header and body field **names**, persona ids, paths with the receipt id redacted. No value, no item | a `MOCK-TEST-PERSONA` credential issued on the run (and in-process test code) | PF-08 / PP-07 | T-MCK-01, T-MCK-03 |
| F-002 status view of the same runs (`GET /v1/mock-runs/{runId}/status`, unchanged) | run state, fault mode, clock, F-002's own control-operation log | the run's own credential (**Observed**, `mock-control-server.ts` `handleRunOperation`) | F-002 | existing F-002 tests |
| Engine grant to the connector (ADR-F037-05) | a credential that reads one engine run as the service persona | in-process caller of `ScenarioRun.connectorAccess()` | one run only; never logged | T-ENG-03 |
| Connector results | items, in the caller's memory | the calling job (F-044, F-045) | the caller applies the hub's access rule when it creates a hub record (Decision Q2) | F-044, F-045 |

No hub screen, search, report, export, notification or AI source is added. The retail-facing identity is refused on every read (four probe sub-doors, CR-F037-02, T-RFP-01).

## 2. Scope and sensitivity

Every seed item has exactly one scope and a sensitivity (FS-ACC-03, FR-025): public items `network` / `general`; submissions the lodger's scope / `general`. Missing values fail the seed schema (fail closed, P7). Whether a seed item's scope carries to a hub record is F-044's and F-045's (Decision Q2).

## 3. Residency

| Component | Location | In Australia? |
|---|---|---|
| CON-15, CON-16 | the caller's process: workstation or CI now; UST Azure Australian region when hosted (F-011) | Yes |
| Feeds and portal mocks | loopback on the workstation or CI runner (own listeners) | Yes; synthetic data only |
| Settings file | repository | Yes |
| Real public sources | unknown (OI-03). Catalogue: "n/a (public data is read; nothing is sent)". The connector enables a source only when its recorded location is exactly `Australia` (FR-018). **Point for the compliance owner**: whether a public source outside Australia may be read when only `public` values are sent; until decided, the most restrictive rule applies (refused) | Not recorded |

`check_residency.py` is run for the pack (G3 pack §7).

## 4. Findings

- RF-F037-01 (open, compliance owner, before live): the location rule for real public sources (above).
- RF-F037-02 (open, catalogue owner and compliance owner, **a condition on G3**): OI-04 receipt-identifier class. `G2.yaml` `notes`: "Conditions carried to G3 (plan): OI-02 (SYS-023 purpose text and F-045 description change requests, product owner and catalogue owner) and OI-04 (receipt identifier class, catalogue owner and compliance owner) answered before the plan relies on them; until then the most restrictive reading applies." Until answered, the identifier is handled as not published: sent only in the read back to the issuing portal, never logged, only to the loopback mock, and CON-16 is not set to live (DEC-F037-16). The plan relies on no answer.
- Mock evidence is early warning only (NFR-INT-11, CF-21). Real evidence: the client's Test environment (SIM-SBX-03).

## Sources used

See `plan.md` "Sources used".

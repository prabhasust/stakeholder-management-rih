# NFR verification plan — F-009 (D05)

| NFR | Target (source) | How verified | Mode | Evidence |
|---|---|---|---|---|
| NFR-001 / NFR-SEC-A04 | Access change within one hour, measured from the start of the run that read the membership; elevation ends at the approved end with no delay; job control follows the same hour | TS-F009-CONF-02/03/04/08/09, JNR-01, MOV-01, ROLE-01..03, JOB-01..03 in simulated time; ELV-03 | Simulated; sandbox IT-02..04 by a person | Test report; sandbox record (F-036) |
| NFR-002 / NFR-UX-01, NFR-UX-09 | WCAG 2.1 AA; plain English, about Year 8 | Existing messages reused; one changed 503 message ("We can't confirm your access right now. Try again in a few minutes."); axe on refusal states | Simulated | TS-F009-MSG-01 |
| NFR-003 / NFR-SEC-D07, NFR-INT-09..11 | Synthetic only; no tenant or internet; mocks not proof | Offline config; pack checks; GTE-INT-06 statement in the G3 pack | Simulated | TS-F009-OFF-01, GEN-01 |
| NFR-SEC-A11 | Service identity, least permission | `Directory.Read.All` only, read only | Simulated + register | TS-F009-CON-04 |
| NFR-SEC-L01, L02 | Permission changes logged and sent to monitoring | One event per change at the SIEM mock; with replicas at least one and at most one per replica | Simulated | TS-F009-EVT-01, EVT-03 |
| NFR-SEC-L03, NFR-AVL-11 | Failures alert | One `flow.failed` → one "Flow failure" alert at 30 min, from the health check's own timer, when the directory is down or the pick-up has stopped | Simulated | TS-F009-HLT-01/02/05/06 |
| NFR-INT-03 | Retry, lose nothing, report failures | Retry of time-out, 429, 503, 504 only, honouring Retry-After; 502 reported, not retried; record kept on failure; each failure logged | Simulated | TS-F009-CON-02 |
| NFR-ARC-10 | Timing values are settings | Profile schema 1.3.0 and loader | Simulated | TS-F009-HLT-04 |
| NFR-RF-01, NFR-RF-03 | Ring fence after a move; no standing support access | Ring-fencing pack; elevation tests | Simulated (early warning) | TS-F009-RFP-01, ELV-01..08 |
| IA-11 / NFR-PERF-10 | Request limits with 50% headroom | Calculated in plan "Performance and reliability"; read counts logged | Simulated (counts) | TS-F009-PRF-01 |

No approved performance budget applies to the per-request confirmation (in-memory lookup). P12 is recorded as
not applicable, with the timing reported as early warning.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |

# NFR verification plan (D05): Assistant interface for other assistants (F-029)

**Ready for review (G3).** Owner and gate per row. Simulated evidence is early warning; sandbox rows are a person's.

| NFR | Target | How verified | Test | Owner | Gate | Status |
|---|---|---|---|---|---|---|
| NFR-001 (NFR-INT-09) | Suite passes with no tenant and no external system | Network blocked except loopback | T-OFFLINE-01 | Tech lead | G5 | Planned |
| NFR-002 (NFR-AI-01) | No processing outside Australia | Start refused unless location recorded Australia; simulated is loopback | T-MODE-01, T-MODE-02 | Architect | G5; sandbox T-HAND-03 | Planned; real location **open** |
| NFR-003 (NFR-INT-05) | Same contract result simulated and sandbox | Contract suite in both modes | T-CTR-01; T-HAND-05 | Tech lead | G5; sandbox | Simulated half planned |
| NFR-004 (NFR-PERF-05 **[Proposed]**) | ≥ 90% within 30 s | 20 C18 questions once each at normal mock speed | T-SPEED-01 | Tech lead | End-to-end pass before F-036 (P-01, WVR-PERF-01 record pending) | **Deferred**, not claimed |
| NFR-AI-05 | 0 leaks over 50 questions × 4 users | Permission pack through the interface | T-LEAK-03 | Security lead | G5 | Planned |
| NFR-AI-13 | No text kept; entry seven years | No text: T-LOG-03. Seven years: not enforced by any merged feature (DEC-F029-09) | T-LOG-03 | Security lead | G7 | Text: planned. Retention: **open**, not claimed |
| NFR-INT-08, NFR-INT-13 | Only approved classes leave | RCL and the received-field check | T-LEAK-04 | Security lead | G5 | Planned |
| NFR-INT-12 | No live without certification | Mode refusal | T-MODE-03 | Tech lead | G5 | Planned |
| NFR-RF-01, NFR-RF-04 | Interface in ring-fencing pack and probe | Surface list and probe door | T-FENCE-01, T-FENCE-02 | Security lead | G5 | Planned |
| NFR-SEC-A01, A03, L01 | Signed-in user only; least privilege; refusals logged | IFC-03 to IFC-07 | T-AUTH-01 to T-AUTH-08, T-FLT-03, T-LOG-02 | Security lead | G5 | Planned |
| NFR-SEC-L03 | Alert on a failed source check | F-019 path | T-WITH-01 | Security lead | G5 | Planned |
| NFR-AVL-10 | AI off or down gives a clear outcome; hub keeps working | F-019 outcomes | T-OFF-01, T-FLT-01 | Tech lead | G5 | Planned |
| SIM-MCK-14 | Mocks ready within 300 s | Started system | T-MOCK-01 | Tech lead | G5 | Planned |

**Name-check timing** (ADR-F029-04, data-model NCK-06): one read of `person` as the user, paged at 100. With the Local pack's 106 people that is two pages. **ASSUMPTION**: production allows a user at most 5,000 openable people, which is 50 pages. The read counts towards NFR-PERF-05 (it runs before F-019's 28,000 ms budget). It is stopped at 50 pages or 5,000 ms, and a stopped read answers nothing: 503 `unavailable` for the question, `ask_in_hub` for the reply (fail closed). T-NAME-01 measures and reports the read; T-NAME-05 checks the stop rule with a list one page over the limit and with a slow read; real timing is in P-01.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/029-assistant-interface-for-other/test-strategy.md` | this change | — |

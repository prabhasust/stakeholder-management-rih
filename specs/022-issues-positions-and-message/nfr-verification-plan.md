# NFR verification plan (D05): F-022

| NFR | Target | How verified in this feature | Mode | Evidence | Deferred part (carrier) |
|---|---|---|---|---|---|
| NFR-001 (NFR-PERF-02, -03) | 95% page loads ≤ 3 s; 95% searches ≤ 5 s | T-SPEED-01: one timed load per new page and per search on the Local pack (owner rule 7 Dec 2026, WVR-PERF-01, record pending) | simulated | Playwright timings in the G5 pack | Repeated-load and 200-user load at year-3 volumes: the end-to-end pass before F-036 (NFR-PERF-01, -09) |
| NFR-002 (NFR-UX-01, 04, 05, 06, 09) | WCAG 2.1 AA, keyboard, never colour alone, responsive, plain English | T-A11Y-01, T-KBD-01, T-WORDS-01 | simulated | axe report | Independent audit: F-036 |
| NFR-003 (NFR-SEC-D06) | Tamper test by each role | T-TAMPER-01 (9 roles + listed identities) | simulated; sandbox by a person | test report | Real store: sandbox (R-22-01) |
| NFR-004 (NFR-SEC-D07, NFR-INT-09 to -11) | Synthetic only; no tenant; mocks not proof | T-OFF-01, T-PACK-03; mock results labelled early warning | simulated | suite run | Real-service evidence: sandbox by a person |
| NFR-RF-01 | Ring fence on every surface | T-FENCE-01, T-FENCE-02, T-DRF-04, T-REL-01, T-RET-01 | simulated | ring-fencing pack | Re-run at release: F-036 |
| NFR-SEC-A03 | Separation of duties | T-APR-03 | simulated | test report | — |
| NFR-DAT-01, -06, -08, -10 | Audit; validation; review period setting; keyword search | T-AUDIT-01, T-ISS-01, T-APR-05, T-ISS-04, T-LIB-02 | simulated | test report | Seven-year retention: F-005, F-008 |

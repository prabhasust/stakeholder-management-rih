# NFR verification plan (D05): AI capture (inbound) (F-020)

**Ready for review (G3).** Every NFR the spec references has a target and a method. Test IDs are defined in `test-strategy.md`. **Simulated** = CI against the mocks (an agent may run it); **Sandbox** = run by a person against real services. Mock results are early warning only (NFR-INT-11): evidence for access rules and AI behaviour comes from the sandbox.

| NFR ID | Target (from NFR spec or feature spec) | How verified | Environment | When (task / gate) | Evidence location | Owner | Status |
|---|---|---|---|---|---|---|---|
| NFR-001 / NFR-INT-09 | Simulated suite builds and passes with no tenant and no external system | Whole F-020 suite with outbound network blocked | Simulated | Implement; G5 | T-OFFL-01 run output | Tech lead | Planned |
| NFR-002 / NFR-AI-01, NFR-ARC-01, NFR-ARC-02 | AI processing in Australia only | CON-11 refuses sandbox and live unless location `Australia` and cross-region movement off; `check_residency.py` | Simulated (block); Sandbox (location record) | Implement; before first sandbox run | T-MODE-01; location record (spec OI-04) | Security lead | Planned; location is a person's record |
| NFR-002 / NFR-AI-03 | Hub data never used to train a model | Reviewed: vendor terms (no test is possible in simulation) | Review | F-036 | F-036 vendor review | Product owner (reviewer) | Out of this feature (spec) |
| NFR-003 / NFR-PERF-02 | Review page within 3 s for 95%, without waiting for the proposal | Quick check only (WVR-PERF-01): 20 openings with the mock `slow` | Simulated | Implement; G5 | T-PERF-01 | Tech lead | Planned; full pass at F-036 |
| NFR-004 / NFR-AI-10 | Capture instructions and settings version-controlled, released through the pipeline | Instruction file versioned; version sent per request; settings in seed and profile | Simulated + review | Implement; G5 | T-VER-01; repository | Tech lead | Planned |
| NFR-AVL-10 | Capture works when AI is off or down | Open, confirm, dismiss with AI off, a field off and each fault mode | Simulated | Implement | T-OFF-01, T-OFF-03, T-FLT-01 to T-FLT-05 | Tech lead | Planned |
| NFR-INT-03 | No duplicates on retry or repeat | Reopen, retry, duplicate fault, concurrent calls, phase 2 rerun | Simulated | Implement | T-PRP-03, T-PRP-04, T-FLT-05, T-DRF-05 | Tech lead | Planned |
| NFR-AI-05 | The assistant acts with the user's access; nothing shown the user may not open | Checks PC-01 to PC-09; ring-fencing pack; canary sweep | Simulated (early warning); Sandbox (evidence) | Implement; sandbox by a person | T-CHK-01, T-RFP-01, T-CAN-01; T-SBX-01 | Security lead | Planned |
| NFR-AI-06 | Every AI value labelled and linked to its source | Contract validation; screen check | Simulated | Implement | T-LBL-01, T-SRC-01 | Tech lead | Planned |
| NFR-AI-08 | Hidden instructions in sources change nothing | 15 of 15 traps; extra activities and properties dropped | Simulated (early warning); Sandbox (evidence) | Implement; sandbox | T-INJ-01 to T-INJ-03; T-SBX-02 | Security lead | Planned |
| NFR-AI-09 | AI spend capped | Sandbox and live refused while no cap is in force (cap not built here, spec OI-03) | Simulated | Implement | T-MODE-01 | Product owner; cost owner | Condition: cap carrier F-034 |
| NFR-AI-13 | One security log entry per AI query (user, time, records used), no text | Entry count and content per outcome | Simulated | Implement | T-LOG-08, T-LOG-09 | Security lead | Planned |
| NFR-PRV-03 | Opted-out calendar content not read | Opted-out matched item: no read, no call | Simulated | Implement | T-SEND-04 | Compliance owner | Planned |
| NFR-PRV-04 | Opinion fields only to the column profile; reads logged | Sentiment row and value masked for U4; reads by U1 logged | Simulated | Implement | T-LOG-02, T-SEN-02, T-CHK-09 | Compliance owner | Planned |
| NFR-RF-01 | Ring-fencing holds on every surface | New surfaces in the pack; probe | Simulated (early warning); Sandbox (evidence) | Implement; G5 | T-RFP-01, T-CAN-01 | Security lead | Planned |
| NFR-UX-01, NFR-UX-04 | WCAG 2.1 AA; keyboard; screen reader reads the label | Keyboard path and axe on the AI states | Simulated (browser) | G5 round (WVR-E2E-01) | T-SCR-02, T-LBL-01 | Tech lead | Planned |
| NFR-UX-05, NFR-UX-06, NFR-UX-09 | Plain English; phone layout; consistent pattern | Pictures at 1440×900 and 390×844 compared with design-system §12.3 | Simulated (browser) | G5 | T-SCR-01, `evidence/screens/` | Product owner (reviewer) | Planned |
| NFR-SEC-D03 | Classification on every record and field | Every contract scalar has `x-data-class`; rows carry scope and sensitivity | Simulated | First implement task | T-CTR-01, T-LOG-01 | Tech lead | Planned |
| NFR-SEC-D07 | Synthetic test data only | Generator-made pack; safety checks | Simulated | Implement | T-PACK-02, T-PACK-04 | Tech lead | Planned |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/templates/D05-nfr-verification-plan.md` | 2.0.0 | `3e195de84995` |
| `specs/020-ai-capture-inbound/spec.md` | plan stage | `2551466407ce` |

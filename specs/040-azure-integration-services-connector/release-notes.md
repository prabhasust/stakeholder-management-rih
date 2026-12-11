# Release note (draft): F-040 Azure integration services connector

## What is new

- Connector CON-22 for Azure integration services: publish to a queue or topic, receive and settle, list held-aside messages, start a listed workflow. Simulated mode only; sandbox is refused until a person records its conditions; live is refused.
- A messaging mock with its seed (18 messages and 2 fault fixtures) and answer-key entries, started with the local system.
- CON-22 has its own service identity in the identity mock; the shared request limiter can be made without data classes.

**It sends nothing today**: the integration catalogue records no data class for SYS-020. No hub screen or service uses it yet.

## Not included, or only in part

| Id | State | Why, and who carries it |
|---|---|---|
| SIM-CON-09, NFR-INT-12 | out of scope | certification before live; the release that takes SYS-020 live |
| NFR-INT-02 | out of scope | live use needs approval first |
| SIM-MCK-02 | partial | hosting the mock hub is F-011's |
| SIM-MCK-09, IT-40 | partial | the sandbox half is run by a person |
| SIM-SBX-01, SIM-SBX-02 | partial | the sandbox is set up and run by a person |
| SIM-M365-03 | not applicable | the connector creates no change notification |
| SIM-M365-06 | out of scope | correcting a mock after a sandbox difference; F-036 runs the comparison |
| IT-127 | out of scope | the full "nothing leaves on its own" run is F-036 |
| NFR-INT-13 | partial | the connector's part; the full run is F-036 |
| NFR-PERF-10 | partial | headroom is measured at F-036 (Q7) |
| SYN-EXT-05 | not applicable | a named product, not a stand-in |
| SYN-SEED-06 | out of scope | the assistant mock's seed (F-019) |
| SYN-CHK-08 | not applicable | the seed's volume is the exact count of FR-025 |
| FS O20 | out of scope | no hub function for CON-22 yet |
| Manifest decisions 1 and 5 | not applicable | no AI output; a message carries no name |

## For a person

- Sandbox: `sandbox-handoff.md`.
- OI-F040-07: no semantics mapping specification for SYS-020 exists; `data-model.md` §5 is the only written mapping.
- Contract lint was not run (Spectral is not installed); its 5 `srih-errors-use-problem-details` errors are recorded exceptions (the contract copies the vendor's error shapes).
- F-004's identity contract changed (a second client) and needs re-approval.

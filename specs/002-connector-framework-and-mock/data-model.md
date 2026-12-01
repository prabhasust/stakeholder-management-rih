# Data Model

**Source:** F-002 FR-001 to FR-018.

No Dataverse table, persistent store or business-record copy is introduced.

| Entity | Fields | Relationships | Scope and sensitivity |
|---|---|---|---|
| ConnectorCall | operation, caller identity reference, request identifier, data classes, attempt count | Has one ConnectorMode | Synthetic or metadata only in F-002 |
| ConnectorResult | status, shared error category, retry guidance, duration | Belongs to ConnectorCall | `security`; no payload |
| ConnectorError | shared category from FR-001 | Replaces target-specific text | `security`; payload-free |
| ConnectorMode | simulated, sandbox, live | Applies to a connector | `security` |
| RequestIdentifier | UUID v4 value, optional caller-supplied correlation identifier | Appears on calls and diagnostics | `security`; no personal identifier; collisions are refused |
| MockRun | run identifier, persona, seed, fault mode, state | Isolated from every other run | Synthetic and in-memory only |
| MockSeed | synthetic fields and classifications | Loaded into one run | No real person or address |
| MockPersona | Approved persona identifier, scope, sensitivity, run-bound opaque mock credential | Issued in MockToken | `security`; synthetic and reserved under the mock-only credential format |
| MockRequestLog | request identifier, field names, classes, outcome | Belongs to one run | `security`; values excluded |
| FaultMode | down, slow, throttled, bad_data, duplicate | Applied to one run | `security` metadata |

**State transitions:** `MockRun: created -> ready -> fault-active -> reset -> ready -> ended`. A failed start or contract mismatch produces `failed` and never becomes ready. Reset affects only the selected run.

**Mode transition:** Live selection requires human certification and eligible client configuration. It cannot be activated by shared code or mocks.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-002 spec | Feedback-applied draft, 2026-12-01 | `2f74236774ef` |
| Synthetic Data Specification | v1.3 | `dcb73641ab2f` |
| Connector framework standard | v2.7.0 | `9ec22835bc2e` |

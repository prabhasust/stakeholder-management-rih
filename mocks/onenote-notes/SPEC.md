# Notes mock (SYS-005) — test only

The approved specification is `S/mock-specifications/notes-mock.md`, where S is `specs/033-migration-import-and-knowledge/`. The interface it copies is `S/contracts/onenote-graph.openapi.yaml`. This folder builds the mock; it is never deployed to a client (FR-046, SIM-MCK-18).

| File | What it holds |
|---|---|
| `server.ts` | The HTTPS server (TLS 1.2 or higher, loopback, port 3453; DEC-F033-MERGE-01 moved it off 3449), the five read routes, run creation, reset and the test views |
| `notebook-store.ts` | One run's notebooks, sections and pages, built from `data/synthetic/seeds/sys-005.json`, dates re-based; read-only |
| `access-rules.ts` | ON-01 and ON-02 (who sees what, and with which role); the delegated-token check of ON-03 is the Outlook mocks' helper |
| `faults.ts`, `self-throttle.ts` | The Outlook mocks' fault replies and self-throttle, re-exported (one copy); `faults.ts` adds the HTML page reply |
| `description.ts` | The machine-readable description TS-34 checks |

The mock key of the task text is the run-bound token each run issues per seeded user (ON-03); a token from a real identity service is a 401 (ASSUMPTION in `implementation-notes.md`). Fault mode `down` answers 503 rather than refusing the connection, as the Outlook mocks do. No route changes state, so reset only clears the request log and rebuilds the store from the seed.

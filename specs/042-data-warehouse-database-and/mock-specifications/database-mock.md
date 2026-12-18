# Mock service specification (D15): database mock

Copied to `mocks/reference-database/SPEC.md` at implement. **Status**: Proposal for G3.

## 1. Identity

| Field | Value |
|---|---|
| Mock name | Database mock (`mocks/reference-database/`, HTTPS 127.0.0.1:3449) |
| Stands in for | `SYS-025` Database: a client database the hub reads reference data from (SIM A8), a generic stand-in (A7) |
| Serves connector | `CON-25` |
| Wave | 3 |
| Version of this mock | 1.0.0 |
| Interface it copies | SIM v1.5 §5.11 (a typical read-only paged database API with named queries) |

## 2. Operations offered

| Operation | Address and method it copies | Notes |
|---|---|---|
| `readReferenceTable` | `GET /db/reference/{table}?after=` | 50 a page; per-run cursors (DB-03) |
| `runNamedQuery` | `POST /db/queries/{name}` | Only `sites-for-project` and `projects-by-storyline`; free text refused (DB-02) |
| Status, Description | `GET /_srih/status`, `GET /_srih/description` | "SIMULATED DATA" |

There is no write operation. Contract file: `contracts/reference-database.openapi.yaml`.

## 3. State and seed

| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| 300 reference rows (60 projects, 240 sites) | `sys-025` (SYN 8.3 Database row; A-06 mix) | Seed |
| Cursors issued in the run | None | Cleared (an old cursor gives `cursor_unknown`) |
| Run settings: `approvedDataClasses`, `accessFilterOff` (test only, A-09) | Test only | Defaults (`[]`, `false`) |

## 4. Access copy

| Rule copied | How |
|---|---|
| WM-01: signed-in person's token for this mock only | As the warehouse mock, with `aud` = `urn:srih:mock:database` (401); no hub role: 403 |
| DB-01: rows the person may see | `userMaySee(user, row.scope, row.sensitivity)` from `data/synthetic/seed-access.ts` (the data-side mirror of `canSee`). Turned off only by `accessFilterOff` |
| DB-02: named queries with declared parameters only | The contract's schemas, with `additionalProperties: false` |

## 5. Fault modes

| Mode | Behaviour |
|---|---|
| Down | 503 |
| Slow | 10,000 ms delay |
| Throttled | 429, Retry-After 30 |
| Bad data | 502 malformed body |
| Duplicate | One row repeated on the page |

## 6. What this mock leaves out

| Left out | Why it matters | Confirmed by |
|---|---|---|
| Real query engine, real schema, real cursor lifetime | Named queries must be rewritten against the real schema | A person, when a product is named |
| Real latency and limits | NFR-PERF-02 budget share (P-05) | End-to-end pass and product evidence |
| The database's own permission model | The mock's DB-01 is a copy (CF-21) | Product evidence |
| Processing location | NFR-ARC-02 | OI-01 |

## 7. Safety checks

- [ ] Holds synthetic data only. Sites are at suburb or facility level, never a premises (A-02, REG-009)
- [ ] Accepts mock tokens only; refuses a real token
- [ ] Lives under `mocks/`; not deployable
- [ ] Starts with the other mocks from one command, offline
- [ ] "SIMULATED DATA" marker on status

## 8. Tests

| Test | Result |
|---|---|
| Connector contract tests pass against the mock | T-CTR-01 |
| Each fault mode behaves as specified | T-MCK-02, T-FLT-* |
| A real-looking token is refused | T-ID-02 |
| Sandbox parity | Not applicable: no sandbox exists |

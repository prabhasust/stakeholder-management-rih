# Mock specification (D15) — notes mock (SYS-005)

**Ready for review (G3).** `mocks/onenote-notes/`; test-only, never deployed to a client (FR-046). Machine-readable
description `mocks/onenote-notes/description.ts`, checked by TS-34. Layout as `mocks/outlook-mail/` (F-017):
`server.ts`, `notebook-store.ts`, `access-rules.ts`, `faults.ts`, `self-throttle.ts`, `description.ts`.

| Field | Value |
|---|---|
| Mock version | 1.0.0 |
| Copies | Microsoft Graph v1.0 OneNote read slice (`contracts/onenote-graph.openapi.yaml` 1.0.0) [Confirm] |
| Address | `https://127.0.0.1:3449/v1.0` (override `ONENOTE_NOTES_MOCK_PORT`); TLS 1.2 minimum; shared `.local/tls` certificate |
| Started by | `npm run start:local` (part `onenote-notes`, after `outlook-calendar`); the generic `mock-SYS-005` part is removed (ADR-F033-07) |
| Seed | `data/synthetic/seeds/sys-005.json` via F-002 `loadMockSeed` (refuses another pack version, FR-048) |
| Tokens | only run-bound tokens it issued per seeded user (`MockRunManager.issueCredential`); a token from a real identity service is refused 401; `x-mock-token-kind` must be `delegated` (403 otherwise) |

## State per run

Notebooks, sections and pages per seed item; each notebook has an owner and a `userRole` per permitted viewer. Dates
re-based at load (start time − `calendarAnchorT`). Reset returns the seed state (SIM-MCK-06, SIM-MCK-15). Read-only:
no route changes state.

## Business rules it applies (copy of the access rules; early warning only)

- **ON-01** A notebook, section or page is returned only to a seeded user in its `permittedViewers`; anyone else gets
  404 with the same body as a missing id.
- **ON-02** `listNotebooks` returns, per caller, the notebooks they can reach with their `userRole` (`Owner` for the
  owner; `Contributor` or `Reader` for a shared viewer), as Graph does; the connector, not the mock, keeps owned ones.
- **ON-03** Token: issued by this run, delegated kind.
- **ON-04** `/me` paths only; any other path 404.
- **ON-05** Self-throttle 30 requests per user per 1,000 ms → 429 `Retry-After: 1` (F-017 OM-06 value, P-05 there).
- **ON-06** Content returned unchanged, never acted on (injection traps, SIM-DAT-07).

## Fault modes (F-002, SIM-MCK-05)

| Mode | Reply |
|---|---|
| down | connection refused (503 at the control layer, as F-017) |
| slow | 10,000 ms delay, then the normal reply |
| throttled | 429 with `Retry-After` |
| bad data | the `FAULT-SYS-005-MALFORMED` fixture in place of the page content |
| duplicate | the asked page listed twice from `FAULT-SYS-005-DUPLICATE` (same `id`) |

## What it leaves out (SIM-M365-05)

Create, change, copy, move and delete of notebooks, sections and pages; page images and attachments as files (only
their tags in the HTML); OneNote change notifications (neither connector uses them); search; site and group notebooks;
the scope claim check on the token; real throttling limits.

## Status view and request log

F-002 status view: counts of requests by operation and outcome, fault mode, run id — **no title, text or name**
(P-03). F-002 `MockRequestLog`: request id (from `client-request-id`), operation, outcome, origin.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/033-migration-import-and-knowledge/spec.md` | G2-approved | `92cc668ae574` |
| `governance/baseline/integration-simulation-spec.md` (SIM-MCK, SIM-M365, §5.16) | v1.5 | `8c40d051c99b` |

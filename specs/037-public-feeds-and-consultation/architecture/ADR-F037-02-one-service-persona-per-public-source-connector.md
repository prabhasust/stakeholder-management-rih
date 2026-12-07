# ADR-F037-02: One fixed service persona per public-source connector

**Status**: Proposed (architect and security lead, G3). **Date**: 2026-12-08. **Feature**: F-037. **Decision**: DEC-F037-02. **Change request**: CR-F037-01 (additive change to F-002's `mocks/shared/persona.ts`).

## Context

SIM 3.2 (row "CON-15, CON-16 Public sources") and SIM-CON-06 say both connectors act as the service, because public data is read on a schedule with no user present (FR-009). Decision Q2 says each mock lets only the reading connector's service identity read, and refuses every other caller (FR-023). F-002's fixed personas already include service personas added by later features (`MOCK-RECORDS-SERVICE-PERSONA`, `MOCK-RECORDS-DIRECTORY-SYNC-PERSONA`, `MOCK-RECORDS-AUDIT-PERSONA`; **Observed**).

## Decision

- Add `MOCK-FEEDS-SERVICE-PERSONA` (CON-15) and `MOCK-PORTAL-SERVICE-PERSONA` (CON-16) to `FIXED_PERSONAS`, with exported constants of the same name.
- The start command creates the feeds run for `MOCK-FEEDS-SERVICE-PERSONA` on `sys-013` and the portal run for `MOCK-PORTAL-SERVICE-PERSONA` on `sys-023`. The connector's simulated `ServiceCredentialSource` issues the persona a credential **on** the run (`issueFixedPersonaCredential`), which is what the mock accepts (ADR-F037-01).
- Seed items name exactly one viewer: the reading persona (`data-model.md` §3). The mocks use F-002's `filterByPermittedViewers`, and refuse any other persona of the run with 403 before reading.
- Lodging at the portal is allowed only for a seeded hub user's credential on the portal run (`MockRunManager.issueCredential`), or through the engine intake, which maps one named simulation-cast person to a seeded hub user (portal mock specification). Every fixed persona, `MOCK-PORTAL-SERVICE-PERSONA` included, gets 403 `hub_identity_lodging_refused` (FR-006).
- In live mode each connector would use the client's managed identity with read-only rights on the approved sources. That is not built (live is out of scope) and is recorded in each connector specification §4.

## Consequences

- Least privilege: the feeds identity cannot read the portal and the reverse. No Graph scope and no Entra application is added (`check_graph_scopes.py` unaffected).
- F-002's persona list gains two entries: an additive change, with no existing persona altered.

## Alternatives considered

1. `MOCK-BACKGROUND-SERVICE-PERSONA` for both: broader than needed (NFR-SEC-A11).
2. The identity mock's client-credentials flow: serves CON-01 only; widening it changes F-004.

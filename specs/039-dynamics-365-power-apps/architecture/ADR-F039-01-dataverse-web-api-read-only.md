# ADR-F039-01 — CON-19 and CON-21 read through the Dataverse Web API, read only, with one shared client and no SDK

- **Status:** proposed (accepted only by the architect at G3)
- **Requirements driving it:** FR-001, FR-007, FR-009, FR-011, FR-015, FR-016, FR-024; SIM 5.13, SIM 5.17; IA-02, IA-09, IA-13, IA-15; MS-01, MS-10, MS-18, MS-35
- **Context:** Dynamics 365 accounts and contacts, and the table behind a Power Pages site, are all Dataverse tables. CON-08 (F-005) already speaks the Dataverse Web API v9.2 (**Observed** `connectors/record-store/web-api-client.ts`). The records mock already parses OData (`mocks/record-store/odata-query.ts`, `reply.ts`). Connectors may not import one another (`connectors-are-independent`). P3 asks for one definition of each shared concept. The radar lists Dynamics 365 and Power Pages as `trial`, `proposed`.
- **Options considered:**
  1. **One shared read-only client in `connectors/shared/dataverse-read-client.ts`, used by CON-19 and CON-21.**
     - Pros: one place for TLS, the request id, paging and the same-origin rule; GET only, so neither connector can write.
     - Cons: a new shared module. CON-08 keeps its own client (two Dataverse clients).
     - Cost: small. Risk: low.
  2. **Each connector writes its own client.**
     - Pros: no shared change.
     - Cons: two copies of the same paging and safety rules, which P3 warns against.
  3. **Move CON-08's client to shared and use it for all three.**
     - Pros: one client.
     - Cons: changes merged F-005 code and its tests for no F-039 requirement; CON-08's client also writes.
     - Risk: medium.
  4. **A vendor SDK** (for example the Dataverse client for Node).
     - Cons: not on the radar (P15); adds a package.
- **Decision:** option 1. Both mocks import the records mock's OData helpers in place. Mocks may import mocks; no dependency rule forbids it. The client:
  - sends GET only, with `$select` of the mapped columns;
  - uses `Prefer: odata.maxpagesize`, follows `@odata.nextLink` only on the same origin, and caps the number of pages;
  - sends `x-ms-client-request-id` and `OData-Version: 4.0`;
  - requires TLS 1.2 or higher and caps the reply at 4 MiB.
- **Consequences:**
  - **Security**: no write path exists in either connector, by construction. A reply cannot redirect the connector (same-origin rule).
  - **Data**: only mapped columns are asked for (MS-10).
  - **Cost**: none.
  - **Run**: the paging cap bounds each call.
  - **Lock-in**: the documented Microsoft interface only.
  - **Open**: vendor facts marked [Confirm] are checked by a person before sandbox (DEC-F039-12).
- **Reversal:** delete the shared module with the two connectors (revert the merge). No data or store depends on it.
- **Sources:** `governance/standards/integration-architecture-standard.md` 2.7.0 (`7b5197993ef7`); `m365-power-platform-guardrails.md` (`8e4df2fc3e55`); `technology-radar.yaml` 2.7.0 (`9f509be5d13a`); SIM v1.5 (`8c40d051c99b`).

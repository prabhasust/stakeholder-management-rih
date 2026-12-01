# ADR-002 — The records mock copies the Dataverse Web API from one contract file

- **Status:** proposed (the architect accepts at G3)
- **Requirements driving it:** FR-007, FR-030, FR-031; SIM-M365-01, SIM-CON-03, SIM-MCK-01; CF-19, CF-13
- **Context:** The connector must need no change between simulated and sandbox mode. F-002's generic mock route (`POST /v1/mock-runs/{id}/operation`) cannot copy Dataverse addresses, columns, paging, versions or errors. The hub's own API conventions (API-04, API-06, API-07, API-10) differ from the vendor's.
- **Options considered:**
  - **A. Copy the Web API slice CON-08 uses** in `mocks/record-store/`, served over HTTPS on loopback in the same process and run manager as F-002's mock-control. Pros: parity; one contract for both sides. Cons: an OData subset to maintain.
  - **B. Hub-shaped mock** behind the generic route. Pros: little code. Cons: breaks SIM-M365-01; the connector would branch on mode.
  - **C. Dev Proxy** — simulates Graph responses, not Dataverse state and rules.
- **Decision:** A. The contract `record-store-webapi.openapi.yaml` is the vendor's conventions; the hub's API-04/06/07/10 do not apply to a consumed vendor interface (the baseline SIM-M365-01 ranks above the proposed standard, A4 order of authority). Items to confirm against Microsoft Learn are DEC-F005-15.
- **Consequences:** security — mock tokens only, TLS ≥ 1.2; data — synthetic only; cost — effort; run — none (never deployed); lock-in — none beyond the target's own interface.
- **Reversal:** none expected; if the vendor interface changes, the contract version and the mock change together (IA-14).
- **Sources:** SIM v1.5 (`8c40d051c99b`); api-contract-standard 2.4.0 (`48086e869ec3`); connector-framework-standard 2.7.0 (`9ec22835bc2e`).

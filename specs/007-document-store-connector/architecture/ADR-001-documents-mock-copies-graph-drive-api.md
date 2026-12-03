# ADR-001 — CON-05 and the documents mock use the Microsoft Graph v1.0 drive API from one contract file

- **Status:** proposed (the architect accepts at G3).
- **Requirements driving it:** FR-002, FR-012, FR-020, FR-021; SIM-M365-01, SIM-CON-03, SIM-MCK-01; CF-19; MS-06.
- **Context:** CON-05 needs files, folders, permissions and libraries in SharePoint Online (SYS-004). Microsoft offers two interfaces: Graph v1.0 (`/drives/{driveId}/items/{itemId}`) and SharePoint REST (`/_api/web`). The permission register is written in Graph scopes; CON-12 (F-008, **Observed** on `sdd/F-008` at `952834f3e680`) addresses files as Graph `{driveId, itemId}`, which is the pointer D3 chose.
- **Options considered:**
  - **A. Graph v1.0 drive API**, one OpenAPI slice (`contracts/document-store-graph.openapi.yaml`) read by the connector's contract tests and by the mock. Pros: same token audience and addressing as CON-12; the register already speaks Graph; one contract. Cons: granting a group on a folder through Graph (`invite`) must be confirmed [Confirm].
  - **B. SharePoint REST.** Pros: full permission control. Cons: a second token audience (the site host), a second contract shape, and a mismatch with CON-12's ids.
  - **C. A vendor SDK.** Cons: a new dependency for about fifteen calls (P3, P15).
- **Decision:** A, with `node:https` and the existing `ajv` validation (F-005 ADR-003). If the [Confirm] check shows a folder permission cannot be set through Graph, folder set-up alone moves to SharePoint REST by a change to this ADR; the user-facing operations stay on Graph.
- **Consequences:** the mock serves the Graph paths under `/v1.0` on its own loopback port; the connector needs no change between simulated and sandbox mode except the address setting (CF-19). No new package.
- **Reversal:** revert the merge; nothing outside the repository changes.
- **Sources:** SIM v1.5 (`8c40d051c99b`); `graph-permission-register.yaml` 2.7.0 (`d3ee08d550c9`); connector framework standard 2.7.0 (`9ec22835bc2e`).

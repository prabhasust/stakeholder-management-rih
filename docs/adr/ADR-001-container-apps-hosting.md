# ADR-001 — Azure Container Apps hosts the web app, BFF, background service and mock hub

- **Status:** Accepted by the product owner, as architect, when the plan was approved at G3 (recorded in specs/011-azure-hosting-as-code/review/tasks-feedback-1.md)
- **Requirements driving it:** FR-001, FR-011, FR-012, FR-015, FR-017, FR-021; AZ-05, AZ-08, AZ-16, AZ-18; NFR open item N19
- **Context:** The Azure hosting standard leaves the service choice for each component to an ADR (N19). The radar lists "Container Apps, App Service or Functions" (technology-radar.yaml 2.7.0, trial, proposed). The components must use managed identities, be unreachable from the internet except through one entry point, scale down outside working hours, and expose health endpoints.
- **Options considered:**
  - **A. Container Apps, workload profiles environment, Consumption profile.** Pros: one model for all four components; scale to zero with a cron rule (FR-015 without extra automation); internal ingress per app; user-assigned identities; key vault secret references; health probes; inbound private endpoint for the mock hub. Cons: needs container images (deployment feature, D-03); platform outbound routes RT-09. Cost: usage-based (C-01). Risk: inbound private endpoint behaviour to verify in sandbox (S-09).
  - **B. App Service.** Pros: mature; built-in TLS and auth. Cons: an always-running plan per environment (no scale to zero), so FO-13 needs extra automation; separate model for the background service. Cost: fixed plan hours.
  - **C. Functions.** Pros: event-driven fit for the background service. Cons: not a fit for the web app and BFF, so two hosting models.
- **Decision:** A. One model, the lowest idle cost, and every rule met by configuration.
- **Consequences:** Security: internal ingress and managed identities by default. Data: no store (FR-019). Cost: C-01 usage plus a registry per environment (C-07). Run and support: one way to deploy and observe. Lock-in: images are standard OCI images, portable to another container host.
- **Reversal:** replace `component.bicep` and `container-apps-environment.bicep`; images and profile unchanged. Moderate effort, no data migration.
- **Sources:** azure-hosting-standard.md 2.7.0 (`956cd05f974a`); technology-radar.yaml 2.7.0 (`9f509be5d13a`); research R-01.

# ADR-002 — One regional Application Gateway v2 per environment is the published entry point

- **Status:** Accepted by the product owner, as architect, when the plan was approved at G3 (recorded in specs/011-azure-hosting-as-code/review/tasks-feedback-1.md)
- **Requirements driving it:** FR-006, FR-012, FR-013; AZ-02, AZ-08, AZ-10; NFR-SEC-N01, NFR-SEC-D01, NFR-SEC-D08
- **Context:** Each environment publishes exactly one entry point serving the web app and the BFF, refusing protocols below TLS 1.2 and serving the web app's content security policy. Every resource must be in an Australian region. The radar does not list an HTTP gateway other than API Management ("only if the plan needs a gateway"), so this choice needs an ADR (P15).
- **Options considered:**
  - **A. Application Gateway v2 (Standard_v2 or WAF_v2).** Pros: regional, so in the profile's Australian region; explicit TLS policy; path routing to two internal apps; same design in both postures. Cons: fixed hourly cost, no scale to zero (C-04); needs a certificate in the key vault and a host name. Risk: low; well-established pattern.
  - **B. Azure Front Door.** Refused: a global service whose edge locations process traffic outside Australia (AZ-02, NFR-ARC-02).
  - **C. External ingress on one container app.** Pros: no gateway cost; platform certificate. Cons: no routing across apps without a preview feature, so one component would proxy the other (mixes web app and BFF, P4).
  - **D. API Management.** Pros: on the radar. Cons: built for APIs, not for serving a web app; higher tier needed for private networking; more cost.
- **Decision:** A. The host name is a named reference; the certificate is imported by a person into the environment's key vault and read by the gateway's managed identity. Because the vault and the gateway are created together, the environment is described in two passes: the entry point is described only once the certificate is imported (plan PD-10).
- **Consequences:** Security: one public IP per environment; TLS 1.2 minimum; WAF available by size. Cost: C-04, C-05, the largest fixed lines. Run: certificate renewal is a task of the UST platform owner (AZ-06 rotation). The gateway reaches the internal web app and BFF by name through a private DNS zone for the Container Apps environment's default domain, in both postures (research R-14; PD-02 accepts its `global` location). Lock-in: low.
- **Reversal:** replace `entry-point.bicep`; no change to components or profile except `resourceSizes.entryPoint*`.
- **Sources:** azure-hosting-standard.md 2.7.0 (`956cd05f974a`); technology-radar.yaml 2.7.0 (`9f509be5d13a`); research R-02.

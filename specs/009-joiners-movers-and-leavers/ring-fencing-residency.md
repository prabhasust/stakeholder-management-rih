# Ring-fencing and residency assessment — F-009 (D14, draft)

**Status**: Draft for the compliance owner (read-only assessment; the owner decides). Triggered by the governance
flag "Adds a surface where a record can be seen: Yes (changes who sees records on every existing surface)".

## Ring-fencing

| Surface (exists when F-009 is built) | How the mover, leaver and clearance change applies | Test |
|---|---|---|
| Every `/api` route (F-004, F-010 `/api/me`) | Confirmed groups before any decision | TS-F009-CONF-01 to CONF-07 |
| Records: read, list, search, change feed, export, direct identifier (F-005 gateway, F-006 access layer) | F-006 `accessOf` on confirmed groups; same 404 for hidden and missing | TS-F009-MOV-01, ROLE-03, RFP-01 |
| Documents (F-007 gateway) | Parent record's scope and sensitivity checked against confirmed access before CON-05; same 404. Support administrators: documents only through F-008's check (`supportAccessFor`), as records | TS-F009-MOV-02, ELV-01, ELV-02 |
| F-006 allowed areas, settings, access log, access report export, impact preview | F-006 decides on confirmed groups | TS-F009-RFP-01 (each surface in `ring-fencing-surfaces.ts`) |
| F-008 elevation routes, access report, end early | Decided on confirmed groups; support administrators' business access only through the check | TS-F009-ELV-01 to ELV-08, RFP-01 |
| Background job actions and job-control reads (F-012 manual trigger, send back, discard, run history, held-aside list and content; F-006 job-action decision) | **Routed through the backend** (DEC-F009-04 option (b), decided by the product owner as security lead and architect, 2026-12-04). The backend's job-control relay applies `confirmMembership`, then the F-006 job-action decision (or the role check for reads) on **confirmed** groups, and forwards only when both allow. A leaver or mover administrator is refused within the hour like every other request; nothing is forwarded. The background service still decides again on its own (F-012, F-006 unchanged). When hosted, F-012's interface is reachable only from the backend (F-012 contract; F-011 private network) | TS-F009-JOB-01, JOB-02, JOB-03, JOB-04 |
| Reports, AI answers, notifications | Not built yet; each later feature adds the mover case to the ring-fencing pack (spec FR-005; DC-05) | Their features |

No ring-fencing rule is weakened (P7): every surface above, job control included, decides on the confirmed groups.
No waiver is needed. A partial or stale read never widens access (fail closed).

## Residency

| Component | Data | Location | In Australia? |
|---|---|---|---|
| Backend with membership record and pick-up | `general-personal`, `security` | Workstation or CI now; UST Azure `australiaeast` when hosted (F-011) | Yes |
| SYS-001 Entra ID (sandbox Evo-Sim; client tenant in live) | `general-personal` | Catalogue placeholder `<confirm tenant location; must be Australia>` | **To confirm** by the catalogue owner (REG-002), as for F-004 |
| SYS-011 security monitoring tool | `security` | Decided by F-008 | As F-008 |
| F-012 background service (job-control relay target) | As F-012 | Loopback now; UST Azure `australiaeast` when hosted (F-011), private network | Yes |
| Identity, PAM, SIEM mocks | Synthetic | Loopback | Yes (no hub data) |
| Generator and seeds | Synthetic | Repository / workstation | Yes |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `967b17b44fea` |
| `infra/profiles/ust-internal.proposed.profile.json` | F-011 | `9a65edb2c415` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml` | 1.0.0 | `22db4c831cae` |

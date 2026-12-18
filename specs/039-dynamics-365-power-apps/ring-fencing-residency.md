# Ring-fencing and data residency assessment (D14): F-039

**Needs input.** Draft findings by the planning agent, 2026-12-18. The spec's governance flag "adds a surface where a record can be seen" is Yes (the Power App door, CON-20; Dynamics 365 reads returned to hub callers). This document states findings with evidence. It never says an obligation is met; the compliance owner decides in section 5.

## 1. Surfaces

| Surface | Role | Action | Scope | Sensitivity | Column security | Refusal test |
|---|---|---|---|---|---|---|
| Power App: `list-stakeholders`, `read-person`, `read-organisation`, `list-organisation-people` (app-action routes) | The caller's hub role, through the web app's own handler | `view` | The caller's scopes; additionally **no** ring-fenced scope (PAR-01) | The caller's clearance; additionally **no** `restricted` (PAR-01) | Masked fields dropped (PAR-03); `opinion` and `restricted` fields dropped (PAR-02) | T-IT116, T-IT116-VIEW, T-CAN-01, T-CALLER-01 to 05 |
| Ordinary web routes and Dynamics routes called with a Power App token or any unlisted client's token (`unknown`) | — | — | — | — | — | T-CALLER-01, T-CALLER-06 (refused) |
| Dynamics 365 accounts and contacts (`/api/v1/dynamics/*`) | Any hub user | Read, as the user in Dynamics 365 | Dynamics 365's own rules (mock: the seed's `permittedViewers`) | as Dynamics 365 | Only mapped work-detail columns | T-IT69, T-IT69-VIEW, T-MCK-03 |
| Portal submissions | No user; the service identity, background service only | Read | Not a hub record; no hub scope applies | `general` | Only mapped columns | T-IT117, T-IT117-VIEW |

## 2. Leak checks

| Check | Result (finding) | Evidence |
|---|---|---|
| Counts, totals and "n more" hints do not reveal hidden records | Planned: no count in any reply. `nextCursor` is the reused handler's own. A record removed by PAR-01 or PAR-06 is not counted | T-PAR-01 |
| Error messages do not confirm a hidden record exists | Planned: one 404 body for hidden and missing (Dynamics and app actions); one 403 body for every app-action refusal cause | T-MCK-03, T-CALLER-03 |
| Search suggestions and recent items respect access | Not applicable: no search or recent-items surface is added | — |
| AI answers cite only records the user may open | Not applicable: no AI | — |
| Administrators and support staff gain no standing access | Planned: no new role; `support_admin` (SEED-USER-006) is among the refused callers in the script | T-IT116 |
| Access log and "who saw what" report cover the new records | **Finding F-2**: app-action reads go through the reused handler, which writes F-006's access log as for the web app. The Dynamics reads are not hub records and are not in the hub's access log; Dynamics 365 keeps its own | T-IT116 checks the access-log entries for ring-fenced reads |

## 3. Where the data goes

| Component | Catalogue or radar entry | Data classes | Processing location | In Australia? |
|---|---|---|---|---|
| SYS-015 Dynamics 365 | catalogue `residency: "<must be Australia>"`; radar `trial` | none approved | **Not recorded** (OI-01) | Unknown: CON-19 refused in every mode |
| SYS-019 Power Pages site | catalogue placeholder; radar `trial` | none approved | **Not recorded** (OI-01) | Unknown: CON-21 refused in every mode |
| SYS-024 Power Apps | catalogue "Australia geography"; radar `trial` | none approved | Australia geography | Yes; replies hold no record content until classes are approved |
| BFF, connectors, background service, handed-on store | radar backend runtime | as above; identifiers | Workstation or CI now; UST Azure Australian region when hosted (F-011) | Yes |
| Three mocks | mock services (simulation only) | synthetic | Loopback | Yes (no hub data) |
| Build-time writer (coding agent) of the submission templates | WVR-002 | synthetic only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data |

## 4. Findings

| ID | Severity | Finding | Requirement ID | Evidence |
|---|---|---|---|---|
| F-1 | High (before the change) | The BFF cannot tell a Power App token from the web app's. Without ADR-F039-03 a Power App could read ring-fenced and restricted content through web routes | FR-006, NFR-RF-01, REG-001 | R-10 (Observed); T-CALLER-01, T-CALLER-05 to 07 (fail closed: only `web-app` accepted on web routes) |
| F-2 | Low | Dynamics 365 reads are not in the hub's access log (not hub records) | NFR-RF-05 | §2 |
| F-3 | Medium | The location of SYS-015 and SYS-019 is not recorded; refused until OI-01 | NFR-ARC-02, REG-002 | T-LOC-01 |
| F-4 | Medium | The per-address rate limit is shared across Power App users in sandbox and live | NFR-SEC (availability) | DEC-F039-14 |
| F-5 | Info | Mock access results are early warning only; evidence comes from sandbox or the client's Test environment | NFR-INT-11, SIM-MCK-16 | test strategy "By a person" |

## 5. Decision (compliance owner only)

- Ring-fencing rules version used:
- Obligations considered (REG IDs): REG-001, REG-002, REG-003, REG-009 (applicability open)
- Conditions:
- Decision: Accepted / Accepted with conditions / Not accepted
- Name and date:

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/039-dynamics-365-power-apps/spec.md` | G2 | `8e0acd978bf1` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |

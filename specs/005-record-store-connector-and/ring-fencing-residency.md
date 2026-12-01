# Ring-fencing and data residency assessment — F-005 (D14)

**Status**: Needs input — drafted by the agent for the compliance owner (section 5). Triggered by the spec flag "adds a surface where a record can be seen". All results below are planned simulated tests: early warning only (NFR-INT-11, CF-21). Real evidence is the sandbox suite, run by a person.

## 1. Surfaces

The role and action model is F-006; "Role" and "Action" show what F-005 relies on.

| Surface | Role | Action | Scope | Sensitivity | Column security | Refusal test |
|---|---|---|---|---|---|---|
| Read one record by id (direct identifier) | Store security role of the signed-in user (F-006) | read | RS-09 | RS-09 | RS-10 | T-ACC-01, T-ACC-02 |
| List with filter | as above | read | RS-09 | RS-09 | RS-10 | T-ACC-01, T-OPS-02 |
| Keyword search | as above | read | RS-09 | RS-09 | RS-10 (secured columns not searched) | T-ACC-01, T-ACC-03, T-OPS-03 |
| Changes since a point | as above | read | RS-09 | RS-09 | RS-10 | T-OPS-04 |
| Change history | as above | read audit | RS-09 on the record: a hidden or missing record gives 404 with the same body, never an empty list (contract `/audits`) | RS-09 | — | T-ARC-01, T-ACC-05 (who may read audit is F-006 and F-008) |
| Links between artefacts and people | as above | read | RS-03 (stricter; both scopes for cross-scope) | RS-03 | — | T-SCP-04, T-SCP-05 |
| Child records (including assessments) | as above | read | RS-02 (parent's) | RS-02 | — | T-SCP-02 |
| Change of a record's scope or sensitivity | None in F-005: refused for every caller (RS-13); F-006 designs who may | change scope or sensitivity | RS-13 | RS-13 | — | T-SCP-06, T-SCP-07 |
| Records mock status view | Mock run owner | read metadata | No records shown | No records shown | No values | T-MCK-06 |

## 2. Leak checks

| Check | Result | Evidence |
|---|---|---|
| Counts, totals and "n more" hints do not reveal hidden records | Planned: search `Count` and page sizes count visible rows only | T-ACC-01 (search route), T-ACC-06 (the count with hidden records present), T-OPS-02 |
| Error messages do not confirm a hidden record exists | Planned: same 404 body for hidden and missing, and the same for the change history of a hidden or missing record | T-ACC-02, T-ACC-05 |
| Search suggestions and recent items respect access | No suggestions or recent items in F-005 | Not applicable |
| AI answers cite only records the user may open (FS-ACC-06) | No AI in F-005 | Not applicable |
| Administrators and support staff gain no standing access (NFR-RF-03) | Seeded UST support administrator has no scope and sees nothing | T-ACC-04 |
| Access log and "who saw what" report cover the new records (NFR-RF-05) | Not in F-005: restricted-read logging is F-006 | F-006 |
| Canary phrases never reach a user outside their scope or clearance | Planned | T-CAN-01 (all six canary kinds; commitment and issue canaries go in their `sensitive` free-text fields now that DEC-F005-03 has classified them) |

## 3. Where the data goes

| Component, store, log, SaaS product or model | Catalogue or radar entry | Data classes | Processing location | In Australia? |
|---|---|---|---|---|
| Dataverse | SYS-006; radar Dataverse (adopt) | public, general, general-personal, opinion, sensitive, restricted, security | Australia geography | Yes |
| CON-08 connector and BFF gateway | radar backend runtime (proposed) | as above, in transit | Workstation or CI now; UST Azure Australian region when hosted (manifest decision 6) | Yes |
| Connector diagnostics | F-002 | metadata only | as the process | Yes |
| Records mock | radar mock services | synthetic | Loopback | Yes |
| Seeds, answer key | F-003 | synthetic | Repository | Yes |
| Build-time writer of synthetic content | WVR-002 | synthetic only; no hub data | Outside Australia | No — covered by WVR-002 |

No SaaS product or AI model is used. No new region.

## 4. Findings

| ID | Severity | Finding | Requirement ID | Evidence |
|---|---|---|---|---|
| RF-01 | High, **resolved by decision** | Reference tables need a scope every user can read. **Decision** DEC-F005-01 option A: scope `hub-wide`, stated in FR-014 | FR-014, FS-ACC-03 | DEC-F005-01 (2026-12-01) |
| RF-02 | High, **resolved by decision** | A child could become more visible than its parent if the parent's scope or sensitivity were tightened later. **Decision** DEC-F005-06 option B: F-005 refuses any change of scope or sensitivity after creation (RS-13), so nothing is tightened and nothing needs a cascade; F-006 designs who may change them | FR-014 b, d | DEC-F005-06 (2026-12-01); T-SCP-06, T-SCP-07 |
| RF-03 | Medium, open | Cross-record rules on the real store are not placed yet. **Decision** DEC-F005-02 option A: a new backlog feature builds them before the first sandbox run | FR-014, FR-029 | ADR-001, DEC-F005-02 |
| RF-04 | Medium, open | Real-store behaviour for a hidden record by id (404 or 403) is unconfirmed; a person confirms it before the first sandbox run (DEC-F005-15) | FS-ACC-04 | DEC-F005-15 |
| RF-05 | Low | Placeholder scopes only (A-02); real ring-fencing rules await FS O3 | NFR-RF-01 | SIM §13 |

## 5. Decision (compliance owner only)

_Not filled by the agent._

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 (this checkout) | `54fc883f1800` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |

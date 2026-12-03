# Cost model — F-006 Access model (D13)

**Ready for review (G3).** The agent estimates no price (FO-03). Quantities and prices for register lines are filled by people from the licence review.

## 1. Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | Engineering effort only (pair time and coding-agent use, LIC-012); no purchased item | 0 further | 0 further | Effort only |
| Run | 0: simulated mode runs on developer machines and the existing CI runner; the sandbox check (FR-037) uses the existing UST simulation tenant (LIC-009) | 0 added by F-006 | 0 added by F-006 | 0 added by F-006 |
| Total | Effort only | 0 added | 0 added | Effort only |

**Why the run cost is zero, stated as a zero with its reason.** F-006 provisions nothing. It adds two Dataverse tables to the canonical model (`srih_accesslogentry`, research R-03, and `srih_incompletemove`, ADR-006; settings reuse the existing `srih_setting` table, R-02), a shared package, BFF routes and mock code. In this build the tables exist only in the records mock. When the real Dataverse solution is built (F-005 DEC-F005-02: a new backlog feature before the first sandbox run), the access log adds rows to **existing** register lines:

- **LIC-003 Dataverse capacity (database, log)** — the access log is kept at least seven years (spec A-07, NFR-DAT-01). Its volume is driven by Q1: one entry per request that reads a restricted record, a record in a ring-fenced scope, or an opinion field, plus every export, change, refusal and log read (FR-015 to FR-017, FR-030). This is a **quantity** on an existing line, not a new licence. The quantity is sized by the cost owner with the Dataverse solution feature, from the year-3 volumes of NFR-CAP-01 (**Assumption**; owner and gate in §5).
- **LIC-002 Power Apps premium use for Dataverse** — unchanged: no new user type reads Dataverse (the compliance reviewer and hub administrator already hold roles).
- **Column security** (FR-010) is a Dataverse platform feature with no separate charge in the register (**Assumption**, to be confirmed in the licence review; owner and gate in §5). The spec's governance flag asked the plan to check it; no register line names a charge for it.

## 2. Cost lines

| # | Item | Register ID | Quantity (source) | Unit cost | Monthly | Proposed class (build / run) | Tag | Core or client |
|---|---|---|---|---|---|---|---|---|
| 1 | Coding-agent and model use for building F-006 | LIC-012 | Per session (FO-17) | From register | — | build | new capability | Core |
| 2 | CI minutes for the added suites (role matrix, canary sweep, ring-fencing pack, log) | Existing runner | Within the current allowance (**Assumption**, §5) | — | — | build | maintenance | Core |
| 3 | UST simulation tenant for the sandbox check (run by a person) | LIC-009 | Existing | From register | — | build | usage | Core |
| 4 | Access log rows in Dataverse at a client (seven years) | LIC-003 | Sized with the Dataverse solution feature (DEC-F005-02) | From register | — | run | usage | Client |
| 5 | Settings rows (ring-fencing, group mappings) | LIC-003 | A few rows; negligible against line 4 | From register | — | run | usage | Client |
| 6 | New npm package | None | None: F-006 adds no dependency (plan, Technical Context) | 0 | 0 | — | — | — |
| 7 | Held-move rows (`srih_incompletemove`) and linked log entries (a request over 100 ids is several rows) | LIC-003 | A few rows per scope change; more log rows than one per request only for requests over 100 ids; sized with line 4 | From register | — | run | usage | Client |
| 8 | Backend service identity (a managed identity, Dataverse application user) for log writes and count-only queries | None named in the register | One identity; **Assumption**: no per-user licence and no new register line for a Dataverse application user, to be confirmed by the cost owner in the licence review (§5). Zero is stated as zero for this build: nothing is provisioned | 0 here | 0 here | run | new capability | Client |

## 3. Options compared

| Option | Three-year cost | Other differences | Chosen? Why |
|---|---|---|---|
| Access log as an append-only Dataverse table (research R-03) | Capacity on LIC-003 only | Same store, region and security model as the records; store-set time and author | Yes |
| Access log in Azure Log Analytics or a storage account | New Azure resource on LIC-007 plus seven-year retention charge | A new service, new role model and new residency entry; the compliance reviewer's access is a second permission model | No: adds a service the spec does not need (P3) |
| Dataverse audit only | Capacity on LIC-003 | Cannot hold the receipt, record count, `adminRole=` or log-read entries; read auditing is a platform setting not confirmed (FS O14) | No: cannot meet FR-017, FR-038 |

## 4. Guardrails the estimate relies on

| Guardrail | Value | Source |
|---|---|---|
| Environment budget and alerts | Not applicable: no environment created | FO-09 |
| AI cap and alerts | Not applicable: no AI runs in the hub or a mock | NFR-AI-09 |
| Capacity alerts | Not applicable until the real tables exist; then NFR-CAP-02 applies to the access log table | NFR-CAP-02 |

## 5. Assumptions and open questions (each with an owner and a gate; none is marked satisfied)

| Item | Owner | Due |
|---|---|---|
| CI minutes stay within the current allowance with the added suites | Tech lead | G5 |
| LIC-003 is sized for the access log (seven years, Q1 volume) with the Dataverse solution feature (DEC-F005-02) | Cost owner | When that feature is planned |
| Column security carries no separate licence charge | Cost owner (licence review) | Before the first sandbox run |
| A Dataverse application user for the BFF's backend service identity needs no licence line (DEC-F006-20) | Cost owner (licence review) | Before the first sandbox run |
| The access log retention period (A-07: at least seven years until the compliance owner decides, NFR-DAT-03) | Compliance owner | Before G7 |

## 6. Classification (finance only)

_Not filled by the agent._

**Cost owner**: `cost-owner` in `governance/standards/licence-consumption-register.yaml`.

**Rollback cost**: none beyond effort. Reverting the merge removes everything F-006 adds (plan.md, "Cost, run and support impact" → Rollback). No tenant, store or cloud resource is created, so nothing is left running.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/standards/finops-cost-standard.md` | Unversioned | `bdc75aea7663` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |

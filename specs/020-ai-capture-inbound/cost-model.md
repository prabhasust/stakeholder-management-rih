# Cost model (D13): AI capture (inbound) (F-020)

**Ready for review (G3).** Drafted for the cost owner (`cost-owner`, `governance/standards/licence-consumption-register.yaml`). No price is invented: a cost not known is left blank and listed as a question. The class column is a proposal; finance confirms it. This is not accounting advice.

## 1. Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | Engineering effort, not priced | — | — | Not priced |
| Run | 0 | 0 | 0 | **0 in this build** |
| Total | Effort only | 0 | 0 | **0 in this build** |

**Why run is zero**: F-020 runs only in simulated mode, which uses no tenant and no licence. CON-11 cannot leave simulated mode while no AI spend cap is in force (FR-031; F-019 `CON11_SPEND_CAP_IN_FORCE`), and the cap is not built (spec OI-03, carrier F-034).

New licence types needed: **None**.

## 2. Cost lines

| # | Item | Register ID | Quantity (source) | Unit cost | Monthly | Proposed class | Tag | Core or client |
|---|---|---|---|---|---|---|---|---|
| 1 | Copilot Studio usage for capture proposals | LIC-004 (`held: to_confirm`, note "Capped (NFR-AI-09)"; `needed_for` already names "AI capture") | 0 in this build. When a person enables sandbox: **one request per email or meeting capture item opened for the first time**; none on reopening (stored proposal), none for notes (Q2), none with AI switched off or every field Off, none for an opted-out or unreadable source. Monthly count = items first opened per month (spec OI-03) | Blank (OI-03) | 0 now | Run | Usage | Core |
| 2 | Dataverse capacity for the AI Suggestion log | LIC-003 (`held: to_confirm`) | At most 52 rows per proposal (data-model §5.1), each ≤ 4,000 + 4,000 characters; the `aiProposal` column ≤ 8,000 characters per open item, emptied at confirm or dismissal. Rows are kept (no delete) | Blank (capacity owner) | 0 in simulated mode | Run | Usage | Core |
| 3 | Azure hosting for the BFF and connector | LIC-007 | No new resource: runs inside the BFF F-011 already costs | — | 0 added | Run | Cloud configuration | Core |
| 4 | Simulation tenant (sandbox, by a person) | LIC-009 | Existing licences | — | 0 added | Build | Licence | Core |
| 5 | Assistant mock | — | Local and test-only | — | 0 | — | — | Core |

## 3. Options compared

| Option | Three-year cost | Other differences | Chosen? Why |
|---|---|---|---|
| Ask once per item on first opening (Q3, ADR-F020-02) | Usage = items first opened | No request with no user present | Yes: fewest requests; spec Q3 |
| Ask at save or matching time | Usage = every item, opened or not | Needs a service identity (NFR-SEC-A11 forbids) | No |

## 4. Guardrails the estimate relies on

| Guardrail | Value | Source |
|---|---|---|
| Environment budget and alerts | Set by F-011 for the hosting environment | FO-09 |
| AI cap and alerts | Not built; sandbox and live refused until one is in force | NFR-AI-09; FR-031; spec OI-03 |
| Capacity alerts | Dataverse capacity per F-005 | NFR-CAP-02 |
| Requests per user | CON-11 per-user request limit (F-019 `createPerUserRateLimiter`) | DEC-F019-06 |

## 5. Assumptions and open questions

| Item | Owner | Due |
|---|---|---|
| Quantity and unit price of Copilot Studio usage for capture (LIC-004) | Product owner; cost owner (spec OI-03) | Before sandbox use |
| Who carries the AI spend cap and its value (F-034 proposed) | Product owner; cost owner | Before sandbox use |
| Dataverse capacity for AI Suggestion rows over three years, kept with audit (LIC-003) | Cost owner | Before G7 |

## 6. Classification (finance only)

| Line | Accounting class | Regulatory treatment | Decided by | Date |
|---|---|---|---|---|
| 1 to 5 | (finance) | (finance) | — | — |

**Proposed class** (finance confirms): build only in this build; run lines 1 and 2 start only when a person enables sandbox after OI-03. **Cost owner**: `cost-owner`.

**Rollback cost**: revert of the merge commit and `npm run generate`; no tenant, cloud or licence change in simulated mode; no cost. In a real store, existing log rows stay (no delete), so their capacity stays.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `governance/templates/D13-cost-model.md` | 2.4.0 | `6d0f4dd959f1` |
| `specs/020-ai-capture-inbound/data-model.md` | plan stage | `60691f9fe46f` |

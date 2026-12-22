# Cost model (D13): Assistant interface for other assistants (F-029)

**Needs input** (the cost owner and finance confirm). No price is invented. Cost owner: `cost-owner` in `governance/standards/licence-consumption-register.yaml` (`edae012c8463`).

## A. Build stage: zero apart from people's time

| Line | Quantity | Cost | Class (proposed; finance confirms) | Core or client-specific |
|---|---|---|---|---|
| Engineering (pair) | the tasks of F-029 | people's time, not priced | build | core |
| Coding agent (LIC-012) | this feature's runs | quantity open (as F-028) | build | core |
| Tenant, licences, Azure | none: simulated mode only | **0**, because nothing runs outside the workstation or CI | — | — |

## B. Run stage: an estimate of quantity, with no price

F-029 adds **zero** run cost in this build. CON-18 cannot leave simulated mode until a person records the conditions of FR-012, an AI spend cap included. After that:

| Line | Driver | Quantity basis | Unit cost |
|---|---|---|---|
| Copilot Studio usage (LIC-004, `held: to_confirm`) | Each interface question is one F-019 question | Part of the 500 / 3,000 / 10,000 AI questions a month (nfr-spec §3.1, **[Proposed]**); what share comes through Copilot is unknown | `<...>` |
| Microsoft 365 Copilot licences | Per user who asks from Copilot | The client's own licences. **Not** a hub cost unless the client asks the hub to carry it (question C-2) | `<...>` |
| BFF compute | One more route on the existing BFF | No new container (F-011) | included in F-011 |
| Storage | AI query entries (already counted by F-019) | unchanged | included |

Three-year run cost attributable to F-029 in this build: **zero** (simulated only). The run estimate after sandbox is the quantities above, with no price. Tags: FO-06 as F-028.

## C. Questions for the cost owner (not answered here)

1. C-1: What share of AI questions is expected through Microsoft 365 Copilot rather than the Ask pane? It changes nothing in total questions, but it changes the per-channel reporting.
2. C-2: Are Microsoft 365 Copilot licences a client cost outside the hub's cost model? **Assumption**: yes, as other Microsoft 365 licences.

## D. Owner and controls

- Cost owner: `cost-owner`.
- Control: sandbox and live are refused without `CON18_SPEND_CAP_IN_FORCE` (FR-012; F-019 A-11; cap carrier F-034).

## D2. Audit read entries per question (E14-29-02, T022, T035)

**Observed** at T035 in simulated mode (`tests/integration/assistant-interface/class-and-name.test.ts`, T-NAME-04, early-warning data only, no timing claim). For one question, the read entries the name read and the source reads wrote (the AI query entry itself is one more, counted by F-019), and the pages the records mock was asked for:

| User | Read entries | Pages read | Time for the whole question |
|---|---|---|---|
| `networkEngagerSensitive` | 0 | 5 | 735 ms |
| `executiveBothScopes` | 1 | 8 | 263 ms |
| `retailEngagerGeneral` | 1 | 6 | 59 ms |
| `hubAdministrator` | 1 | 5 | 17 ms |

So the simulated pack gives at most 1 read entry for a question. **OI-F029-AUDIT-SIZING stays open**: the sizing for a run estimate remains the worst case of **50** read entries per question kept seven years (**Inferred**: one per page of the name read, at the 50-page limit; the simulated pack did not show one entry per page), until a person confirms how many openable people a real user has. The pack has 106 people; production is assumed to allow up to 5,000 (ADR-F029-04). No price is invented.

## E. Rollback cost

Reverting the merge removes the module, the lists, the seed changes and the CR edits. There is no data migration, no cloud resource and no licence to cancel. The cost is people's time only.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `governance/baseline/nfr-spec.md` (§3.1) | v1.5 | `aa7beebf95af` |
| `specs/028-ask-in-plain-english/cost-model.md` (precedent) | merged | `f51b769b35eb` |

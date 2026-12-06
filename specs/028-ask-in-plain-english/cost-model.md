# Cost model (D13): Ask in Plain English (F-028)

**Needs input** (cost owner). No price is invented here. Accounting treatment is finance's.

## Build

| Item | Class (proposed) | Cost | Note |
|---|---|---|---|
| Engineering effort (pane, route, declined outcome, configuration file, generator extension, tests) | build | a person's time; not priced here | Within the 40-task cap (DEC-F028-10) |
| New packages | — | **0** | No package is added: React, Vitest, Testing Library, Playwright and `@axe-core/playwright` are already pinned (**Observed** `package.json`) |
| Simulation tenant use | — | **0** in this feature | No sandbox run is made by the agent; sandbox waits on F-019's open items |

## Run (three years)

| Item | Licence or service | Held? | Year 1 | Year 2 | Year 3 | Why |
|---|---|---|---|---|---|---|
| Copilot Studio usage from the pane | LIC-004 "Copilot Studio usage", `held: to_confirm`, class `run`, "Capped (NFR-AI-09)" | to confirm | **0 in this build** | 0 | 0 | CON-11 refuses sandbox and live while no AI spend cap is in force (F-019 A-11); simulated mode uses no licence. Once a person enables sandbox or live, every pane question is one assistant conversation: the quantity and price are OI-05's (F-019; product owner and cost owner), not invented here |
| Platform transcript storage (90 days) | Dataverse capacity in the client environment **[Confirm]** | existing environment | **0 in this build** | to estimate at sandbox | to estimate | Only in sandbox and live; size depends on usage (OI-05) |
| Suggested-questions route, pane | LIC-007 Azure hosting (existing BFF and web app) | no (to be provisioned by F-011) | **0 additional** | 0 | 0 | No new resource; one small read per pane opening |

**Three-year total attributable to F-028 in this build: zero**, for the reasons above. New licence types: **none**.

## Owner and controls

- Cost owner: `cost-owner` in `governance/standards/licence-consumption-register.yaml`.
- Control: the AI spend cap (NFR-AI-09) is F-034's; until it is in force the assistant cannot leave simulated mode (F-019 A-11). One question at a time per pane limits bursts.

## Rollback cost

Zero: no resource, licence or data migration to undo (plan "Rollback").

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` (LIC-004, LIC-007) | Unversioned | `edae012c8463` |
| `specs/019-assistant-connector-and-ai/plan.md` (cost section, A-11) | merged F-019 | `725d56f7d3f8` |

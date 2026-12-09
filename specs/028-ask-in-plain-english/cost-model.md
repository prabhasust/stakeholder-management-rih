# Cost model (D13): Ask in Plain English (F-028)

**Needs input** (cost owner). No price is invented here: every unit cost is `<...>`, as in the licence register. Accounting treatment is finance's. Tags are the finance tags of FO-06 (new capability, enhancement, maintenance, configuration of a cloud service, licence, usage). Lines are split into **core** (the client-neutral product, built once) and **client-specific** (a charge that exists only in a client's environment, P16).

## A. Build stage (this feature's build): zero apart from people's time

| Item | Core or client | FO-06 tag | Class (proposed) | Cost | Note |
|---|---|---|---|---|---|
| Engineering effort (pane, route, declined outcome, configuration file, generator extension, tests) | core | new capability | build | a person's time; not priced here | Within the 40-task cap (DEC-F028-10) |
| New packages | core | — | — | **0** | No package is added: React, Vitest, Testing Library, Playwright and `@axe-core/playwright` are already pinned (**Observed** `package.json`; E07: manifest diff empty) |
| Simulation tenant use | client-specific | usage | — | **0** in this feature | No sandbox run is made by the agent; sandbox waits on F-019's open items |
| Coding agent and models used to build F-028 (LIC-012, FO-17) | core | usage | build | quantity `<seats or tokens>` per the register, **left open**; unit cost `<...>` | One line per feature, as the register asks; the quantity for this feature is the cost owner's to fill from the licence review. Not zero: it is unknown |

Build-stage cost to the client environment: **zero** (no resource, licence or data store is created).

## B. Run stage: an estimate of quantity, with no price

The baseline capacity figures for AI questions per month are **[Proposed; confirm in workshop]** (`governance/baseline/nfr-spec.md` §3.1). Each pane question is one assistant conversation, so the pane drives these quantities. The figures are quantities only; every unit cost is `<...>` (NFR-LIC-02: each usage charge with its quantity).

| Item | Core or client | FO-06 tag | Licence (register) | Held? | Pilot (MVP) | Year 1 | Year 3 | Unit cost | Why |
|---|---|---|---|---|---|---|---|---|---|
| Copilot Studio usage from the pane and other AI uses | client-specific | usage | LIC-004 "Copilot Studio usage", `held: to_confirm`, class `run`, "Capped (NFR-AI-09)" | to confirm | **500 AI questions a month** | **3,000 a month** | **10,000 a month** | `<...>` | Quantity from nfr-spec §3.1. Messages or credits per question is **not known** (open question 1). Year 2 is not given by the baseline and is not estimated here. In this build the charge is **0** because CON-11 refuses sandbox and live while no AI spend cap is in force (F-019 A-11): simulated mode uses no licence |
| Platform transcript storage, 90 days (raw text of questions and replies) | client-specific | usage | LIC-003 "Dataverse capacity (database, file, log)", `held: to_confirm`; sized under NFR-CAP-01 | existing environment **[Confirm]** | sized from 500 questions a month | sized from 3,000 a month | sized from 10,000 a month | `<...>` | Only in sandbox and live. Sizing is open question 2. Each question and reply is kept 90 days then deleted (NFR-AI-13), so the standing volume is about three months of the monthly quantity, **not** seven years; the seven-year audit entries are payload-free and are counted under LIC-003 by the feature that carries the retention rule (proposed F-036, DEC-F028-07) |
| Suggested-questions route and pane (one small read per pane opening) | core | configuration of a cloud service | LIC-007 Azure hosting (existing BFF and web app) | no (provisioned by F-011) | **0 additional** | 0 | 0 | — | No new resource |
| The assistant configuration file | core | maintenance | — | — | 0 | 0 | 0 | — | A file in the repository; the person who loads it into the agent is the cost of the sandbox run, not a licence |

**Three-year run cost attributable to F-028 as built: zero** (simulated mode only), for the reasons above. **The run estimate once a person enables sandbox or live is a quantity of AI questions (500, 3,000 and 10,000 a month at the pilot, year 1 and year 3) against LIC-004 and LIC-003, with the price unknown.** It is shown apart from the build line so that the two are not added. New licence types: **none**.

## C. Questions for the cost owner (not answered here)

1. **How does one AI question convert to Copilot Studio messages or credits** (a question may use more than one message when it searches sources; this is the vendor's metering)? Needed to turn 500 / 3,000 / 10,000 questions a month into LIC-004's `<messages or credits per month>` (F-019 OI-05; DEC-F028-09, **[Confirm]**). Owner: cost owner with the product owner. Gate: before any sandbox run.
2. **What storage does 90 days of transcript text take** for those quantities, and does it fit the Dataverse capacity already planned under LIC-003 and NFR-CAP-01? Owner: cost owner. Gate: before any sandbox run.
3. Which of these lines finance treats as usage and which as licence (FO-05). Owner: finance. Gate: G3.

## D. Owner and controls

- Cost owner: `cost-owner` in `governance/standards/licence-consumption-register.yaml`.
- Control: the AI spend cap (NFR-AI-09) is F-034's; until it is in force the assistant cannot leave simulated mode (F-019 A-11), so no sandbox or live run happens without a cap. One question at a time per pane limits bursts.

## E. Rollback cost

Zero: no resource, licence or data migration to undo (plan "Rollback"). A sandbox run, if one was made, leaves 90 days of transcripts in the platform, which the platform deletes on its own schedule.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` (LIC-003, LIC-004, LIC-007, LIC-012) | 2.7.0 | `edae012c8463` |
| `governance/baseline/nfr-spec.md` (§3.1 capacity figures, NFR-CAP-01, NFR-LIC-02, NFR-AI-13) | v1.5 | `aa7beebf95af` |
| `governance/standards/finops-cost-standard.md` (FO-05, FO-06, FO-17) | 2.7.0 | `bdc75aea7663` |
| `specs/019-assistant-connector-and-ai/plan.md` (cost section, A-11) | merged F-019 | `725d56f7d3f8` |

# Cost model (D13): Azure Integration Services Connector (F-040)

**Ready for review (G3).** Labels as `plan.md`. No price is invented; the cost owner (`cost-owner` in `governance/standards/licence-consumption-register.yaml`) confirms.

## 1. Build cost

Engineering effort only (a person's time with the coding agent, LIC-012), not priced here. No new package, licence or service is bought for the build. Simulated mode uses no tenant and no Azure resource.

## 2. Run cost over three years

| Line | Year 1 | Year 2 | Year 3 | Why |
|---|---|---|---|---|
| Simulated mode (developer machines, CI) | 0 | 0 | 0 | Loopback mock; no cloud resource |
| Sandbox: one Service Bus namespace (Standard tier, for topics), one queue, one topic, one subscription, one held-aside queue; workflow host only if a workflow is approved | LIC-013 (`held: to_confirm`, quantity and unit cost `<...>`) | as year 1 if kept | as year 1 if kept | Created and run by a person; sandbox only; none exists today. Its quantity and price are the cost owner's to fill in LIC-013, not this plan's |
| Live | 0 in this build | — | — | Live is out of scope (`release: none`, `not_approved`) |

Three-year run cost attributable to F-040 in this build: **zero** for simulated mode, for the reasons above. Sandbox use is a LIC-013 line (build class), to be priced by the cost owner before a person creates the resources.

## 3. Proposed class (finance confirms)

Build only (LIC-013 is `class: build`). No run line.

## 4. Usage caps

The connector's own request limit (test-only 20/s; sandbox value from OI-06). No AI spend. A person deletes sandbox resources after the sandbox run (run book line for F-036).

## 5. Rollback cost

Zero: revert the merge; no cloud resource or data migration exists in simulated mode (plan "Rollback").

## Sources used

As `plan.md`.

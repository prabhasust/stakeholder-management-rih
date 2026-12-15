# Cost model (D13): One-click Briefing Pack (F-030)

**Ready for review (G3). The cost owner (`cost-owner` in `licence-consumption-register.yaml`) confirms; finance decides the accounting class.** No price is invented here.

## A. Build stage: zero, apart from people's time

| Line | Quantity | Cost | Why |
|---|---|---|---|
| New package or licence | 0 | **0** | Word reuses F-027's writer, PDF is the hub's own writer, and the seal uses `node:crypto` (ADR-F030-01, ADR-F030-03) |
| Azure resources | 0 | **0** | Simulated mode; no deployment (AGENTS.md) |
| Copilot Studio usage (LIC-004) | 0 | **0** | The assistant mock is used; CON-11 cannot leave simulated mode while no spend cap is in force (F-019 A-11) |
| Coding agent (LIC-012) | not measured | to the cost owner | Quantity open, as for every feature |
| People's time (pair) | the task list at G4 | not priced here | — |

## B. Run stage: an estimate of quantity, with no price

| Line | Driver | Quantity | Unit cost | Core or client | FO-06 tag |
|---|---|---|---|---|---|
| Copilot Studio messages (LIC-004, `held: to_confirm`) | one `proposeBriefingLines` call per pack, for users offered AI lines | pilot: the briefing volume is not in the baseline. **Proposal** to the cost owner: count packs as the FS §11 measure "Briefing time" samples; SYN §9.2's 20 packs are a Pilot-pack size (OI-07), not a usage rate | `<...>` | Client | run |
| Dataverse API calls | ≤ about 20 list and read calls per pack, plus ≤ 16 log rows | as above | within LIC-003 entitlements (no new licence) | Client | run |
| BFF compute | in-process; the PDF and Word writers run in memory | negligible against F-011's container sizing | `<...>` | Core | run |
| Storage | **0**: nothing stored (FR-019) | 0 | 0 | — | — |

Three-year run cost attributable to F-030 in this build: **zero**, because the feature runs only in simulated mode until a person enables sandbox, which waits for F-019's spend cap and on-behalf-of exchange (OI-03). It is shown separately from the run estimate above.

## C. Questions for the cost owner (not answered here)

1. How a `proposeBriefingLines` call converts to Copilot Studio messages or credits (the same question F-028 asked for questions; DEC-F028-09).
2. The expected packs per user per month for the pilot. The baseline gives a time measure, not a volume.

## D. Owner and controls

- Cost owner: `cost-owner`. Proposed class: build only, with no run line until F-019 OI-05 (spend cap) closes.
- Control: AI spend cap (F-034, NFR-AI-09) before any sandbox use; the per-client rate limit on the BFF.

## E. Rollback cost

Reverting the merge commit costs nothing in money: no resource, licence or data to remove.

## Sources used

See `plan.md` "Sources used".

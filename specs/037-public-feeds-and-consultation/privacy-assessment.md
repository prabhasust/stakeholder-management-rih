# Privacy and automated-decision assessment (D12): F-037

**Status**: draft; the compliance owner decides. **Why it is drafted**: Proposal P-03 (spec) asked for it, because the directory read carries people's work details. The spec's governance flag "scores, ranks, profiles or records opinion about a person" is **No**.

| Question | Answer | Source |
|---|---|---|
| What personal information is handled? | Invented government officials' name, work email, organisation, branch, position title and acting status, from a public directory (DC `general-personal`). Invented hub users as lodgers of submissions (their persona id in the mock only) | FR-010, data-model §1, §3 |
| Is it real? | No. Synthetic, from the screened cast, `gov-sim.example` addresses, "SIMULATED DATA" (FR-027) | SYN-SAF-01, -06 |
| Is it stored by the hub? | No. Returned to the caller in memory; nothing kept; diagnostics carry no item field | P20, T-PRIV-01 |
| Is anything sent about a person? | No. Only `public` query values; a person's name is never sent | FR-010, T-DCF-01 |
| Is a person scored, ranked, profiled or is opinion recorded? | No. `sentiment: null` on every item; no derived field | data-model §2 |
| Is any decision automated? | No. The connector makes no match and no suggestion; F-044 raises suggestions and a data steward decides (NFR-INT-04) | FR-004, FR-007 |
| Does any AI process it? | No AI at run time or build time (Decision Q5) | FR-027 |
| Purpose limitation | Keep contact details current (FS-R2-14) and watch policy (FS-R2-19), in F-044 and F-045 | spec |
| Retention | None in this feature; mock state is per run, in memory, cleared on reset | SIM-MCK-06 |
| Who sees it | Only the reading connector's service identity in the mock; the caller's own access rules apply later (F-044, F-045) | FR-023 |
| Live use | Out of scope. Before live: NFR-PRV-01 review of contact updates (F-044), approved source list (NFR-INT-04), NFR-INT-02 approval | NFR-PRV-01 |

**Finding**: no new privacy risk in simulated mode. **Recommendation (Proposal)**: the compliance owner notes that F-044 carries the NFR-PRV-01 review before any real directory is read.

## Sources used

See `plan.md` "Sources used".

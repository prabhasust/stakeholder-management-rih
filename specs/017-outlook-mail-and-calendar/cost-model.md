# Cost model (D13): Outlook Mail and Calendar Connectors (F-017)

**Ready for review (G3). Drafted by the agent; finance confirms the class. No price is invented.**

| Item | Build cost | Run cost (3 years) | Licence reused | New licence or charge? | Reason |
|---|---|---|---|---|---|
| CON-02, CON-03, gateways | Engineering effort only (this build) | 0 in this build: simulated mode runs on workstations and CI | — | No | Hosting is F-011's (LIC-007) |
| Mail and calendar mocks | Engineering effort only | 0: loopback; the hosted mock hub is F-011's (LIC-008, class build) | — | No | Mocks never ship (FR-030) |
| Outlook mail and calendar (sandbox, by a person) | 0 extra | 0 extra | LIC-009 simulation tenant licences (include Exchange, SIM §4.2) | No | Existing tenant |
| Outlook mail and calendar (live, at a client) | — | Within the client's Microsoft 365 licences | LIC-001 (E5 or E7, `to_confirm`) | No | Graph delegated reads carry no per-call charge in the catalogue; **[Confirm]** by finance with the licence owner |
| Graph change notifications | — | 0 extra | LIC-001 | No | Basic notifications without content (P-02) |
| AI | — | 0 | — | No | No AI runs (spec governance flags) |

- **Proposed class** (finance confirms): build; no new run line.
- **Cost owner**: `cost-owner` in `governance/standards/licence-consumption-register.yaml`.
- **Usage caps**: none needed (no metered service); the per-user limiter bounds Graph calls.
- **Rollback cost**: zero (see `plan.md`, "Cost, run and support impact").

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `fe2a8e593cfb` |

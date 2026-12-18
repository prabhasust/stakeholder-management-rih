# Open items carried by the plan (F-039)

**Needs input.** Each item has options, a recommendation (the agent's, not a decision), an owner and the gate by which it is decided. None is marked satisfied.

| ID | Question | Options | Recommendation | Owner | Due |
|---|---|---|---|---|---|
| OI-01 (spec) | (a) Data classes for SYS-015, SYS-024, SYS-019. (b) Processing location of SYS-015 and SYS-019 | A approve P-01; B approve P-01 for simulated and sandbox only; C approve nothing yet | B (as the spec) | Architect, compliance owner (a); catalogue owner (b) | Before any sandbox use (DEC-F039-F042-FAIL-CLOSED). If C for any system: the spec returns to G2 for that connector (G2 note) |
| DEC-F039-06 | Which read actions are offered to a Power App | (a) the four F-014 register reads (data-model §5); (b) a smaller set (list-stakeholders only); (c) add other reads (risks, commitments) | (a): enough for IT-116's 20 calls; each reuses an existing role check | Product owner | G3 |
| DEC-F039-13 | Should web routes also refuse `unknown` caller applications (any `azp` that is not the web client or a listed Power App)? | (a) keep today's behaviour (accept); (b) refuse on every route | **Decided: (b)** at plan feedback 1 (coordinator, DLG-001, most restrictive option). Done in F-039: web and Dynamics routes accept only `web-app`; `unknown` and `power-app` get 403. The security lead confirms at G3 | Security lead | G3 (confirm) |
| DEC-F039-14 | Per-user rate limit for `power-app` callers | (a) add before sandbox; (b) rely on the per-address limit | (a) | Tech lead | Before sandbox |
| DEC-F039-07 | Where the handed-on identifiers live outside simulated mode | (a) a record store table (schema change, ADR); (b) a key-value store in the background service's hosting | Decide with F-011 hosting | Architect | Before any hosted run |
| DEC-F039-12 | Vendor facts marked [Confirm] (columns, the `azp` claim, error codes, role names, host names) | Checked by a person against Microsoft's documentation | — | Architect | Before the first sandbox run |
| OI-F017-03 (reused) | On-behalf-of exchange for CON-19's delegated token | — | — | F-004 owner, security lead | Before the first CON-19 sandbox run |
| PA-04 | Is a portal submitter's name acceptable as `general-personal`? | (a) yes; (b) drop the name from the CON-21 mapping | Compliance owner to decide | Compliance owner | Before OI-01 is recorded for SYS-019 |
| D19 | Connector inventory entry for CON-21's service identity | — | — | Catalogue owner | Before sandbox |
| REG | Applicability of REG-001, REG-002, REG-003, REG-009 | — | — | Compliance owner | Before G7 |
| LIC-013 | Sandbox resources priced | — | — | Cost owner | Before they are created |
| P5 lint | Contract lint (Spectral not installed) | — | — | Tech lead | G5 |

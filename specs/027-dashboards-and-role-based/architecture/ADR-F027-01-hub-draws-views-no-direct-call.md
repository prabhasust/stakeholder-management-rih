# ADR-F027-01: The hub draws every dashboard view from the viewer's rows; no embedded report, no direct call

**Ready for review (G3).** **Status:** Proposed. **Owner:** architect (UST architecture, with OI-03). **Date:** 2026-12-09.
**Source:** FR-010, FR-013, FR-048; NFR-INT-06; IA-01 (`integration-architecture-standard.md:24,28,29`); SIM-DIR-01 to
SIM-DIR-04; SYS-008 `pattern`, `acts_as`; FS-RPT-04 **[Confirm Power BI method]**; OI-05; DEC-F027-04.

**Context.** The spec (Q5, FR-048) said sandbox and live mode show the embedded report, and the catalogue's SYS-008
`pattern` says "reports embedded in the web app". An embedded report is loaded by the browser from the reporting service:
a direct call. NFR-INT-06 allows a direct call only when "the result needs no hub access rule (scope, sensitivity or
hidden field) applied to it"; a report's result needs exactly those rules. IA-01 rows "hub access rules must apply",
"Sensitive or higher, or ring-fenced" and "reporting tool" each rule out a direct call. FS-RPT-04's method is itself
marked to confirm.

**Decision.** In every mode, the backend-for-frontend reads the viewer's rows through CON-10 as the viewer, checks every
row again (`data-model.md` §4.3), counts the areas and returns them; the web app draws them with the hub's own chart parts.
The browser never contacts the reporting service. "Simulated data" is shown only in simulated mode. The spec is changed to
match (SCH-01). The theme file for the reporting service is still generated from the tokens (FR-024; SCH-02).

**Consequences.** One rendering path, tested in simulated mode, runs unchanged in sandbox. The hub applies the one access
rule to every row (P7). No `powerbi-client` package and no entry on the direct-call list; IT-43 to IT-46 do not apply.
Report authors' visuals in the service are not shown in the hub; the hub's views are its own. The catalogue owner is asked
to reword SYS-008's `pattern` (OI-F027-01).

**Alternatives.** Embed with the viewer's token (refused: a direct call NFR-INT-06 does not allow; the hub cannot check
the rows); embed with an embed token from a service identity (refused: FR-013, P6); a different path per mode (refused:
the simulated path would not prove the sandbox one).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |

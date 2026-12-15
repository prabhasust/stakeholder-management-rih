# Changes to `spec.md` after G2

**Ready for review (G3).** G2 approved `spec.md` at SHA-256 `6d58e48753879b6d0d53dbc61301509d4f45d407c343ea55026c182d8ee6761e`
(9 Dec 2026). The plan stage changed it as below; approving G3 re-approves the spec as changed. No requirement was
added or removed; no acceptance scenario was dropped. Each change follows from a plan decision.

| Id | Where in `spec.md` | Change | Why (decision) |
|---|---|---|---|
| SCH-01 | Clarifications Q5; Story 1 scenario 16; FR-048; Governance flags "The web app would call a service directly" | In every mode the hub draws the views from the rows the reporting service returns for the viewer; no embedded report; no direct call. The governance flag changes from "Yes (likely)" to "No" | DEC-F027-04, ADR-F027-01: an embedded report would be a direct call whose result needs the hub's access rules; NFR-INT-06 and IA-01 rows "hub access rules must apply", "Sensitive or higher, or ring-fenced" and "reporting tool" rule it out. Decides OI-05 |
| SCH-02 | Story 1 scenario 13; FR-024 | "A report shown in sandbox mode uses a theme file" → "the theme file for reports kept in the reporting service is built from the same design tokens" | Follows SCH-01: no report is shown inside the hub; FS §9.2 and §9.8 still ask for the Power BI theme file (DEC-F027-18) |
| SCH-03 | FR-042; Story 6 scenario 5; Key Entities "Report row"; Data and classification row "organisation name" | The responsible person and who may see a row are seed access fields only, never returned by the mock or held by the reporting service; organisation names are not carried; the hub works out names and "Me" from its own reads as the viewer | DEC-F027-05, ADR-F027-05: `responsiblePerson` is `general-personal` (**Observed** `packages/canonical-model/schemas/common.schema.json` line 15) and organisation `name` is `public` (`organisation.schema.json` line 11); SYS-008 is approved for `general` and `sensitive` only and F-002's filter matches classes exactly. Removes a conflict between FR-042 ("so the Me filter works") and FR-012 |
| SCH-04 | Integration touchpoints row SYS-010 / CON-12; OI-05; OI-06; scope coverage rows SIM-DIR-01 to 05, IT-43 to IT-46, NFR-INT-06, FS §3; NFR table row NFR-INT-06 | CON-12 not used; OI-05 decided; OI-06's catalogue part closed (no export through CON-10); direct-call rows not applicable; FS §3 covered in part | DEC-F027-04, DEC-F027-12 |
| SCH-06 | Open items table, OI-01 "By" | "Before G3 (record); approval before sandbox use" → "Before the first sandbox run (record and approve)" | Independent review (plan-review.md, worth fixing 3): simulated mode needs no permission and CON-10 refuses sandbox until it is approved (T-MODE-03), so the gate is the first sandbox run |
| SCH-05 | Status line | "Draft (specify stage, awaiting G2)" → G2-approved, changed at plan by SCH-01 to SCH-06 | Record of this stage |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/approvals/027-dashboards-and-role-based/G2.yaml` | 2026-12-09 | see `governance/packs/027-dashboards-and-role-based/G3-pack.md` §1 |
| `specs/027-dashboards-and-role-based/plan.md` | this stage | see G3-pack §1 |

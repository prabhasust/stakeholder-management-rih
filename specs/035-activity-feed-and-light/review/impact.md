# Impact of plan feedback #2 on other artifacts

- `spec.md`: unchanged.
- Entry id (data-model §1.1, R-03, plan failure table, CR-F035-03): the id uses the record revision (or capture id), not the call time. Tests: TS-14 gains the second-door-call case; TS-11 gains the Canberra-midnight line and the log-order cases. `tasks.md`, `analysis.md`: not yet written; they carry these cases.
- F-016 doors and capture confirmation: must read the interaction's `version` (or the capture id) before the first set to build the ids. Existing suites unchanged.
- Table names are now plural everywhere: `srih_activities`, `srih_follows`, `srih_mentions`, `srih_notedmarks` (data-model, research, plan, CRs, connector-impact, quickstart). The contract and the answer key carry no store names.
- `docs/architecture/architecture.md` §21: S3 (follow row is updated, not archived), S4 (log before store call), S6 (separate sets) aligned.
- `cost-model.md`: capacity and build effort stated as zero money lines with the owner and step.
- Approvals to re-do at G3: `research.md`, `data-model.md`, `plan.md`, `test-strategy.md`, `cost-model.md`, `checklists/open-items.md`, `architecture/CR-F035-03`, `docs/architecture/architecture.md`.

---

# Impact of plan feedback #1 on other artifacts

- `spec.md`: unchanged. FR-003 and FR-016 are applied as written (a Canberra-day reading of "more than once" is a plan decision, DEC-F035-11). OI-F035-08 still carries the two spec wording edits.
- `tasks.md`, `analysis.md`: not yet written for this feature; when they are, they must carry the TS-14 and TS-11 cases restated in `test-strategy.md` (three-set interaction, 59 + 2, issue title edit, mention twice and next day).
- F-016 doors (`confirmInteraction`, capture confirmation): CR-F035-03 part C now writes up to two entry-only sets before the interaction's own set. Their existing suites must still pass unchanged.
- F-022 (issues): `details-updated` is not written for issue title, type or category (OI-F035-07 hand-over unchanged).
- Pack and answer key: the FR-029 "mention twice" case expects one row per colleague; the answer key schema needs no change (`rowsAfter`), the generator configuration must set the expected value.
- Approvals to re-do at G3: plan documents `plan.md`, `research.md`, `data-model.md`, `contracts/`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`, `checklists/open-items.md`, `architecture/CR-F035-03`.

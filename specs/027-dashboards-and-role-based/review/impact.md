# Impact of feedback round 2 on other artifacts

No plan, tasks or analysis exist yet. Later stages must pick up: escalated-risk rows hold level, escalating role and
date, with no name and no description text (FR-003, FR-004); the hub, not the reporting service, counts a viewer's
restricted rows for the log (FR-014); the answer key's escalated-risk entries use the role wording; OI-09 now also
covers FS-RSK-02.

# Impact of feedback round 1 on other artifacts

The spec gate is the first stage, so no plan, tasks or analysis exist yet. What later stages must pick up:

- **Plan (G3)**: the first task verifies the ten fixed viewer ids (A-05). The plan names where a personal view
  lives and treats it as an access-controlled surface (A-12, D12, D14). The plan decides how each build word
  (backend-for-frontend, contract file, theme file, embedded report) is built. The data model has no name
  field, no status rating and no restricted row in report rows.
- **Seed and answer key**: restricted rows are plants returned to no viewer (FR-042, FR-045); the owner is an
  identifier, not a name; figures for viewers cleared to Ministerial – restricted are the `general` and
  `sensitive` counts only.
- **Screens**: the "Restricted records are not included in reports" statement (FR-049) is on every view,
  drill-through, export and board pack; the owner filter offers "Me" only.
- **Decisions by a person**: OI-09 baseline change request for FS-RPT-01 and FS-RPT-03; Q1 options B or C later.

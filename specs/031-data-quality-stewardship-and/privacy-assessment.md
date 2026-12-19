# Privacy and automated-decision assessment (D12) — F-031 Data quality, stewardship and weekly digest

**Ready for review.** Drafted by the agent; the compliance owner decides (OI-F031-03). Triggered by the spec's governance
flag "Scores, ranks, profiles or records opinion about a person: Yes".

| ID | Processing | Personal information | Purpose and lawful basis (Source) | Automated decision? | Controls | Candidate obligation |
|---|---|---|---|---|---|---|
| P-01 | Stale flag on an external person or organisation ("no confirmed contact in 60 days", "moved", "left") | work contact history; work status | data quality of the register (FS-DQ-03, NFR-DAT-07) | A **label** worked out by a fixed rule from records; no decision about the person follows from it; a steward acts | worked out per viewer, not stored, words only, no score or rank, no opinion field added (FR-023) | REG-003, REG-004 (to confirm) |
| P-02 | Moved or Left on an internal person (client staff) from the directory | staff work status | FS-DQ-03, FS-DM-09, NFR-DAT-09 | Set by the directory sync from group membership; no user decides it | only the three values; written only by the listed sync; users cannot change it (FR-029) | REG-003 |
| P-03 | Steward name on records; leaver handover list | staff name and role on a record | FS-DQ-01, NFR-DAT-09 | none | shown only with records the viewer may open | REG-003 |
| P-04 | Weekly digest | names of stakeholders and staff, dates of changes | FS-DQ-05, FS-DQ-06 | none | built at open time as the user; nothing stored; no value or field name | REG-001, REG-003 |
| P-05 | Digest choice | the user's own channel and weekday | FS-DQ-05, FS §9.4 S20 | none | owner-only row; read with no user only under CR-F031-01 option B (columns named) | REG-003 |
| P-06 | Notice | recipient's directory id | FS-DQ-05 | none | fixed words; no record data; hub users only | — |

No AI processes any of this (FR-023). Retention: the store's change history entries follow F-008's retention (REG-006,
compliance owner). Data minimisation: no new field about a person beyond `lastRecertifiedOn` (a date of a steward's act)
and the digest choice.

## Sources used

As `plan.md` "Sources used".

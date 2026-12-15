# Downstream impact of spec gate feedback 1 and 2 — F-031

**In this feature**: `plan.md`, plan checklists and `tasks.md` do not exist yet, so nothing needs rework. `checklists/requirements.md` and the G2 pack are refreshed.

**Outside this feature (a person acts; nothing was edited)**

| Item | What is affected | Spec reference |
|---|---|---|
| F-032 brief and `depends_on` in `features.yml` | Add the weekly notice hand-over; add F-031 as a dependency | OI-02 |
| F-021 spec | Add commitments to the digest once "open" is defined; leaver and mover commitment handover | OI-10; NFR-DAT-09 table |
| F-016, F-022, F-023, F-024, F-034 | Proposed carriers of the NFR-DAT-09 parts not covered | NFR-DAT-09 table |
| F-014 (and F-006 if needed) | Change request: Moved or Left on internal people; data steward clears Moved | OI-07 |
| F-014 (feedback 2) | **No change.** DEC-F014-13, T-21, P-04 and OI-F014-08 stand: the digest does not read the history | Q8, OI-09 |
| Interaction, person, organisation and position schemas (feedback 2) | Possible new date fields (interaction confirmed-on; last-recertified). Each needs an ADR and a G3 change request. `modifiedOn` exists already | OI-09 |
| F-006 setting `identity.hubGroupRoles` (feedback 2) | The notice job reads the mapping from this setting, not the environment profile; plan decides how | OI-04, Reviewer note 1 |
| Permission register | New user of the existing read-only directory permission | OI-08 |
| Compliance owner | Q8 is decided (feedback 2); nothing further for this item | Q8 |

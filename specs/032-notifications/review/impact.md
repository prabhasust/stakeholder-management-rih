# Impact of the spec changes (feedback 1)

**Ready for review.** No plan, tasks or analysis exist for F-032 yet, so nothing downstream needs rework. This lists what the later stages and other features must pick up.

## Artefacts in this feature

| Artefact | Impact |
|---|---|
| `checklists/requirements.md` | Updated: marker item ticked, iteration 2 and counts added |
| `governance/packs/032-notifications/G2-pack.md` | Refreshed to match the files (hashes, counts, question list) |
| `plan.md`, `data-model.md`, `contracts/` | Not started. The plan must model the notification entry (record reference, recipient, kind, time, who caused it), the sent record, the settings (reminder times, escalation contacts, wording) and the Teams message of kind and link only. It states the base pack version it started from (now 2.31.0, so 2.32.0) |

## Other features and records

| Item | Impact |
|---|---|
| F-017 (mail) | Decision Q4 (notification mail comes with F-032) is reversed by Ruling 1. CON-02 stays read-only and its "sends nothing" tests stay. OI-F032-EMAIL records it for a person |
| F-008 (security alert message) | F-008 FR-014 and D-Q3 say F-032 delivers it to the Teams mock. F-032 does not (class `security`; OI-F032-SECALERT). F-008's plan needs a carrier |
| F-043 (scenario engine) | Its `teams.meeting` target is now supplied by F-032 (FR-044) |
| F-021, F-022, F-023, F-018, F-014 | Must hand over record reference, named recipients, who caused the event and event time (FR-046). F-032 wires F-014's owner change now. F-023's escalation contacts become a setting per level (P-08) |
| F-012 | Unchanged. F-032 states FR-005 as it is (no automatic retry) |
| F-034 (admin screens) | Holds the settings screen for reminder times, escalation contacts and wording |
| Catalogue (human-owned) | OI-F032-SVC-TEAMS must be settled before the plan gate; OI-F032-SVC-CAPTURE and OI-02, OI-03 before G3 |
| Ring-fencing test pack | Gains the notification surfaces and the access-removed scenario (FR-041) |
| Synthetic pack (F-003) | The generator replaces the two `sensitive` items in `sys-003.json`, seeds types 5, 6 and 28, and raises the pack version |

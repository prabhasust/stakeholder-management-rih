# F-014 sandbox hand-off

For a person. Mock results are early warning, not proof. The CI install note is `pipeline/proposed/F-014-handoff.md`.

1. CR-F014-01 and CR-F014-02 contract suites in sandbox mode; OI-F014-01 vendor facts; the directory-sync security role refusing RS-18's list in the real store (OI-F014-04). Task T038 lists these.
2. **PROPOSAL to the F-005 owner (not built here):** a multi-id `listUnderMany(ids[])` on CON-08, so the register list needs one hierarchy read for all organisation cards, not one per card. F-014 sets the list budget at 24 store calls (CR-F014-10) because CON-08 `listUnder` takes one id. See `review/replanning-items.md` item 1.
3. In sandbox, re-measure the list door's store calls against the real store; the 24 is a simulated-mode number.

# F-023 implementation notes

## Notes on the setup tasks

### Pack version while building (read this first)

- **Observed**: on this base (F-051, pack 2.11.0) the local system does not start. The directory seed GEN-017 has no
  human review record (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-017.yaml`), and
  GEN-009-R7 has none either. F-051 records the same thing in its own notes ("Pack 2.11.0").
- What I did, as F-051 did: built and tested on **pack 2.10.0**, whose identity seeds a person has reviewed (GEN-016,
  GEN-009-R6). The review check is unchanged and no approval file was written.
- T018 sets the final pack version again. The checks run at that version are listed under "Checks".
- ASSUMPTION: the final version is **2.13.0**. DEC-F023-07 says "next free minor version"; it names 2.11.0 for F-051 and
  2.12.0 for F-016.

### T002 shared parts

F-051 is in this checkout. Differences from what a task names are listed under "Decisions taken by default".

### T005 Home card (not built)

FR-031, Story 2 scenario 6, SC-011 and TS-39 are **not built**; they are carried as OI-F023-12. F-023 registers nothing
for Home's `open-risks` row, so Home keeps F-051's own empty note and shows no count. `home-card-registry.ts`,
`HomeRowCards.tsx` and `design/design-system.md` are not changed.

## Decisions taken by default

- ASSUMPTION (T002): final pack version 2.13.0 (above).

## Plan documents updated

- `plan.md`: the four G3 text fixes, the DEC-F023-15 and OI-F023-12 rows, FR-031 marked not built (T003).
- `contracts/risk-answer-key.schema.json`: T001 found objects that allowed undeclared properties; they are now closed.

## Progress

| Task | Time (AEDT, 8 Dec) | Test command and result |
|---|---|---|
| T001 | 00:05 | `npm test -- tests/contract/risk-bff-contract.test.ts tests/contract/record-door-conventions.test.ts`: first failed on open objects in the answer-key schema, then passed |
| T003 | 00:33 | read the changed rows of `plan.md` |
| T005 | 00:34 | `git status --short`: none of the three files is changed |

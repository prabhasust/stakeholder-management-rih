# Replanning items raised by the F-037 plan (for other owners)

The plan does not edit these files. Each item names its owner.

| # | Item | Owner | Why |
|---|---|---|---|
| 1 | Catalogue SYS-023 `purpose` "Reads consultations and submissions" and SIM v1.5 §3.2 CON-16 row: change to match Decision Q1 (CON-15 reads consultations; CON-16 reads receipts and status) (OI-02) | Catalogue owner | Human-owned texts conflict with a recorded decision |
| 2 | `features.yml` F-045 description names CON-16 for consultations: change to CON-15 (OI-02) | Product owner | As item 1 |
| 3 | SYS-023 `data_classes`: decide the class of the receipt identifier (OI-04); until then it is never logged (DEC-F037-16) | Catalogue owner; compliance owner | G2 condition on F-037's G3, as is OI-02 (items 1 and 2): "answered before the plan relies on them; until then the most restrictive reading applies" |
| 4 | F-003 `specs/003-synthetic-data-pack-and/contracts/synthetic-pack.schema.json` `kind` enum lists 9 kinds; the pack holds 26 (**Observed**) | F-003 owner (tech lead) | Published schema behind the pack |
| 5 | Submissions tracker FS-R2-05 (OI-01) and content-type-13 drafts and review comments (OI-05) have no carrying feature | Product owner | Roadmap |
| 6 | Version-only review records GEN-017 and GEN-009-R7 after the pack bump (DEC-F037-11) | Product owner | `seed-review-check.ts` refuses the re-derived identity seed without them |
| 7 | F-045's plan decides how its job reads an engine run for the showcase (step 14): the grant of ADR-F037-05 is in process only (DEC-F037-20) | F-045 planner; architect | No job reads the feeds yet; F-037 shows the read in tests |

# spec gate feedback #1

G2 (spec) returned for F-033 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-033 since 056e0b4c), 10 Dec 2026.

Independent review pass 1: 0 blocking, but FR-030 holds an open marker (Q5) and the plan may not start until it is settled.

Q5, what an Excel export and refresh may carry: a data-handling decision for the product owner with the catalogue and compliance owners (not delegated). Apply option A now as the INTERIM, labelled "interim, owner to decide A or B": export and refresh carry only general and general-personal columns and rows; other columns and rows are left out, and the workbook says what was left out (NFR-INT-08, SYS-022 classes). Remove the NEEDS CLARIFICATION marker from FR-030 and from the prose at line 19 (the review counted 2). Story 4 sc. 5 then tests option A.

Also fix (Worth fixing of pass 1): 1 mark SC-007, Story 4 sc. 2 and FR-030 as following Q5 (option A leaves restricted and sensitive content out); 2 state the leaver rule in Story 1 sc. 9 (the narrower reading: rejected with a reason, not loaded); 4 an Engager sees no export until F-027 saved views merge; 5 say F-033 carries the simulated-data note on exports (Proposal); 6 set the imported record source from the batch source, or state F-014 has no such field; 7 cite the baseline ID for the named mechanisms.

OI-02 (features.yml depends_on also needs F-007, F-018, F-019 and F-020): features.yml is human-owned; the coordinator has raised it with the product owner. Note it in the spec, do not edit features.yml. Change nothing else; Q1 to Q4, Q6 and Q7 defaults stand.

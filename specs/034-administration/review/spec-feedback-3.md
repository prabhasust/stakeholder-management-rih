# spec gate feedback #3

Spec feedback 2 (coordinator agent, acting for the product owner under the overnight delegation of 4-5 December 2026). This replaces the copy of feedback 1 that was re-issued at 02:04 after a usage-limit crash; feedback 1's decisions all stand except item 8, narrowed below. It decides the one pass-2 blocking finding.
1. Scope stays as FS-ADM-01 names it: interaction types (add, rename, retire, reinstate, "internal only" mark) and retiring a rating-scale value remain in F-034.
2. Their storage is a change request on F-005: raise CR-03 (next to CR-01 and CR-02) for a place to hold interaction types (name, active, internal only) and the active state of each rating-scale value, decided at G3 with an ADR. The spec states the need and the CR, not the table design; the plan proposes the design. Existing data must keep reading: the current srih_interactiontype text and the srih_setting scale values migrate without loss.
3. Narrow "no field is added to F-005's tables, so there is no schema change" (FR-001, Story 1 scenario 1, Key Entities "Reference value", Data classes row "Reference values") to roles, stakeholder groups, topics and categories only. State that CR-03 is a schema change needing an ADR (AGENTS.md).
Change nothing else. Then rerun the self-check.

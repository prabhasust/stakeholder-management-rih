# spec gate feedback #1

Spec feedback 1 (product owner; also security lead and architect under WVR-001). This is the written decision for Q1 to Q5 and every finding in reviews/spec-review.md. Revise spec.md now so that no [NEEDS CLARIFICATION] marker and no "assumed - pending review" line is left. This is the only spec reject: apply everything below in this round.

Blocking findings:
1. Q1 (FR-023): option A. The directory sync writes internal people to SYS-006 (CON-08) with a listed service identity that may create and update people of type Internal only, nothing else, and is refused to user tokens. Cite D19, NFR-SEC-A11 and P6 in FR-023 and the scope coverage table. The catalogue owner has added this service use to SYS-006 acts_as in governance/semantics/integration-catalogue.yaml on the base branch; it reaches this branch when the base is merged in before the plan gate. The SIM 3.2 inventory text in the baseline is updated by its owner at the next baseline refresh (carried to G7); D19 already allows the use. Replace the marker with this decision and update the Integration touchpoints and Actors rows.
2. Q2 (FR-001, FR-003, FR-004, Story 1): option A, changed as follows. (a) The record page lists the linked commitments, issues, risks and documents the user may open, each with its stored status and date and no "open" filter; documents show document type and document date, not status. Which values count as "open" is defined by F-021 to F-024, each of which may then add the filter. (b) An organisation's page, card, linked lists and "last contact" are worked out over the people of the organisation and its units that the user may open, as A-06 does for the people list; state this as an assumption owned by the product owner. (c) Roles seen is shown on a person's page only, not on an organisation's page.

Worth fixing, decided:
3. Q5 (FR-012 to FR-014): keep A (the primary owner is the responsible person). State the effects: (i) the creating user is the primary owner by default, and a user whose create right is "own" (SRIH Engager) may only name themselves; (ii) secondary owners get no "own" rights; (iii) only a user who may update the stakeholder may change its primary owner, and the change is audited.
4. Units: a person in a unit points at the unit record (the organisation reference), not at the top organisation with free-text branch. The duplicate check (FR-008) treats two people as the same organisation when they share the same top organisation, units included. Add this as an assumption.
5. SYN 7.4 / SYN-ORG-04 "the name that applied on the day": carried by F-016 (timeline). Name F-016 in the scope coverage row.
6. FR-020: use the most restrictive form. A unit under a hidden organisation shows under its nearest visible ancestor with no depth, gap or count that reveals a hidden level, and the ring-fencing assessment (D14) confirms it under FS-ACC-03 and FS-ACC-04.
7. Actors and access: restate the Engager row as "updates own and shared" (FS 2.2, F-006 FR-004), and cite FR-012 for owner assignment.
8. Terms used: mark stakeholder, organisation, person, relationship owner, roles seen and unit "Proposed for the glossary", owner: glossary owner.
9. NFR-001: label the pipeline measurement method as a Proposal; the full load test stays with F-036.

Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.

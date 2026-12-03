# spec gate feedback #1

Spec feedback 1 (product owner, also security lead and architect under WVR-001). Not approved. Decisions below; apply them, fix the worth-fixing items, and refresh the G2 pack.

Blocking 1 (joiner account vs F-004 FR-035): option (b). The joiner starts from an active account with no hub group (the existing no_hub_group kind, outcome not_allowed). F-004's account-kind table, disabled-account count and directory checks stay unchanged. Reword FR-019 item 2, Story 2 scenario 1 and SC-002 to match. The account-enable step is covered by playing the change at run time through the scenario engine (F-043); say so in the coverage table.

Blocking 2 (reversed change): reword the edge case as the review proposes. After the hour, access matches the directory membership at that time; the hub logs each change it observes; a change reversed before the hub next reads the directory need not appear in the hub's log, because the directory's own audit records it. State as a source fact (SIM 3.2) that CON-01 picks up changes on a schedule, in FR-012 or FR-013; keep FR-015's change-notification clause only as a conditional.

Clarifications, decided:
- Q1: A. One hour for every access change.
- Q2: A, fail closed (constitution 1.2.0 P7). Add: when the hub's own pick-up of directory changes is late or failing, a security alert is raised well before the hour runs out (NFR-SEC-L03 through F-008), so operations can act before users are refused. Correct the stated consequence: if the hub's pick-up fails, every user is refused after the hour, not only during a directory outage.
- Q3: A. Records stay unchanged. P-01 for F-031 also carries this PROPOSAL (Wave 1 review X11): on a leaver or mover event, list the person's open commitments, owned relationships and drafts for their manager to reassign, with no AI and only what the manager may open.
- Q4: A.
- Q5: B. F-007 merges before F-009's plan starts, so F-009 runs all of IT-03, documents included. Add F-007 to the dependencies in the spec; the coordinator updates features.yml.

Worth fixing, all in this round:
- SC-002 adds clearances (as FR-004).
- FR-001: "A hub user, administrator or support person MUST NOT need to act in the hub ...".
- FR-012 and Story 5 scenario 8 cite NFR-SEC-A11, not NFR-SEC-A07; fix the FR-007 citation the review names.
- FR-010 restates the SIM-MCK-05 fault modes with their values (slow 10-second delay, throttled HTTP 429, and the others).
- Coverage table: any new CON-01 read for picking up changes needs contract tests, the five fault tests (SIM-CON-08) and the same result in both modes (IT-115).
- Graph permission register: F-009 is a new user of Directory.Read.All for the same read-only purpose. List the register update (used_by, requirement_ids) for a person; it is human-owned.
- Note for the plan: F-008's merged security event allows only its fixed detail keys; the kind of change and the group go in those keys (for example action=), never new keys.
- A-01: F-006's design is approved through tasks and is being built; F-009 is held at this gate until F-006 merges, so the plan is written against the merged access model. State that in A-01.

PROPOSAL for later (not this spec): when a mover's access changes, tell the person in the hub what they gained and lost (an access change receipt), for F-032 notifications. Record it in the spec's proposals list only.

No commits (the coordinator commits).

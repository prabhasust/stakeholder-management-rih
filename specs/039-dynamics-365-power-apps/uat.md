# F-039 user acceptance scenarios (draft, D09; people run them)

Sandbox runs only. Simulated results are early warning, not access evidence (NFR-INT-11).

| ID | Story | Scenario | Expected | Result |
|---|---|---|---|---|
| UAT-1 | US1 | Sign in as a synthetic hub user; read Dynamics 365 accounts and contacts | Only records inside the user's ring-fence and sensitivity appear | pending |
| UAT-2 | US1 | Repeat as a user outside the ring-fence | Records are absent, not masked | pending |
| UAT-3 | US3 | Submit one Power Pages form; run the portal read job twice | One hub record, no duplicate | pending |
| UAT-4 | US2 | Call a hub action from the Power App as a named user | Action runs as that user; a call with no user is refused | pending |
| UAT-5 | US2 | Ask the Power App for a record the user may not see | Reply contains no part of it (CON-20 reply filter) | pending |
| UAT-6 | US5 | Make each connector fail (down, throttled) in turn | Same error taxonomy and behaviour for all three | pending |
| UAT-7 | US4 | Rebuild the pack and compare it to the answer key | Seeds match the key | pending |

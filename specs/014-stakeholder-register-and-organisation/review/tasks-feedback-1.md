# tasks gate feedback #1

Tasks feedback 1 (coordinator agent, acting for the product owner under the delegation of 5 December 2026). This decides both blocking findings and every worth-fixing item in reviews/tasks-review.md. Apply all of it in this round; keep the task count at 40 or fewer.

Blocking, decided:
1. T013 / FR-029 population (the reviewer's recommendation, recorded as decision DEC-F014-15, product owner, 5 Dec 2026, in plan "Decisions and waivers" and the spec Clarifications so FR-029 can cite it): "each person of the cast" means the government cast only (40, matching SYN 9.1). Client staff (the 12 evoenergy cast entries) become person records only as internal people made by the directory sync, exactly one per identity-seed account; the seed's internal-person items are the sync's output on the identity seed, upserted by hubUser, never separate seeded rows. Reword T013 to assert: external person records = government cast size; internal person records = identity-seed accounts, exactly one each after a sync on the regenerated seed; the Local people count reconciles on the government population.
2. T015 / NFR-002 accessibility: extend T015's TS-40 scope (and the TS-40 row in test-strategy.md) to the owner picker, Change primary owner and Add secondary owner flows, the move dialog and tree, the archive confirm and Confirm record dialogs, each in its open state; add a responsive pass at the FS 9.7 breakpoints. The Year 8 reading level is judged by a named reviewer check at G5 on the UI text list; T038 records the check and its result.

Worth fixing, decided (apply each as the reviewer says):
3. T016: checkDuplicates and getOrganisationTree answer 501 until T019 and T026; TS-03 and TS-05 cover them from those tasks (add to their "passes" lines).
4. US9 / T034, T035: move the "all 19 operations" TS-02 claim to T040; US9 keeps depending on T016 only.
5. T025: add the refused-move assertion for a user who may not update the organisation, and the "moved branch keeps its own scope and sensitivity" edge case.
6. T020: assert the no-owner stakeholder keeps its responsible person until a primary owner is assigned.
7. T004: run the five fault modes on getUserAccount too.
8. T003 and T004: a request-id assertion per new CON-08 operation and per changed CON-01 call.
9. T015: F-013's door-inventory test is "confirm unchanged; edit only if it fails, and record why in implementation-notes.md".
10. Commit tasks.md and traceability.md so the approved hash is in history.
11. T038 writes the SC-010 pipeline step under pipeline/proposed/ with a hand-off note.

Mid-build: the coordinator runs a review at about half the tasks. Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.

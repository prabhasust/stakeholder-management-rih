# pr gate feedback #1

Code gate decision 1 for F-017 (coordinator agent under DLG-001, 6 Dec 2026). This is the written decision the pr review's blocking finding asks for. It follows the product owner's ruling "One bump, F-014 first".

1. Pack version. F-017 takes 2.7.0, the next minor after F-014's 2.6.0. It does not share 2.6.0: FR-032 needs one version per pack content, and F-014's 2.6.0 seed is already reviewed (GEN-012).
2. Pins. When F-017 is rebased on the merged F-014, it raises the packVersion const in specs/006-access-model/contracts/access-answer-key.schema.json and the two F-009 contracts from 2.6.0 to 2.7.0. This is CR-F017-05, which the coordinator accepts for the F-006 and F-009 owners under DLG-001 (the same pattern as CR-F014-07), for re-approval at G5 by a person.
3. Merge order and conditions. F-017 merges only after F-014 has merged. Before merge:
   - F-017 is rebased on the base;
   - pack.json is set to 2.7.0;
   - `npm run generate`, `npm run validate` and `npm test` all pass;
   - the coordinator reviews the regenerated sys-002 and sys-021 seeds and the answer-key diff;
   - the product owner records the version-only directory review for the new sys-001 generation. This is human-only, and the coordinator will name the file and the sha.
4. Accepted at this gate:
   - the snapshot commit history, squash-merged as feat(F-017), as in earlier features;
   - the expected failure of the pack-version tests on this branch only, until step 3;
   - the four plan documents changed by T002, T003 and mid-build decision 1, re-approved here.
5. Carried, not blocking:
   - gitleaks and Spectral are not installed, so a person runs them at G5;
   - the "worth fixing" items (calendar canary owner assertion, RD-04 split, RD-08 ternary, recordedNewPackVersion from data, G5 pack §1/§4 accuracy) are done in the rebase step 3;
   - F-018 must take the gateway reference only from the validated token oid (noted in sandbox-handoff.md).

Test evidence (Observed by the coordinator, 6 Dec):
- With /usr/bin/python3 first on PATH, check_graph_scopes.py and check_residency.py pass. Their failures in the full run were a PATH python without PyYAML.
- T-OFF-01 fails only because its nested run includes the expected pack-version test.
- The only genuine failures are the two pack-version tests, which are expected on this branch until step 3.

Do now, in this round (no version change, stay on 2.5.0, sys-001 must stay byte-identical to GEN-010):
(a) Record decision 1 to 5 in implementation-notes.md, correcting the T016 decided claim.
(b) Add CR-F017-05 (pins to 2.7.0 at rebase) to architecture change requests as Proposed.
(c) Fix the calendar canary owner assertion (T-CAN-01).
(d) Take recordedNewPackVersion from data/synthetic/config/pack.json on the base plus one minor, not from notes prose.
(e) Split mail-calendar-forms.ts into mail and calendar halves.
(f) Move the calendar subscription operations into their own file (accept the PROPOSAL).
(g) Replace the RD-08 nested ternary with schemaCheckFor().
(h) Correct G5 pack sections 1 and 4.
(i) Add the F-018 gateway-reference note to sandbox-handoff.md.
(j) Make T-OFF-01 exclude the two named pack-version tests so it reports only network-related failures.
Run build, lint, type-check, the graph-scopes and residency checks, and npm test (with /usr/bin/python3 first on PATH), and record the results. Then stop at the pr gate again.

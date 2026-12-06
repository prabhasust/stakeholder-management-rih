# Mid-build decisions (coordinator agent under DLG-001, 6 December 2026)

This is the coordinator's written go-ahead after the Phase 5 checkpoint (T022), as TF1 item 9 asks. These are written decisions for the implementer (G10). Apply them in the remaining tasks, and record each one in implementation-notes.md §7a.

**Go-ahead:** continue from T023 through T039, T041 and T042, then T012 as described in item 6.

1. **The data-model §5.2 vs F-006 AM-15 conflict.** Decided on the most restrictive option: F-006's AM-15 stays unchanged. Loosening a security-log input rule is a security change, and the agent does not make it.
   - Record sources go into `recordIds` as their uuid. That is as built, and T-LOG-01 stays.
   - Document sources are, for now, stored by AM-15 as `invalid:<length>`. This is a known audit gap.
   - Write it as a PROPOSAL in CR-F019-05 for the architect and the F-006 owner at G5. Option (a): name documents by a uuid the hub assigns. Option (b): a separate `srih_documentids` field in F-006's contract.
   - Do not change §5.2's text; mark it "superseded in part by mid-build decision 1" in implementation-notes.md.
2. **The T-NOC-01 "memory snapshot" difference.** Accepted as built. The test checks that no log, cache, store or error body holds the question or answer text. Record it as a deviation for re-approval at G5.
3. **door-inventory failing until T029.** This is expected. It must pass once T029 is done.
4. **The T022 assumptions (titles, links `/records/{table}/{id}` and `/documents/{driveId}/{itemId}`).** Accepted as interim, for re-approval at G5. F-024 and F-013 owners are named as the confirmers.
5. **CR-F019-05.** Each owner's acceptance of an edit outside F-019's folder is accepted by the coordinator for the owning feature under DLG-001, for re-approval by a person at G5. This is the same pattern as CR-F014-07 and CR-F017-05. Do not stop for owner acceptance.
6. **Pack version and T012.** The order of merge is F-014 (2.6.0), then F-017 (2.7.0), then F-019 (**2.8.0**).
   - T012 stays unticked on this branch, and the seeds stay at 2.5.0, with sys-001 byte-identical to GEN-010.
   - The pack-version tests must assert the literal `"2.8.0"`, not a value read from git or from notes prose (the F-017 lesson).
   - They are expected to fail on this branch until the rebase after F-017 merges. The rebase then sets 2.8.0, raises the F-006 and F-009 pins to 2.8.0 (CR-F019-06, accepted on the same terms as item 5), regenerates, and must pass `npm run validate` and `npm test`.
7. **§4 item 1 (the "bad data" wording for an empty or too-long question).** Accept the proposal: the answer is `400 bad_request` naming the field `question`. Record the spec wording change as pending for the product owner. Do not edit spec.md.
8. **The `doors.assistant` difference (T015).** Accepted as built. F-043's guard is not widened, and the address is carried in `addresses["assistant-mock"]`. Whether to widen the guard to https is decided at T027 as a PROPOSAL for the F-043 owner at G5. Do not widen it yourself.

Open for persons, unchanged: DEC-F019-05 and E09-08 (security lead before G5); the Spectral vendor-contract rule (tech lead before G5).

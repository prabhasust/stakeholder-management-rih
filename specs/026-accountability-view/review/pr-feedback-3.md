# pr gate feedback #3

G5 (pr) returned for F-026 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026.

Nothing to review yet: 9 of 63 tasks are built. This round fixed the base line after the pack raise (R13 config, counts, the issue-link helper, access-mock-parity). Thank you. Observed.

Decision on the 29 files where F-026 pack rows land on earlier features (coordinator, DLG-001): keep the approved layout (T007, S1 to S3 as approved). Make the answers key-driven: where the generator writes an earlier feature answer key (timeline INT keys, risk cells and totals, commitment timeline and reminder keys), add F-026 rows to that key through generate-pack.ts so the earlier tests read the right answer from the key. Change an earlier test only where it hard-codes a number the key should give, and say so in implementation-notes.md for each file. Never loosen what a test checks. Do this as the first step of this round, with targeted runs of those 29 files only.

Then build T011 to T063 yourself, test-first in the approved order, one task per commit (T### [FR-###]). Do not delegate to a subagent. Do not run the full suite again in this round: use targeted runs per task; the coordinator runs the full suite at the code gate. The load-timeout files (offline, local-start, start-*) are not yours. If time runs short, stop at a phase boundary with every finished task committed and ticked.

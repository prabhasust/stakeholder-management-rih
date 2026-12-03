# tasks gate feedback #1

Decisions by the product owner, who also holds the tech lead, architect and security lead roles under WVR-001.

OD-2 and OD-3: option (b). Both move from conditions of G4 to conditions that hold before T086. The four CON-12 register entries are approved by a person, and each Graph fact is confirmed against the vendor's documentation, before T086 starts; T086 to T096 stay held until then. Record the decision in the plan's decisions table; the plan is re-approved with this gate.

Import rule: the rule that keeps packages/security-domain free of connector, mock, service and HTTP imports is added on the base branch by a person, and this branch takes the base branch before implement. T002 then passes.

Task fixes:
1. Add a first task, before T005, that changes the three remaining uses of reason= in an event detail to refusal= (data-model.md line 118, docs/architecture/architecture.md lines 276 and 362). All three keep the key, as refusal=. Name it as a plan-document update the tasks allow, citing FR-010.
2. A mock reset clears the cursors the mock issued: T065 tests that a cursor issued before a reset gets 400; T077 builds it; T069 tests that the hub re-reads from the first page after a reset and sends no event twice.
3. Phase order: the Dataverse adapter phase is the last phase. The closing tasks (observability, security tests, NFR evidence, threat results, run book, final checks) come before it; only the adapter tasks and the adapter rows of the final checks wait for F-005 to be merged.
4. Add the change of key from reason to refusal for F-009 and F-043 to change-requests.md, owner the product owner, due at the next replanning.
5. Remove the parallel marker from T022 or place it after T012, and say where its proof is. Correct the Phase 5 dependency line to after Phase 3 and the T003 gate.
6. T032 writes the two fault names in full. T003 reads test: none (recorded state). The coverage row for NFR-DAT-03 lists T087 and T089. Drop FS-ACC-03 from T115 or give it a carrier.

Apply every other item under Worth fixing in reviews/tasks-review.md and the findings of analysis.md, including the three critical ones.

Regenerate analysis.md and the G4 pack so hashes and counts match the current files.

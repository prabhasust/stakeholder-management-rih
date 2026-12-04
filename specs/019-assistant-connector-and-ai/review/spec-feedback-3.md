# spec gate feedback #3

Spec feedback 2 (coordinator agent, acting for the product owner under the overnight delegation of 4-5 December 2026). This replaces the copy of feedback 1 that was re-issued at 02:04 after a usage-limit crash; feedback 1's decisions all stand. It decides the one pass-2 blocking finding. Apply the reviewer's fix in full:
1. In FR-028, A-09, FR-005, SC-014 and the edge case on quoted hidden-field values, define a "seeded opinion value" as a distinctive planted marker, not a word. Use the pack's existing pattern: a FILTER-... plant with content "opinion-field" (as for CON-23, CON-24, CON-26). Add one for CON-11 in the new pack version, and check against the free-text hidden-field values (srih_notes, srih_comment, for example "Synthetic private note NET-G.").
2. State that enumerated sentiment labels (positive, neutral, negative) are kept out because the sentiment field is never copied into the assistant seed, not because the words are matched in text. WRITE-005 stays as a refused write attempt (FR-029); its wording does not fail the seed build.
3. A reply that uses an ordinary word such as "positive" does not fail the FR-005 test; only a planted marker or a free-text hidden value does.
Change nothing else. Then rerun the self-check.

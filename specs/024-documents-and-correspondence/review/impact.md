# Impact of spec feedback #1

Spec changes: Q6 added (decided, option A); "confirmed at F-007 G2" removed; FR-009/FR-010 person-link rule; route tests for issue and position; settings route before F-034; Word, Excel and PowerPoint in the synthetic allowed list; definition of "same upload"; compliance owner named in Q4.

Downstream artifacts that exist and may need a look:
- `governance/packs/024-documents-and-correspondence/G2-pack.md`: updated here (Q6, hashes, question count). `checklists/requirements.md` hash in the pack is unchanged because the file was not edited.
- `reviews/spec-review.md`: its findings on FR-005 and IT-122 are now answered by Q6.
- No plan, tasks or analysis exist yet. The plan must: name the settings route; carry the IT-122 refusal-path test (F-007 OI-04 (b)); test issue and position upload through BFF routes; add `.docx`, `.xlsx`, `.pptx` to the generator's allowed list.
- Product owner action outside this feature: raise the baseline change request for IT-122.

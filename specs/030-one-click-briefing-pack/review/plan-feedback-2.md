# plan gate feedback #2

The independent review (pass 2) has 1 blocking finding. Make these changes under `specs/030-one-click-briefing-pack/`. Do not touch `spec.md` or any human-owned file.

1. **Blocking: caps against the spec.**
   - `review/G02-plan-conflicts.md`: add a new G02 item. Quote the `spec.md` edge case "A very long pack" (line 238, Decision SF1-F030: "no stored-length limit applies; every line is shown and exported, and none is cut without saying so") and FR-006 ("exactly what the table gives"). Set them against the plan's caps: 160 lines, per-section caps of 6, 20, 15, 15, 15, 20, 45 and 24, 10 citations a line, and 350 records.
   - In the same item, state that the caps are interim and that the owner decides. The options are: accept the caps and amend the edge case at the spec gate, or choose another design. Say that `BRF-LONG-01` would expect the cut result if the caps are accepted.
   - The decisions table (or open items) and `plan.md` line 37: record the departure as an open decision, not as settled design. Mark DEC-F030-17(c) as depending on the owner's choice. Leave the seal arithmetic as it is.
2. **Worth fixing: `research.md` line 151 (R-08 count lines).** Replace "The ids are all kept in the seal, so the digest still covers them." Say instead that the export right is checked from a rebuild, not from the seal, as in `data-model.md` §3 line 123. This matches the cap of 10 citations a line and 350 records in `drawnOn`.
3. **Worth fixing: seal margin.**
   - `data-model.md` §3 and `plan.md`: add a check on the length of the signed seal. Cut further or refuse, and never return a seal over 61,000. The current margin is only 193 characters, and JSON escapes in an event id or reviewer name can exceed the 4,000 header estimate. Raising the limit and body limits slightly is an acceptable alternative.
   - Add this case to T-SEAL-03.
4. **Optional:** list E12-5, E12-6, E04, E07 and E14 as "not run, for the approver" in the pack. Leave the contract lint and GTE-ARCH-03 for the first implement task.

Product owner rulings, 15 Dec 2026:
5. DEC-F030-13 untagged PDF: accepted for now. Word (.docx) is the accessible format; the PDF says it is not tagged. A tagged PDF is a follow-up before G7, not before G4.
6. DEC-F030-04 Story 5 scenario 6(b) engager export: accepted as not met in this feature. Record it as a known gap and raise the spec edit at the next spec change; do not build it now.
7. OI-F030-03 documents as briefing sources: no. Keep the spec as written; documents are not briefing sources in this feature. Close the open item.

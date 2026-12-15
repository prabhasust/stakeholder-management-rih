# Independent review: spec gate

Blocking findings: 2

Pass: 2. Reviewed `spec.md` (SHA-256 `b13c02e60d9f…`), `clarifications-pending.md` (`744634a16396…`) and G2 pack revision 2, against E01, the specify list in `prompts/author-self-check.md` and the pass 1 decision (`review/spec-feedback-1.md`). Verdict: **not ready**. All seven earlier blocking findings were acted on. The two below come from text added to fix them.

## Blocking

- **N1. `spec.md` FR-012, RN-5 (line 29), G2 pack section 3 row 5: the AI log can show restricted records to people who are not cleared, and you are told only about scope.**
  - A log entry is a child of its target, so the store gives it the subject's scope **and sensitivity** (`packages/canonical-model/table-rules.ts` line 45; `mocks/record-store/record-rules.ts` lines 150 to 155).
  - Take a General person whose AI summary cites a Sensitive or Ministerial – restricted interaction. The entry is General and holds that interaction's identifier, so a colleague cleared only to General can read it from the store.
  - This shows that the record exists. It breaks FS-ACC-04 ("cannot find a restricted record by any route") and the spec's own FR-014. It is likelier than the cross-scope case RN-5 describes.
  - RN-1 dropped saving for this same kind of exposure. Decision B4 spoke of the target's scope only.

  Fix: you choose one, and FR-012, RN-5 and the pack then say so with a test.
  - (a) Show an AI line only when every source is no more restricted, in scope and level, than the log's target. This is the most restrictive option and adds no right.
  - (b) Target the most restricted source instead of the subject. This changes B4, and needs a rule for sources in two scopes.
  - (c) Accept the exposure in writing, for scope and sensitivity both.

- **N2. `spec.md` FR-006 table row "Relationship history" (line 259), with Story 3 scenario 9, Story 6 scenarios 1 and 3, FR-023, FR-024: without AI, a required section has no content.**
  - The section is defined only as an AI summary. Executives and Approvers get no AI lines, and neither does anyone when AI is off, set to Off or down.
  - The spec does not say what the section then shows. The likely build is "None recorded", which is false when there are 22 months of history, and Executives are a main reader of briefings.
  - The answer key (FR-027) has no expected result to give.

  Fix: say what the section holds without AI. For example, give "From records" lines from the same interactions (first and latest contact, count by type, in the time frame), or a fixed message such as "Summary not available; see Recent interactions". Never "None recorded" when interactions exist. Add a scenario.

## Worth fixing

- Story 2 narrative (line 83) says a meeting pack covers the invitees "and their organisations". The new FR-006 meeting column includes no organisation record. Remove the words, or add the path to the table.
- FR-018 and FR-020: nothing is stored at **Mark reviewed**, yet only a Reviewed pack may be exported. Say that the hub's service, not the browser, decides that the pack is Reviewed, that every AI line in the file was confirmed, and what reviewer and date are printed. Add a direct-call refusal scenario for an unreviewed pack. FR-020 already bars record wording and sources from the browser; AI wording can only come from there, so say so.
- Coverage row FS-BRF-06 and Q10: "Limited to users with the right" is not accurate. Executives and Approvers hold the export right (FS §2.2) and still cannot export, because of B1(b) with Q2. RN-4 says this correctly. Mark the row Partial. Q10 offers no option that lets them export a records-only pack, so add one if you want that choice.

## Earlier findings (pass 1)

| Finding | Result |
|---|---|
| B1 role rights | Fixed: FR-033, Story 3 scenario 9, Story 5 scenarios 5 to 7 |
| B2 every source must pass | Fixed: FR-010, matching F-019 FR-004 and `source-check.ts` |
| B3 saved pack scope and privacy | Fixed: nothing is saved (FR-019) |
| B4 AI log | Fixed as raised (target, no text, action mapping, reviewer claim removed). New problem N1 |
| B5 what goes in a pack | Fixed: FR-006 table. New problem N2 |
| B6 invite depends on F-018 | Fixed: Story 2 carried, OI-F030-01 |
| B7 Open source | Fixed: FR-036, FR-001 chooser, coverage marked Partial |
| Worth fixing (all nine) | Fixed: read logging, sensitivity marking, retired position, filter case in seed key, schema flag and long packs, FS-DM-05, Preview and dropped parts, coverage rows, invitee matching |

## Assumed defaults for the approver

| Q | Default | Reviewer's view |
|---|---|---|
| Q7 | Saving stays dropped | Sound. Follows B3's own condition |
| Q8 | Organisation and issue packs use direct links only | Follows B5. An organisation pack will be nearly empty (no schema field links an artefact to an organisation: checked) |
| Q9 | A record with no responsible person is not an Engager's "own" | Follows F-006, but in practice stronger than "rarely": history, issues, risks and commitments are all reached through links, which have no responsible person. An Engager can export only a pack with almost nothing in it, and the FR-030 allowed case will be that thin |
| Q10 | No AI lines for Executive or Approver | Safe, but see N2: as written they also lose Relationship history |

Also confirm the FR-006 table (A-11) and the status point for column-profile holders (A-07).

## Checked and found sound

- `check_gate.py --gate G1` passes (run in this review).
- The G2 pack's four file hashes match the files.
- FS §2.2 rights as FR-033 states them match `role-rights.ts`.
- The "no path" cells of FR-006 and the "no responsible person" statements match the canonical schemas.
- The default stakeholder roles in FR-004 match FS §5.4.
- Seven sections, "None recorded", default filters, Word and PDF and "Points to note" still match FS-BRF-01 to FS-BRF-07.
- Manifest decision 1 is applied: no Auto, and no export before review.
- No access right is added, and nothing is sent outside the hub.
- No instruction aimed at the reviewer was found in the material read.
- Not checked: the traceability script was not run; the "Sources used" hashes were not re-computed; design system §12.2 is on another branch and was not compared.

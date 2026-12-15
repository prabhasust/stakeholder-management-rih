# Independent review: plan gate

Pass: 2
Feature: 030-one-click-briefing-pack. Reviewed against E02 and E03 and the plan items of `prompts/author-self-check.md`. I read `plan-feedback-1.md`, the pass 1 review, the changed files (`git diff --stat`: 14 files), and the two specialist reviews E09 and E12.

Blocking findings: 1

## First item: the spec at this gate
`git status` shows `spec.md` unchanged in this run, so the G2 record still stands. I did not run the check for G3 (it is the gate under review).

## Pass 1 findings: fixed or not
| Pass 1 item | Status |
|---|---|
| Blocking: seal size (R-15, ADR-F030-01, data-model §6, contract, test) | **Fixed as arithmetic** (see Blocking 1 for the side effect). I re-did the sums: lines 160 × 132 = 21,120; indexes 6,400; `drawnOn` 350 × 39 = 13,650; names 400; header 4,000 → 45,570; × 4/3 = 60,760; + 47 = 60,807, under `Seal.maxLength` 61,000. Body limits 4,000 / 70,000 / 100,000 follow from it. The contract carries `maxLength: 61000`. T-SEAL-03 (generate at the cap and oversize request refused) is added. |
| One table of caps in data-model §3 | Fixed. `plan.md` and `threat-model.md` S-30-13 point at it. |
| 413 on generate, action and review; `lineId` not in the seal | Fixed. 413 `TooLarge` is on all four POST operations; the unknown `lineId` is 400 `bad_request`, with the reason. |
| Pack version wording | Fixed (`plan.md` item 7, "2.31.0 if the base is 2.30.0"). |
| ADR-F030-04 N1 sentence | Fixed. |
| E09 and E12 run now | Done. E09 has 0 blocking. E12 had 1 blocking (meeting flow), fixed as DEC-F030-18. |
| Ruling 8, DEC-F030-03 against FR-012 | Handled as the ruling allows: the G02 report says why the design cannot follow FR-012, and DEC-F030-03 and ADR-F030-04 are marked **open, not accepted**. |
| Open owner items (DEC-F030-13, DEC-F030-04, OI-F030-03) | Left open, as ruled. |

## Blocking
- `data-model.md` §3 "Caps" and "At the cap", `plan.md` line 37 and DEC-F030-17, against `spec.md` edge case "A very long pack" (line 238) and FR-006: the spec, by Decision SF1-F030, says "no stored-length limit applies; every line is shown and exported, and none is cut without saying so". The plan now cuts a pack to 160 lines, with per-section caps (6 relationship-history, 20 open-commitments, 15 risks, and so on), 10 citations a line and 350 records. A person with 200 open commitments gets 20. FR-006 says each section holds "exactly what the table gives".
  - The cut is said in words, which meets "none is cut without saying so". It does not meet "every line is shown and exported".
  - Nothing in `review/G02-plan-conflicts.md`, the decisions table or the open items names this as a departure from an approved spec decision. DEC-F030-17 presents the caps as settled design. The `BRF-LONG-01` answer key would make the cut the expected result.
  - The cut is a product decision (what a person loses from a briefing), not only an engineering one, and A4 rule 4 says to raise G02 when the plan and the spec differ.
  - Fix: add a G02 item (or an open DEC) that quotes the edge case and FR-006 against the caps. Say the caps are interim and the owner decides: accept the caps and amend the edge case at the spec gate, or choose another design. Mark DEC-F030-17(c) as depending on that decision. The seal arithmetic can stay as it is.

## Worth fixing
- `research.md` line 151 (R-08 count lines): "The ids are all kept in the seal, so the digest still covers them." This contradicts the cap of 10 citations a line and 350 records in `drawnOn`. A count line may count up to 400 interactions. `data-model.md` §3 line 123 gives the right rule (the export right is checked from a rebuild, not from the seal). Fix: change the research sentence to match.
- Margin of the seal limit: the worst case is 60,807 against a limit of 61,000, a 193-character margin. It rests on a header estimate of 3,923 that includes a meeting event id of 512 characters. An event id with `"` or `\` doubles in JSON (up to +512), and a reviewer name with escapes does the same, so a worst-case header can pass 4,000. The plan says the caps are checked while the pack is built, "not after the seal is made". Fix: also assert the length after signing (cut further or refuse, never return over 61,000), or raise the limit and the body limits a little. Add it to T-SEAL-03.
- E12-5 and E12-6 are left to the approver, as that review says: the vendor event schema is not drafted, and the CON-11 retry and 429 lines are missing from the sequence diagrams in `docs/architecture/architecture.md`. Neither changes what is built.
- Contract parse and lint were **not run** (DEC-F030-14), and I did not run them. GTE-ARCH-03 stays not run; the first implement task must do it.
- `E04`, `E07` and `E14` are still "not run". The approver should accept that they run at G5 or ask for them now.

## Assumed or interim defaults for the approver (approving G3 confirms these)
| Item | Default applied | Weakens a control? |
|---|---|---|
| DEC-F030-03 / G02-A | AI Suggestion rows are written by F-020's service log writer, create only. **Marked open, not accepted.** It departs from FR-012's "written as the signed-in user". | No. It is more restrictive. The owner must decide it; approving the plan does not settle it. |
| DEC-F030-04 / G02-B | Engager export refused (F-006 grants `own-saved-view`). Story 5 scenario 6(b) is not met. | No. More restrictive. |
| DEC-F030-06 | Story 2 (meetings) built behind F-018's switch, which ships off. | No. |
| DEC-F030-09 | N1 rule `isNoMoreRestricted`, failing closed. | No. |
| DEC-F030-11 | 14 days ahead, at most 50 meetings. | No. |
| DEC-F030-13 | Untagged PDF for the MVP; Word is the accessible format. Open, due before G4. | Affects WCAG 2.1 AA (NFR-002) for one format; the owner decides. |
| DEC-F030-15 | 40 tasks or fewer. | No. |
| DEC-F030-17 | Pack caps and seal limit (see Blocking). | No control weakened; it changes what a very long pack shows. |
| DEC-F030-18 | One CON-11 call per meeting pack, with a uuid v5 subject id. | No. |

## Checked and found sound
- Pass 1 sound items still hold; the diff does not touch them. Every FR and NFR still maps to a design element and a test.
- Plan, data model and contract agree on the seal fields (`drawnOn` by index, 32-hex digest, 16-hex `lineId`), the 160-line total and the section caps (6, 20, 15, 15, 15, 20, 45, 24 sum to 160), the 8-line AI cap, `pack-shortened`, `notShown`, and the 413 and 400 replies.
- N1 is stated in ADR-F030-04 as the reason the row is `general`.
- The browser holds no key; the seal key stays in BFF memory; every read and the assistant call are as the user; service identities are unchanged from pass 1.
- T-SEAL-03 asserts a cut pack, a seal of at most 61,000 characters and a 413 for an oversize body, so it would fail if the behaviour were missing.
- Human-owned files: the run changed none (`git status` lists only files under `specs/030-one-click-briefing-pack/`).

# Independent review: plan gate

Pass: 3
Feature: 030-one-click-briefing-pack. Reviewed against E02, E03 and the plan items of `prompts/author-self-check.md`. I read the pass 2 review, `review/plan-feedback-2.md`, and the changed files (`git status`: 8 modified files and the new feedback file, all under `specs/` or `governance/packs/`).

Blocking findings: 0

## First item: the spec at this gate
`spec.md` is not in the changed list, so the G2 record still stands. I did not run the check for G3 (the gate under review).

## Pass 2 findings: fixed or not
| Pass 2 item | Status |
|---|---|
| Blocking: caps against the spec edge case "A very long pack" and FR-006 | **Fixed.** `review/G02-plan-conflicts.md` item C quotes SF1-F030 and FR-006 against the caps (160 lines, 6/20/15/15/15/20/45/24, 10 citations, 350 records). It states the caps are interim and the owner decides, gives the two options, says `BRF-LONG-01` expects the cut result if the caps are accepted, and is marked open, not accepted. `plan.md` line 37 and the new DEC-F030-19 record it as an open decision. DEC-F030-17(c) is marked as depending on it. The seal arithmetic is unchanged. |
| Worth fixing: `research.md` line 151 | Fixed. It now says the export right for counted records is checked from a rebuild, not from the seal. |
| Worth fixing: seal margin | Fixed. `data-model.md` §3 and §6 add a length check on the signed seal (cut further or refuse, never over 61,000). The contract notes a 503 refusal. T-SEAL-03 has a seal-margin case with JSON-escaped characters. |
| Optional: list not-run reviews for the approver | Not checked in the pack; optional, and not blocking. |
| Rulings 5 to 7 (DEC-F030-13, DEC-F030-04, OI-F030-03) | Recorded in `plan.md` as decided (13 and 04, with follow-ups) and closed (OI-F030-03). The PDF tagging follow-up is "before G7". |

## What the fixes changed
Nothing broken. The section caps still sum to 160. The contract `Seal.maxLength` is still 61000, matching data-model §6. The body limits still follow the arithmetic.

## Blocking
None.

## Worth fixing
- E12-5 and E12-6 (vendor event schema not drafted; CON-11 retry and 429 lines missing from the architecture sequence diagrams) are still open, and the pack does not list them. They do not change what is built. The approver should know.
- Contract parse and lint were not run (DEC-F030-14), and I did not run them. GTE-ARCH-03 stays not run for the first implement task.
- E04, E07 and E14 are still "not run". The approver should accept that they run at G5 or ask for them now.

## Assumed or interim defaults for the approver (approving G3 confirms these)
| Item | Default applied | Weakens a control? |
|---|---|---|
| DEC-F030-19 (and 17(c)) | Pack caps are interim; the owner chooses between accepting them (and amending the spec edge case) or another design. Open. | No. It changes what a very long pack shows. The approver must decide. |
| DEC-F030-03 / G02-A | AI Suggestion rows written by F-020's log writer, create only. Open, not accepted; departs from FR-012. | No, more restrictive. The owner decides. |
| DEC-F030-04 | Engager export refused; Story 5 scenario 6(b) a known gap (owner ruling). | No. |
| DEC-F030-13 | Untagged PDF; Word is the accessible format (owner ruling); tagged PDF before G7. | One format affects WCAG 2.1 AA (NFR-002); the owner accepted it. |
| DEC-F030-06, -09, -11, -15, -18 | As in pass 2. | No. |

## Checked and found sound
- Every FR and NFR still maps to a design element and a test; the pass 1 and 2 sound items still hold.
- Plan, data model, research and contract agree on the seal size (60,807 worst case against 61,000) and the body limits (4,000 / 70,000 / 100,000).
- The browser holds no key; reads and the assistant call run as the user; service identities are unchanged.
- T-SEAL-03 asserts a cut pack, a seal at or under 61,000, and 413 on each oversize body, so it would fail if the behaviour were missing.
- Human-owned files: the run changed none.

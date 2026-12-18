# Independent review: spec gate

Pass: 2

Blocking findings: 0

Reviewed: `spec.md` (sha256 `45fc96181b30…`), `clarifications-pending.md` (`dfb052484d18…`), both matching the hashes in the G2 pack. Read against E01, the specify list of `prompts/author-self-check.md`, the pass 1 review, `review/spec-feedback-1.md` and `review/impact.md`. I relied on the pack's record of G0 and G1 and did not re-run them. I did not run the G2 check, as the rules require.

## Earlier findings (pass 1)
| Finding | State |
|---|---|
| Blocking: IT-122 against NFR-INT-03 / NFR-AVL-11 / D12 chosen by the spec on its own | **Fixed.** Q6 is in `clarifications-pending.md` and in the spec's Clarifications section, with the conflicting texts, options A, B and C, and the decision by the product owner on 10 Dec 2026 (option A) recorded as a person's decision. "Confirmed at F-007 G2" no longer appears in either file (searched). IT-122 is "Covered in part" and the baseline change request is named as the product owner's action. The pack counts agree (assumed=5, decided=1). |
| Person link: FR-009 or FR-010 | **Fixed in FR-009 and FR-010.** Both now require the person to have the same scope and sensitivity as the document. See the new item below on the stories and the pack. |
| Issue and position tested without a screen | Fixed (FR-013: BFF route tests with the pack's issue and position records; F-022 adds the tab). |
| Four lists changed by the administrator before F-034 | Fixed (FR-008: administrator-only settings route, named by the plan). |
| Word, Excel, PowerPoint on the allowed list | Fixed (FR-027 items 12 and 13). |
| What makes two uploads the same | Fixed (FR-005: same user, same parent, same title, same file content; no technique chosen). |
| Compliance owner in Q4 | Fixed (Q4 "Owner to confirm"). |

## Blocking
None.

## Worth fixing
- `spec.md` FR-001 and FR-009: FR-001 lists "person" as a parent kind, and FR-009 allows further links to "records ... of the kinds in FR-001", then says "A person is not a further record". A reader can take either reading for a person. FR-027 item 4 (`DOC-MULTI` "at least one record of every other kind in FR-001") would also then include a person. Say in FR-009 that a person is a parent kind but is linked afterwards only as a person with a role (FR-010), and exclude person from the kinds in item 4.
- `spec.md` Story 3 scenarios 2 and 3, FR-027 items 5 and 6: the new person-link rule has no acceptance scenario and no pack input. Scenario 2 mentions only records. Add to scenario 3 (or a new scenario) that a person at another scope or sensitivity is refused, and add that person to item 5 or 6, so SC-005 and the answer key can test it.
- `spec.md` Scope coverage row IT-122: until the baseline change request is raised and accepted, an approved baseline text says "queued" and the spec says "not queued". The decision settles this build, so this is not blocking. Note it is a known difference from the baseline in the G2 pack so the approver sees it with the decision.

## Checked and found sound
- Coverage table, restated numbers (4,194,304 and 4,194,305 bytes, 15 minutes, 3 seconds at 95%, 7 years, 10-second delay, HTTP 429, five fault modes, 5% reconcile, Local pack counts) and the quoted baseline text are as in pass 1 and are unchanged by the fixes.
- Every story has observable scenarios; every FR is covered; SC-001 to SC-012 are measurable. Story 1 scenario 7 and FR-005 agree with Q6.
- No technology choices beyond the baseline's own names; route, schema and label mechanism are left to the plan (A-03 to A-05, FR-008, FR-017).
- Assumptions and proposals are labelled, owned and dated; Q1 to Q5 defaults are marked `(assumed - pending review)`, none is a `[NEEDS CLARIFICATION]` marker.
- Scope is clear. No CRM, media tool, external portal or outbound sending (A-08, NFR-INT-13).
- Governance flags are answered, and each "yes" names its assessment. The AI flag is Yes for build-time content under WVR-002.
- Baseline decisions 1 to 6 are applied.

## Assumed defaults for the approver
| Question | Default applied | Contradicts a source? |
|---|---|---|
| Q1 Documents tab on each record page and a document page; no hub-wide list or menu item | A | No |
| Q2 Tag means document type plus topics from the list; no free text | A | No |
| Q3 Further links only at the same scope and sensitivity, now also for people | A | No |
| Q4 Retention label set by parent record kind; no mapping refuses upload | A | No |
| Q5 File size 1 to 4,194,304 bytes | A | No |
| Q6 (decided by the product owner, not an assumed default) | A | IT-122 text differs until the change request is accepted |

Verdict: Ready for human decision.

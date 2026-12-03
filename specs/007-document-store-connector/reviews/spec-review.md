# Independent review: spec gate

Pass: 3

Blocking findings: 0

Reviewed `spec.md` as revised after pass 2 (sha256 `9c2cb59cfb5a…`) against `governance/prompts/reviews/E01-spec-review.prompt.md` and the specify list in `prompts/author-self-check.md`. `check_gate.py --gate G1 --feature 007-document-store-connector` passes (observed; WVR-001 note shown). G2 is the gate under review and was not checked. The run changed no human-owned file (`git status` shows only the new `specs/` and `governance/packs/` folders).

## Earlier findings (pass 2)
| Pass-2 finding | State |
|---|---|
| 1. New item reachable while old removal failed; "exactly one folder" | Fixed. FR-006 and Story 2 scenario 7: the new item is returned by no route (list, details, download, direct link) until the old item is removed; the old item is the one place until then. |
| 2. No one told or retrying after a failed cross-scope removal | Fixed. Scenario 7 and FR-006 return a retryable result naming file, target folder and failed step; repeating completes without a second copy; OI-04 (c) gives F-006 the retry and the 15-minute alert. |
| 3. Whose identity makes a move | Fixed. Q8 (assumed, pending review), FR-006, Story 2 scenario 6, OI-06: the person who asked; the check covers both folders; no service fallback. |
| 4. F-007 depends on F-008 | Fixed. OI-05 asks the roadmap change and gives the fallback (F-008 contract and labels mock, or a stub the plan declares). |
| 5. Pack-version wording | Fixed. FR-027, Story 4 scenario 15 and SC-014 give both worked examples (2.2.0 gives 2.3.0; 2.3.0 gives 2.4.0). |
| 6. Audience preview permission | Fixed. OI-01 now names the preview's read of folder permissions and the drop-or-change fallback at G3. |

## Blocking
None.

## Worth fixing
1. `spec.md` "Sources used" table: lists `reviews/spec-review.md` as "Review pass 1" with hash `76a18705a540`, and omits `review/spec-feedback-2.md` and `review/impact.md`, which the pack cites. The table is stale. Fix: list the current review and feedback 2 (A4 output rule). The review hash will change again when this file is replaced, so the approver may prefer to cite the file without a hash.
2. `spec.md` FR-006, Story 2 scenario 7, FR-035: the order of the CON-12 `applyLabels` call in a cross-scope move is not stated. The new item is unreachable until the old one is removed, so say whether the label call is made on the new item before or after the removal, and that a failure of either step gives a distinct result ("moved, label not applied" versus "did not complete"). Fix: add one sentence; the plan can choose the order, but the result names must be fixed here.
3. `spec.md` FR-003, Story 1 scenario 2, Story 2 scenario 6, Integration touchpoints (SYS-006 row): the connector compares the file's scope and sensitivity with "its parent's", yet the spec says F-007 adds no call to CON-08. It is not said where the parent's values come from: if the caller supplies both, the check only catches inconsistent input. Carry to the plan: state the source of the parent's scope and sensitivity (a read through CON-08 as the signed-in user, or the caller's value, with the reason). Not blocking because it is "how", but it decides how strong IT-31 and BRU-11 are.
4. `spec.md` Assumptions and proposals table: Q8 appears in two rows (the "Q1, Q3 to Q8" row and its own row). Harmless; remove one.

## Checked and found sound
- Pack matches files: SHA-256 of `spec.md`, `requirements.md` and `clarifications-pending.md` equal the G2 pack's (observed). Coverage counts equal the pack's 83 Covered, 20 Partial, 12 Out of scope (counted with `grep`, observed). `spec.md` has 0 `[NEEDS CLARIFICATION]` markers (observed). `clarifications-pending.md` carries Q8.
- Pack line 87 ("the spec as revised after pass 2 has not been reviewed again") is true until this file exists; the approver should refresh it.
- Decisions D1 to D5 and proposals P1, P2 are applied in requirements (FR-033 to FR-037) and scenarios, and are labelled as decisions or proposals, not as defaults. Q2 is the only decided clarification; Q1 and Q3 to Q8 stay marked "(assumed - pending review)".
- The fixes since pass 2 added no requirement or scenario and broke nothing found: FR-001, FR-006, FR-008 and the Actors table still agree that the service acts only for folder set-up and the cross-scope removal; Story 2 scenario 5 ("exactly one folder") is consistent with scenario 7 now that the new item is unreachable.
- Every brief ID is covered or out of scope with a carrier (CON-05, FS-ACC-07, SYN-SEED-01 to 05, SYN-KEY-06 covered; SYN-SEED-06 to F-019; screens to F-024).
- Numbers are restated where used: 15 minutes, 10-second slow mode, HTTP 429, TLS 1.2, 5 minutes to ready, three sensitivity levels, two fault fixtures, 24 seeds.
- Out-of-scope checks hold: no customer CRM, no outbound sending, no caller-facing delete, live refused. Governance flags are answered and each "yes" names its assessment; the regulatory flag lists candidates only.

## Assumed defaults for the approver

| Q | Default | Needs confirmation from |
|---|---|---|
| Q1 | F-007 provides the move; F-006 asks for it | Product owner |
| Q3 | No queue or copy in the connector; jobs hold aside via F-012 (IT-122 conflicts with D12; confirm explicitly) | Product owner |
| Q4 | Only `general`, `sensitive`, `restricted`; content class follows sensitivity | Compliance owner |
| Q5 | One parent record per document; mismatch refused | Product owner |
| Q6 | Minimum seed counts (content types, six folders, plants, canaries) | Product owner |
| Q7 | Test-only limiter; headroom at F-036 | Product owner |
| Q8 | A move acts as the person who asked; check covers both folders; cascade authorisation is F-006's (OI-06) | Product owner |

Q2 is decided (product owner, feedback 1), not a default. Open items for people: OI-01, OI-02, OI-04 and OI-05 before G3; OI-06 at F-006 specify; OI-03 before G7.

Verdict: Ready for human decision. Items 2 and 3 are the ones most worth carrying into the plan; none needs another spec round.

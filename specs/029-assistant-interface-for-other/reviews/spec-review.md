# Independent review: spec gate

Blocking findings: 0

Pass: 3

Ready for review. Verdict: **Ready for human decision.** Reviewed `spec.md` (`0e69d7cda069`), `clarifications-pending.md` (`4d033b6e5b54`), `review/spec-feedback-1.md` and `-2.md`, and the G2 pack against E01 and the specify list in `prompts/author-self-check.md`. I relied on the valid G1 record: **Observed**, `check_gate.py --gate G1` passes.

## Earlier findings (pass 2)

| Finding | Result |
|---|---|
| B2 No workable class rule: "links or assigns a person" blocked every sourced answer | **Fixed.** FR-007 now has the fixed list from Decision SF2 (interaction, person, link, relationship assignment: `general-personal`; assessment: `opinion`; issue, position, position version, risk: at least `sensitive`; organisation, commitment, document: own level; unlisted: `restricted`). A responsible-person field that is not sent does not count. FR-017, Story 2 scenario 10 (each type tried alone) and SC-002 match. |
| B7 Name check revealed hidden people and needed a wider read | **Fixed.** FR-007, Q7, Story 2 scenarios 8, 11 and 14, and the SYS-006 row now say: question and reply are checked only against people the asking user may open, read as that user, with no wider read. The matching rule is testable (full name or recorded alternative name, ignoring case). The limit is stated as OI-08. Scenario 14 adds the identical-reply test. |
| Story 2 scenario 4 (delivery marker) | Fixed: "where that user's reply is fully answered". |
| FR-015, Story 5 scenario 3, SC-007 (per-client 429) | Fixed: DEC-F019-13 exception stated in all three. |
| FR-023 (hub clients, no client identity) | Fixed in substance: a list is named and a token with no verifiable client is refused on every route. See the wording point below. |
| SYN §8.3 row "assumed" | Fixed: now "decided, Q3". |

## Blocking
- None. I checked what the fixes changed and found nothing that builds the wrong thing, weakens a control or leaves a decision open.

## Worth fixing
- `spec.md` FR-023: "one list held in the identity mock's configuration and read by the backend-for-frontend's sign-in check". A mock is not a source of truth in a client environment, and this names a build choice. Say "a list of the hub's own clients, held in reviewed code or configuration"; the plan decides where.
- `spec.md` Sources used, row for `spec-feedback-2.md`: hash is "in the G2 pack", but the pack's section 1 table lists only four files (`spec.md`, `requirements.md`, `clarifications-pending.md`, `feature.json`). **Observed**: `spec-feedback-2.md` is `f568bf71a300`. Put the hash in the spec row or add it to the pack.
- `spec.md` Story 2 scenario 14: "the two AI query entries are identical apart from the request identifier". The time differs, and "records used" depends on what the assistant mock returns for different question text. Say "identical in outcome and records used" and state that the test question pair is chosen so that the mock gives the same retrieval, or compare outcome and records used only.
- `spec.md` Story 1 narrative: the example "which meetings have we had with ACT Government in the last six weeks?" is, under FR-007 and scenario 7, an "ask in the hub" reply (interaction sources). A reader may expect an answer. Add one phrase saying the first build returns "ask in the hub" for it, or pick a document or commitment example.
- `spec.md` FR-007 name check: a source title that holds the name of a person the user may **not** open is delivered, because only people the user may open are matched. This is the decided Decision SF2 trade-off and OI-08 states the limit generally, but the privacy assessment should name this case explicitly (the user can already see that title in the hub).

## Assumed defaults for the approver

| Item | Default | Reviewer's view |
|---|---|---|
| Q6 F-019's `restricted` labels | Labels say what a field may hold; FR-007 works out what a reply does hold | Sound. It is less strict than the literal words of SF1 B2; the literal reading delivers no answer at all. Confirm it. |
| Q8 Counts and delivery markers | FR-017 counts (5 write, 5 out of scope, of the other 10 at least 6 fully answered, at least 3 "ask in the hub", at least 4 spanning scopes and levels); extra delivery markers; 40 canaries unchanged | Sound. The counts fit inside 10 (6 + 3 = 9). Achievable now that the class list is fixed. |

## Checked and found sound
- **Observed**: the spec's hash `0e69d7cda069`, `clarifications-pending.md` `4d033b6e5b54` and `requirements.md` `3571d19b6278` match the G2 pack. `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 9 lines with "(assumed - pending review)"; the pack says 9; `clarifications-pending.md` ends `assumed=2 open=0`.
- Every Decision SF1 and SF2 item is applied: Q1 option A, approved list (mock identities only, not editable at run time), class rule, token isolation (FR-023), connector obligations (FR-012, FR-024 to FR-027), minimum counts (FR-017), 50 × 4 permission pack (FR-028).
- Numbers from the baseline are restated: 20 questions, 5 write attempts, 2,000 characters, 10-second slow mode, HTTP 429, 90% within 30 seconds, 200 asks, 40 canaries.
- Every FR names its stories; every story scenario has an observable outcome; the coverage table lists CON-18, FS-ASK-02 to 07, IT-16, IT-119 and the SIM, SYN and NFR ids with a reason for each not-applicable row.
- No technology choice appears beyond the FR-023 wording noted above. SYS and CON ids are used in the touchpoints table.
- Governance flags are answered; each "yes" names its assessment; none decides whether a legal obligation applies.
- Read-only behaviour, no outbound call, simulated-only mode, and the blocks on sandbox and live are stated and testable. Nothing sends anything outside the organisation on its own.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/spec.md` | Draft, revision 3 | `0e69d7cda069` |
| `specs/029-assistant-interface-for-other/clarifications-pending.md` | Draft | `4d033b6e5b54` |
| `specs/029-assistant-interface-for-other/review/spec-feedback-2.md` | 2026-12-08 | `f568bf71a300` |
| `governance/packs/029-assistant-interface-for-other/G2-pack.md` | Revision 3 | not hashed (its own table checked) |
| Baseline documents, as listed in `BASELINE-MANIFEST.md` | FS v1.5, NFR v1.5, SIM v1.5, SYN v1.3 | Covered by the G1 gate check |

# Clarifications pending — F-030 One-click briefing pack

Needs input

## Answered: Q1 to Q6

Written at the specify stage on 2026-12-08. The product owner accepted all six recommended defaults at G2 pass 1 on 8 December 2026 (`review/spec-feedback-1.md`, "Defaults"), with the changes shown. They are now decisions and are no longer marked "assumed".

| Q | Question | Decided | Change made by the same feedback |
|---|---|---|---|
| Q1 | Where is Brief me for a calendar invite? | A: in the hub (Briefings page, Home tile), own calendar, opt-in only | B6: built only after F-018 merges |
| Q2 | Save or export while "AI draft"? | A: only once Reviewed | B4: the AI log holds references only. B3: nothing is saved at any status |
| Q3 | Who opens a saved pack? | A: only its maker | B3: enforced on every route, or no saving. It cannot be (Q7) |
| Q4 | Where does an export go? | A: download only | B1(a): export right and every source re-checked |
| Q5 | Which parts of design system §12.2? | A: all but the message guard | Dropped and renamed parts are listed in FR-031 |
| Q6 | Filter choices and what they narrow | A | FS-DM-05 cited; "Stakeholder" side roles of FS §5.4 |

## Open for review: Q7 to Q10

Raised while applying feedback 1, with no person available (`prompts/clarify-headless.md`). **All four defaults were confirmed by the product owner in `review/spec-feedback-2.md` (8 Dec 2026): option A of each.** Each is applied in `spec.md` and marked "confirmed, SF2-F030". Each is the more restrictive option and adds no access right. Consequences the owner asked the spec to state: an organisation pack will be nearly empty (Q8); an Engager's exportable pack will usually be thin (Q9); Executives and Approvers get a "From records" history instead of AI lines (Q10, FR-037).

## Q7 — Does saving a briefing pack stay dropped?

**Why it matters**: B3 says every route must refuse anyone but the maker, or saving is dropped. Records are owned by a team for each scope and sensitivity (FS-ACC-04, NFR-SEC-A10, MS-17), so the record store returns a saved pack to every cleared colleague. A filter in the hub's service does not cover a direct call to the store with the person's own account.

| Option | Answer | Implications |
|---|---|---|
| A | Dropped; download only | No reopen; the person briefs again. No schema change |
| B | Save, filtered by the hub's service only | Colleagues can read the pack from the store; does not meet B3 |
| C | Make briefing packs user-owned, as an approved exception to the team-ownership rule | A baseline change, an ADR, real-store evidence and the OI-12 schema change |

**Recommended default: A.**
**If another option is picked**: C restores saving under the conditions listed in FR-019. B needs B3 to be withdrawn.

## Q8 — Are organisation and issue packs widened beyond direct links?

**Why it matters**: A link joins a person to an artefact. Nothing links an artefact to an organisation, so under "direct links only" an organisation pack shows key contacts, relationship owners and the status point, and nothing else. An issue pack has no path to commitments or risks.

| Option | Answer | Implications |
|---|---|---|
| A | Direct links only, as B5 says | Organisation packs are thin; briefing on a person is the useful route |
| B | Organisation packs add one step: the records its own external people have a link to (no child organisations) | A full organisation pack; changes the FR-006 table, FR-030 and the answer key |
| C | B, and issue packs add the commitments and risks of the issue's linked people | Fuller, but can show items unrelated to the issue |

**Recommended default: A**, because B5 says so. The author's view is that B is what a person briefing on an organisation would expect (**Proposal**).
**If another option is picked**: the FR-006 table is edited; no new access right is involved.

## Q9 — May an Engager export a record that has no responsible person?

**Why it matters**: "Own" means the user is the responsible person (F-006 FR-004). A link, relationship assignment, assessment and position version have none. Almost every pack draws on a link.

| Option | Answer | Implications |
|---|---|---|
| A | Not own: such a pack is refused | An Engager can export only a very small pack |
| B | Judge a child record by its parent (a link by its interaction or other artefact) | Engagers can export packs of their own work; widens how F-006 reads "own" |

**Recommended default: A.**
**If another option is picked**: B is a change to F-006's rights rule, with an ADR and new tests.

## Q10 — Is an Executive or Approver shown AI lines?

**Why it matters**: B1(b) lets them generate and read but not save or mark Reviewed. Manifest decision 1 says a person reviews every AI output before it is used, and they cannot. They also have no create right for the AI Suggestion log entry.

| Option | Answer | Implications |
|---|---|---|
| A | No AI lines; records-only pack | No AI summary for Executives, a main audience |
| B | AI lines shown as "AI draft", logged by the AI query entry only | Unreviewed AI text is read and used; no suggestion log entry for them |
| C | Give them the create right for log entries and let them confirm | A new access right, against the feedback's rule |

**Recommended default: A.**
**If another option is picked**: B needs the owner to accept how it meets manifest decision 1 and FS-AIG-04.

assumed=0 open=0

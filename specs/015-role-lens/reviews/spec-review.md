# Independent review: spec gate

Pass: 3

Blocking findings: 1

Verdict: not ready. Both blocking findings of pass 2 are fixed. The rewrite for them left one case, a suggested role that is no longer allowed, that contradicts FR-014 and FS-AIC-03. The fix is a few lines.

## Blocking

- **B1. `spec.md` Edge Cases ("A suggested role is on the wrong side or has since been retired") and P-06, against Terms ("pending suggestion", "shown"), FR-012 (a), FR-014 (Outcome), Story 5 sc. 5 and SC-004.**
  - The edge case now gives the suggested person a row. The user picks a role, and "the entry keeps no outcome".
  - FR-014 and Story 5 sc. 5 say a save in which the user picks another role records "edited". SC-004 says 100% of suggestions a user acts on and saves have an outcome. FS-AIC-03 says each proposal and its outcome is logged.
  - An entry with no outcome stays pending. By the Terms paragraph it is still shown while the draft is open to that user and AI is on. So it can come back as a row and block the confirm (FR-012 (a)) after the user has already chosen the role. The words "has no link of its own" do not settle this.
  - P-06 calls this suggestion "never shown", but its person is shown.
  - Fix:
    - Record "edited" when the user picks a role for that row and saves, and "rejected" when they remove it.
    - Remove "a role no longer allowed" from P-06.
    - Put into the definition of "shown" the condition the AI-Off edge case already uses: a suggestion is not shown, and blocks nothing, once the draft holds a link for that person.
    - Add an acceptance scenario for the case, so the answer key (FR-018 item 7, FR-019) has one result.

## Worth fixing

Both come from the change that moved the suggested person into the log entry.

- **FR-015 and P-09:** only the mode of the field "roles" and the switch for all AI hide a suggestion. F-019 also holds a mode for "people" (`ai-enabled-fields.ts`). With "people" Off and "roles" on Suggest, an AI-suggested person would still be shown. Fix: hide the suggestion when either mode is Off (FS-AIG-01).
- **FR-014 "Access" and FR-010:** the log entry takes its access from the interaction alone, while a link takes the stricter of the interaction and the person (RS-03). The spec guards "screen or route" only. Reports and exports of the log (FS-AIG-04, "reportable") and AI sources could name a person the reader may not open, also after the outcome is recorded. Fix: say the rule binds every surface that reads the entry (constitution P7), and add an open item for G3 and the D14 assessment on how the real record store enforces it.

## Earlier findings (pass 2)

| Finding | State |
|---|---|
| B1 saves that F-016 refuses | Fixed (FR-011, FR-014, Story 4 sc. 4, Story 5 sc. 4, P-05) |
| B2 link with no role | Fixed (held in the log entry; RS-04 unchanged; OI-F015-06) |
| "AI confirmed" needs a change to F-016's save | Fixed (FR-013, FR-014) |
| One sentence for a visible and a hidden missing role | Fixed (FR-010, FR-012, Story 4 sc. 3) |
| Roles seen wording | Fixed (Story 3 sc. 4) |
| SYN-CHK-08 row | Fixed ("Covered in part") |
| Ask sources list | Fixed (Terms, FR-005, P-07) |

## Assumed defaults for the approver

No item is marked `(assumed - pending review)`. Q1 to Q7 were decided by the coordinator agent under DLG-001, not by the product owner in person. These proposals are still to be confirmed.

| Item | Proposal | Reviewer's note |
|---|---|---|
| P-03 | At least 4 multi-role people in the Local pack | No objection |
| P-06 | An unseen suggestion keeps no outcome | No objection for AI Off; wrong for a role no longer allowed (B1) |
| P-07 | Form pick lists and the Ask sources list need no lens | No objection |
| P-08 | The person-page sentence | No objection |
| P-09 | AI Off hides the suggested person too | No objection; add the "people" mode |
| P-10 | A suggestion for a person the owner may not open blocks nothing | No objection |

Also for the approver, from the pack's "Please check" list:
- FR-012 case (b) can arise only from loaded data, and it needs the unapproved means of OI-F015-04. It is the one item that could stop the plan.
- G2 is held until F-016 merges.

## Checked and found sound

- The G1 gate check and the baseline hash check pass (Observed).
- The four SHA-256 values in the G2 pack and the hash of `spec-feedback-2.md` match the files (Observed).
- `sdd/F-016` is still at `b028927`. Read there (code not run): the form stops a save while a row has no role; the create and change requests need a person and a role; every new link is written as "user"; an unchanged pair is kept; the two missing-role sentences are as the spec quotes them.
- `link.schema.json` already allows role source "ai-confirmed". RS-04 in the records mock refuses a link with no role, as A-01 says.
- `ai-suggestion.schema.json` has the outcomes "accepted", "edited" and "rejected", with user and time.
- The uncommitted changes are only in `specs/015-role-lens/` and `governance/packs/015-role-lens/`.
- Not checked: the SHA-256 values in the spec's "Sources used" table, `sdd/F-023` and `sdd/F-051` again, and coverage rows whose text did not change.

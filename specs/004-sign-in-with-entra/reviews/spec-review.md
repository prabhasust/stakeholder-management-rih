# Independent review: spec gate

Blocking findings: 0

Pass: 3. I read the pass 2 review and the product owner's G2 feedback #2 (`review/spec-feedback-2.md`). Then I checked each earlier finding, and what the fixes changed, against E01 and the baseline. G1 passes (`check_gate.py --gate G1 --feature 004-sign-in-with-entra`, Observed, WVR-001 noted). I relied on the G0 and G1 records and did not run G2. `git status --short` shows only the untracked `specs/004-…` and `governance/packs/004-…` folders, so the run changed no tracked human-owned file (Observed).

### Earlier findings
| Pass 2 finding | State |
|---|---|
| B1: Gov-Sim accounts gave two outcomes by mode; SIM-TEN-02 not cited | **Fixed.** SIM-TEN-02 is cited (baseline line 279 checked). FR-005 puts the 25 accounts in a separate simulated Gov-Sim tenant, and they are refused as "not signed in" in every mode. The fallback is a MUST NOT. The Gov-Sim case is gone from FR-034, SC-008, Story 2 scenario 6, the edge case and the Actors row, and now appears in FR-005, Story 2 scenario 11 and SC-002. FR-035 gives each account kind one outcome per mode, which meets SIM-DAT-10. The SIM open question Q4 is recorded as applied for this build only |
| W1: no seeded account with no hub group | **Fixed.** FR-034 requires at least one, chosen so that every SIM 6.2 persona keeps an account that can sign in, and recorded in the answer key. SC-004 and SC-008 count it |
| W2: account state at T for the leaver and the starter; content type 24 split | **Fixed.** FR-036, Story 2 scenarios 8 and 9, the edge case, SC-001 and SC-009 match. The split is marked in the pack and in `clarifications-pending.md` as the author's reading for the person to confirm |
| W3: O-01 did not cover `User.Read` and the backend scope | **Fixed.** O-01 and FR-012 now cover both. The owner is the security lead, due at G3 |
| W4: SYN-GEN-06 hand-edit route | **Fixed.** FR-033 and Story 5 scenario 10 allow regeneration only, which keeps SYN-SEED-01 true |
| W5: "No … MUST" wording | **Fixed.** FR-007 and FR-032 now say MUST NOT |

## Blocking
None.

## Worth fixing
- `spec.md` FR-005 (sandbox sentence), Story 2 scenario 11 and SC-002 (second sentence): in sandbox mode, the spec has the real Gov-Sim tenant issue a "valid token" that then reaches the backend.
  - The outcome is right: "not signed in", the same in every mode.
  - The route to it may not exist in a real tenant. If the hub is registered in Evo-Sim only, a Gov-Sim user may be refused at sign-in, before any token for the hub's backend exists. A person following the sandbox run sheet could then find no token to send, and SC-002's "25 of 25 … with a valid token" could not be run as written.
  - This does not change what gets built in simulated mode, so it is not blocking.
  - Fix: say the Gov-Sim outcome is "not signed in" whether the identity service refuses at sign-in or the backend refuses the token. Word the sandbox half of SC-002 as "no Gov-Sim account obtains hub data", and leave the exact sandbox step to the plan's run sheet.

## Checked and found sound
- The fixes broke nothing I could find:
  - FR-035's counts add up: 45 less the no-hub-group and disabled accounts, plus 1 or more, plus 1, plus 25. They match SC-004 and SC-009 ("all 70"), with the fault fixtures left out under FR-029.
  - The major projects lead is one of the six P-05 accounts (FR-025), so disabling them leaves every SIM 6.2 persona able to sign in (Story 1 scenario 8).
  - The leaver's outcome, "not signed in" at sign-in with no token, matches FR-003 and the FR-035 row. The note in `clarifications-pending.md` explains why that outcome matches Gov-Sim's for a different reason.
  - FR-031 adds the account-kind outcomes to the answer key, which matches SYN-KEY-06.
- Every point of feedback #2 is applied where `clarifications-pending.md` section "G2 feedback #2" says. The Q7 and Q8 rows are updated, and no text still describes the old Gov-Sim "not allowed" outcome (grep across the spec, clarifications, checklist and impact, Observed).
- The hashes in G2 pack section 1 match all five files (Observed, `shasum -a 256`). The checklist has 24 items, all ticked, and `spec.md` has 0 `[NEEDS CLARIFICATION]` markers.
- `review/impact.md` lists the downstream effects of FR-035 and FR-036 for the plan: account state, two issuers, and extending F-002's mock credentials rather than adding a second model. Nothing downstream exists yet to invalidate.
- The open items have owners and gates and do not change what the spec requires: Q10/O-03 by G4, P-05 by G3, O-01 by G3, O-02 before G3. Pass 1 and pass 2 found the governance flags, actors, data classes and touchpoints (SYS-001, CON-01) sound. They are still consistent, and the new Actors and touchpoint rows reflect the two tenants. Nothing brings in out-of-scope systems or sends anything outside the organisation.

# pr gate feedback #8

G5 (code) returned for F-022 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-022), 18 Dec 2026. The owner's rulings DEC-F022-15, DEC-F022-16 and DEC-F022-BUDGETS-2 are applied correctly (pr review pass 7). One item is left, and the owner has now ruled on it.

What the coordinator checked on 8a300fa807 (Observed):
- Cloud gate suite F-022-20261217T132514-25c4: 61 files failed, gitleaks 0. Five were not in earlier lists. access-plants-and-special-users, register-owners and interaction-form-recovery pass on the laptop; relationship-access-log and trust-facts pass alone on this branch (19 of 19) and on the base. Load, not F-022. Every other failure is a known base or load failure.
- Pictures check: the admin screenshot register-filter-retired-role failed once and passes alone on the base and on this branch (flake). Capture CAP-02 and CAP-12 fail on the base too: not F-022's. List all three in the pack as known.

OWNER RULING, 18 Dec 2026 (product owner, also tech lead under WVR-001, in chat: "Yes, raise to 11"; recorded as DEC-F022-BUDGETS-3):
The store-call budget for discardOpenDraftUnseen in nfr-verification-plan.md is raised from 4 to 11, the count measured in tests/system/f022-store-budgets.test.ts. This is the new ceiling: any later rise fails. No other budget, page-time budget or earlier feature's budget changes.

What to do:
1. Set discardOpenDraftUnseen to 11 in nfr-verification-plan.md and in tests/system/f022-store-budgets.test.ts, with a comment naming DEC-F022-BUDGETS-3. Change nothing else in either file.
2. If the test then stops at a later line on another door not named in DEC-F022-BUDGETS, -2 or -3, do not raise it: leave it red and list the door, the measured count and the budget for the owner.
3. Run f022-store-budgets, record-cursor and f009-roles alone, and record the result. Do not run the whole npm test.
4. Add to the pack: the known failures above, the pass 7 review's worth-fixing notes (record-cursor is a parity check with the key, ruled by DEC-F022-15; the f009-roles comment), and OI-F022-CURSOR.
5. Commit no test-results/ change. Keep everything that passes now.

Test values: no test or synthetic file may hold a value that looks like a credential (a long random string named key, token, secret or password). Use short obvious fakes such as "test-token-not-a-secret", so the secret scan has nothing to flag.

# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed the diff of the plan-feedback-1 round against `review/plan-feedback-1.md` (rulings 1 and 2) and the pass-1 review. I followed E02 and E03. `check_gate.py` G1 and G2 pass (Observed), so `spec.md` is unchanged since G2 and there is no spec change to list. I did not run the G3 check. I could not parse or lint the OpenAPI file (DEC-F045-16 states the same). Only the changed text was re-read; unchanged text was not re-reviewed.

## Pass-1 findings
| Pass-1 finding | Status |
|---|---|
| Blocking: the no-user job's third write (access-log `refused`) | **Fixed.** The access-log write is removed from `policy-watch-ports.md` §1 step 1, architecture S1 and B4, `test-strategy.md` T-SRC-01 and T-SVC-01, `plan.md` P6 and `data-model.md` §7. The refusal goes only to the job's operational log (CF-11, no payload). The OI-F045-SVC text in `change-requests.md` matches the ruling. DEC-F045-21 records it. T-SRC-01 asserts the log line and that no hub table gains a row. Threat E1a covers it. |
| `consultationTitle` spelling | Fixed (`data-model.md` §5). The one remaining `consultationTitle` is CON-16's own field in the architecture sequence, which is correct. |
| "four setting keys" | Fixed ("five"). |
| Receipt cap on rows or calls | Fixed. The cap is on CON-16 calls (10 per list request), in the contract, ports, DEC-F045-07, `nfr-verification-plan.md`, T-RCP-08, D1 and the architecture. `WatchListRow.receipts` holds 10 and carries `not_checked`. |
| Store-call budgets | Fixed. I re-counted: list 1+1+1+1+1+1+1+2+1 = 10; item (read-only) 9; item (Q4) 11; decide 9+link+decision+2 log = 13; reject 11. All match T-SPEED-02, `plan.md` and the contract. |
| A GET that stores | Fixed. The list never stores. Only `getWatchItem` for a Q4 viewer stores, with the log entry first, and a log or store failure gives 200 with `statusStored:false` and `statusNote` (UI-F045-12). Threat T5 and T-RCP-09 to 11 added. |
| `decideSuggestion` partial failure | Fixed. The link is written first, then the decision. The next accept completes it (DEC-F045-23, T-SUG-10). |
| `portalCredentials()` extra tries | Fixed. One credential per receipt in the started system. The showcase extra tries have their own budget (T-SPEED-04) and the list cap counts every try. |
| Threat for suggestion-rule cost | Fixed (D3, T-SPEED-05). |
| Contract parse and lint | **Not fixed, as the ruling allowed.** The tools were not available. DEC-F045-16 stays Open for a person and the pack does not claim GTE-ARCH-03. |
| DEC-F045-09 scope match | Fixed. Marked Decided. |

## Blocking
None.

## Worth fixing
- `contracts/policy-watch-bff.openapi.yaml` `decideSuggestion` and `data-model.md` §3: the fix added a rule the ruling did not ask for. If another user's reject wins a race, the link this request made is archived again. This is sound, since it avoids an active link against a rejection. But it is a second write on a failure path with its own log entry, and the contract does not say how the request knows it made the link as opposed to finding one. T-SUG-07 covers the outcome. Fix: add one sentence to the contract and to T-SUG-07 on how "made by this request" is determined (for example, the link's create result).
- FR-014 lists the approved-source refusal as an audit record "who, when, what" that a test can find. The ruling puts the job's refusal only in the operational log (CF-11: target, operation, outcome, reason, no who). The approver should confirm this reading. A job has no user, and the Administrator's refusal still goes to the access log (CR-F045-05). T-SRC-01 does make the log line testable.
- DEC-F045-22's 5-minute re-store threshold is the author's own number and is marked Proposal. The approver should confirm it.
- Open for people, and correctly not decided in the plan: OI-F045-SVC, P-03 and DEC-F045-03. The spec says the plan gate does not pass while the first two are open. Run the contract parse and Spectral lint (command in DEC-F045-16) before approval if a person can. `unevaluatedProperties` with `allOf` and `oneOf` may be flagged.

## Checked and found sound
- The requirement-to-design map and the Constitution Check carry over from pass 1. I saw nothing in the diff that changes them.
- No human-owned file was changed by the run. The only changed tracked files outside `specs/` and the G3 pack are in `docs/architecture/architecture.md`.
- No stale text remains for the old rules: grep finds no "10 receipt reads", "10 rows", "four setting" or access-log refusal by the job. The remaining `access-log refused` entries belong to the Administrator path (CR-F045-05).
- The new tests each have a pass and a fail criterion, and none uses a credential-like value.

## Assumed defaults for the approver
| Item | Default applied | Contradicts a source, weakens a control or adds scope? |
|---|---|---|
| DEC-F045-22 store only on change or after 5 minutes, Q4 only, `getWatchItem` only | Proposal | No; it is the most restrictive choice |
| DEC-F045-23 link first, lost race archives the link | Proposal | No |
| DEC-F045-24 one credential in the started system | Proposal | No |
| DEC-F045-07 cap of 10 CON-16 calls per list | Proposal | No |
| DEC-F045-04, -05, -06, -08, -13, -15 | As in pass 1 | No |
| DEC-F045-03 CON-16 called as its listed identity after sight is decided | Proposal | The security lead must confirm (already a condition) |

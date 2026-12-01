# Privacy and automated-decision assessment — F-004 (D12, short form)

**Status**: Draft. The compliance owner decides. The spec's flag "Scores, ranks, profiles or records opinion
about a person" is **No**, so a full D12 is not triggered; this short form covers the personal data F-004
does touch (work identity, group membership, sign-in events), as REG-003 may apply (not decided here).

## Personal data handled

| Data | Class | Where | Real or synthetic in this build | Kept? |
|---|---|---|---|---|
| Signed-in user's name, UPN, object identifier, groups (token claims) | general-personal | Browser session storage (MSAL), backend memory per request, `/api/me` reply | Synthetic (simulated); real only in sandbox (synthetic tenant accounts) and live | Not stored by the hub |
| Directory users, groups, memberships (CON-01 reads) | general-personal | CON-01 memory during a call | Synthetic | Not stored (P20) |
| Sign-in and refusal log entries | security | Standard output; monitoring from F-008 | Synthetic | Retention set with F-008 |
| Seed records about invented people | general-personal (invented) | Repository | Invented only (FR-032) | Yes, as test data |

## Automated decisions

The backend decides "signed in", "not signed in" or "not allowed" from the token and the hub-group setting.
This is an access-control check, not a decision about a person's rights or interests beyond using the hub;
the person can ask their administrator to change group membership. No scoring, ranking or profiling.

## Minimisation

- `/api/me` returns only the caller's own claims; no other person's data.
- CON-01 selects eight user fields; no contact phone, address or manager.
- Logs carry the object identifier only (P-06, DG-03). The identity mock's request log, which is the
  record of refused sign-ins in simulated mode, carries outcome, error code and request identifier and never
  the account name (FR-011, CHK020). The web app requests no `User.Read`, so it reads no profile beyond the
  token claims (CHK012). The generation log holds the review record's path and hash and no name (CHK005).

## Open points for the compliance owner

- Whether REG-003 (directory records about people) and REG-005 (sign-in logging) apply.
- Retention of sign-in logs (with F-008).

Decision: ____ (compliance owner)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |

# Independent review: plan gate

Pass: 2

Blocking findings: 0

Evidence labels: **Observed** = I read or ran it in this session; **Inferred** = reasoned. I read the pass-1 review and `review/plan-feedback-1.md`, then checked each earlier finding against the working-tree diff (`git diff HEAD`).

**First item: what changed in the spec.** Nothing. `spec.md` still hashes to `8e0acd978bf1`, the G2-approved value (**Observed**). `checklists/spec-changes.md` lists no change. I relied on the G2 record from pass 1.

## Earlier findings

| Pass-1 finding | Status | Evidence (**Observed**) |
|---|---|---|
| Blocking: caller rule fails open for `unknown` | **Fixed** | See the list below. |
| `G3-pack.md` §3 "one direct call" | Fixed | Now "There is no direct call (NFR-INT-06)". The DEC-F039-07 "before any hosted run" gate, the unlinted contracts (DEC-F039-17) and "E12 not run" are all in §3. |
| `plan.md` P3 status | Fixed | "PASS at plan; E06 at G5". |
| `AppActionReply.items.items` open object | Fixed | The contract now says T-CTR-03 is the only check that refuses an undeclared property. |
| 403 on Dynamics routes undescribed | Fixed | New `DynamicsForbidden` response: `power-app` or `unknown` caller, or the target refusing the user. It says a disabled connector is 503. All four Dynamics 403s use it. |
| DEC-F039-03 / T-TOV-01 wording | Fixed | The entry is passed only as a code argument by a test. `NODE_ENV=test` is a second guard, never the source. This is in the plan decision row, T-TOV-01 and E-02a. |
| P5 / DEC-F039-17 unlinted contracts | Reported in the pack | The pack states it. |
| E12 not run | Stated in the pack | See above. |

Blocking finding, what the fix changed:
- `plan.md` DEC-F039-13: web and Dynamics routes accept only `web-app`. `power-app` and `unknown` get `403 caller_not_allowed_on_route`. An empty or mistyped list refuses. Status is **Decided** at plan feedback 1, with the security lead to confirm at G3. The "keeps today's access" wording is removed.
- The same rule is in `plan.md` P7, the CON-20 section, the threat table and CR-F039-03. CR-F039-03 now says the change affects any token whose `azp` is not the web client.
- `ADR-F039-03` option 1, Decision and Open are updated. The open item is closed and points to the G3 confirmation.
- `threat-model.md` S-03 and Residual risk describe the fail-closed control, with a stated cost: a mistyped web client id causes an outage, not a leak. `research.md` F-1 is updated.
- `f039-bff.openapi.yaml` description and `securitySchemes` are updated.
- `test-strategy.md` adds:
  - T-CALLER-05: an empty list, which also makes the Power App client `unknown`, so it gets 403 on web and Dynamics routes.
  - T-CALLER-06: an `unknown` `azp` gets 403 on every route in the route table, including app-actions. The route list is built from the table. The test value is `test-azp-not-listed`, an obvious fake.
  - T-CALLER-07: two listed client ids, a third unlisted id, and a `web-app` token that still gets 200.
  - T-CALLER-01 to 04 are kept. The plan test map for FR-006 cites T-CALLER-05 to 07.
- `architecture.md` §34 trust boundary B1, the Dynamics sequence and S4 match the rule.
- I found no test value that looks like a credential.
- The pack hashes for the 10 changed files all equal the files as they stand (**Observed**, `sha256sum` against the pack). `spec.md` is unchanged.

## Blocking
None.

## Worth fixing
- `plan.md` line 422, ADR-F039-03 row: "Power App refused elsewhere" is stale. Say "every route except app-actions accepts only `web-app`". This is wording only.
- `f039-bff.openapi.yaml` app-action 403 description: "whether it is the web client, another listed value or an unknown one" is hard to read. Say "the token's client application is not a listed Power App (a web-app or unknown caller)". This is wording only.
- The new rule affects F-004's existing routes (CR-F039-03). The plan says existing web-app callers are unaffected, because their `azp` is the web client. It rests on the identity mock stamping `settings.webClientId` (**Inferred** from pass 1). T-CALLER-07 proves a `web-app` token still passes. The F-004 owner should see this at G3.
- The pass-1 notes on E12 (not run) and the unlinted contracts (DEC-F039-17) still stand. Both are now stated in the pack.

## Checked and found sound
- All other pass-1 "sound" items are unchanged. The edits touched only the caller rule, test wording and pack text, and none of those sections changed.
- The fix adds no scope. It removes an open option and uses the more restrictive one. This is consistent with P7 (fail closed) and with the coordinator's decision under DLG-001.
- The rule is one central check in the token step. S-03's tests cover `power-app`, `unknown`, an empty list, a second listed id and the web-app positive case, so the failure scenario in pass 1 is now tested.

## Assumed defaults for the approver (not blocking)
Unchanged from pass 1, except as follows.

| Item | Default in the plan | Note |
|---|---|---|
| DEC-F039-13 | Fail closed: only `web-app` on web and Dynamics routes | The approver (security lead) confirms at G3. This is no longer open. |
| DEC-F039-06, -07, -08, -11, -12, -14, -15; CR-F039-01 to 06 | As in pass 1 | CR-F039-03's effect is wider; see "Worth fixing". |

Verdict: ready for G3. Nothing blocks approval.

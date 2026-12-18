# Independent review: plan gate

Blocking findings: 0

Pass: 2. Checked the revised plan files (uncommitted in the working tree) against pass 1 and `review/plan-feedback-1.md`, following `E02-architecture-plan-review` and `E03-security-threat-review`.

- `spec.md` is unchanged since G2 (`b3e4a85065f0`). `check_gate.py --feature 034 --gate G2` and `--baseline` passed (observed, WVR-001 in force).
- 19 file hashes in the G3 pack match the files (observed). I did not compare the rest.
- I read the merged code behind the changed parts of the design. I ran no tests and no contract lint.

## Earlier blocking findings

| ID | Result | How |
|---|---|---|
| B1 usage data and clock | Fixed | One whole-week rule (`data-model.md` §5.1a, CR-14); the key uses week and minute offsets |
| B2 `admin.action` | Fixed | `table=` dropped; the keys left are all on F-008's list; the logged-change step sends it after success |
| B3 two entries per add | Fixed | The id is chosen before logging; `ChangeToLog` and `createRecord` are in CR-05 |
| B4 AI switch | Fixed as decided | Read only; FR-009 recorded as not met for that key |
| B5 migration check | Fixed | Separate count-only step; compares "field set" with the sum over known codes (see below) |
| B6 P6 usage marks | Fixed | One create-only row per week, user and mark kind |
| B7 names on records | Fixed | CR-15; assessments and topics recorded as not met |
| B8 limits | Fixed | The largest allowed values fit the setting column, the log and the body limit |
| B9 unknown setting row | Fixed | `oneOf` with `UnknownSettingView` |
| B10 unusable access settings | Fixed as decided | No new read; the edge case is recorded as not met |
| B11 FR-008 conflict | Fixed | Option B (CR-13); T-AREF-08 is no longer skipped |

Earlier "worth fixing" items: all applied except one. **Contract lint has still not run**, although plan feedback 1 asked for it before return (DEC-F034-20). Run the command in `plan.md` "Commands" before approving. WVR-PERF-01 is still unrecorded; the plan now says so correctly.

## Blocking

None.

## Worth fixing

All of these concern text or behaviour that the revision changed. They can be carried into tasks.

- `contracts/cross-feature-deltas.md` D-13 and `change-requests.md` CR-13: the ring-fence probe asks for `reference-values/category?includeRetired=true` as every probe user (`mocks/ring-fence-probe/door-registry.ts:138`). After CR-13, everyone but the administrator gets 403, which the probe counts as "refused". The probe would still pass but would no longer test what those users can read from the door. Fix: drop `includeRetired=true` from that probe request and add the file to CR-13.
- `contracts/cross-feature-deltas.md` D-15 item 1: `referenceNames` is classed `general`, but `referenceNames.sentiment.name` is the sentiment itself, which the canonical schema classes `opinion` and secured. Masking is designed correctly; the label is wrong. Fix: class the `sentiment` entry `opinion`.
- `data-model.md` §2.4 step `check` (ADVISORY, inferred): `sentiment` and `statusRating` are secured columns. If the real store's service identity cannot read them, "field set" and the sum could both be 0, and the check would pass without proving anything. Fix: say what column permission the identity needs, and have the tech lead compare the report's totals with expected non-zero counts before `archive`.
- `data-model.md` §2.4 and architecture S8: a person runs the `check` step from a workstation "as the backend service identity". Nothing says how that person gets the credential, or where it is held. Fix: say so, or run the step where the backend already holds it.
- `test-strategy.md` "Not tested" and `plan.md` "F-005 Record store": the list of real-store role checks for the sandbox omits create-only on `srih_weeklyactivity`, the right that settles B6 (only `threat-model.md` T-34-07 mentions it). Fix: add it.
- `plan.md` "Not met by this plan" and G3 pack §3: they say types and sentiment show only on the simulated-mode record page. `data-model.md` §1.2 says the same is true of issue category. Fix: add issue category to that row, with its carrying feature.

## Defaults and gaps for the approver

| Item | What approving would confirm |
|---|---|
| FR-024, DEC-F034-09 | The Use target is locked at 100 (limits 100 to 100). Lowering it later needs a code change, not a setting change |
| FR-009, `ai.enabled` | No screen in the product can change the AI switch yet (F-019 has none) |
| CR-13 | A retired role is offered in the register filter only when someone on the shown page was seen in it |
| FR-010 limits | Description 1,500 characters and suggested question 300 through these doors |
| Not met | The list in `plan.md` "Not met by this plan" |
| DEC-F034-06 | Confirmations are counted by the last change of a confirmed item (assumption) |
| DEC-F034-07 | Open: how long usage marks and results are kept (compliance owner) |
| DEC-F034-14, 15 | Open: no feature carries the AI spend cap or the AI controls screens |
| R-34-01, R-34-02 | Open residual privacy risks for the compliance owner |
| DEC-F034-23 | A known red test (TS-06) until the first implement task (not re-run by me) |

## Checked and found sound

- The `admin.action` content passes F-008's event builder rules as read from the code.
- No other web screen asks for `includeRetired=true`; the register filter is the only one, and CR-13 changes it.
- `referenceNames` is filled only for fields asked for and not masked, and `retiredRolesSeen` only from rows the user may open.
- No seeded row today carries `createdon` or `modifiedon` in a way the new seeding rule would change (searched `seeds/sys-006.json`).
- The directory pick-up already has the hook CR-09 uses, and a listener's failure cannot affect the pick-up.
- Usage marks and the count queries are listed service-identity uses within P6; user tokens are refused.
- The repair group gets no new access, and the admin area offers no way to change the AI switch.
- No new package, connector, region, licence, Graph scope or direct call.
- Rollback now covers the reminder row and records given newly added codes. Run cost remains a reasoned zero.
- Architecture §15 matches the revised design, with new sequences for CR-13 and CR-15 including failure paths.

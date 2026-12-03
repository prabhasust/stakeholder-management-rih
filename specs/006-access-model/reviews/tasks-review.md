# Independent review: tasks gate

Blocking findings: 0

Pass: 6. Reviewer: independent agent run, read-only on the work reviewed. Date: 2026-12-03.
Reviewed: `specs/006-access-model/tasks.md` and `analysis.md` as changed after `review/tasks-feedback-6.md`, together with:
- `data-model.md` §3, §5, §6 and §11
- `contracts/access-answer-key.schema.json` (`SeededHubUser`)
- the G4 pack
- this checkout's `data/synthetic/config/directory.json` and every test that names `SEED-USER-003` or `SEED-USER-005`

Review prompt: `governance/prompts/reviews/E05-test-adequacy-review.prompt.md`.

Earlier gates (**Observed** in this pass):
- `check_gate.py --baseline` and `--feature 006 --gate G2` print `GATE CHECK PASSED`.
- `--gate G3` reports STALE for the same eight plan documents as in pass 5: `data-model.md`, `plan.md`, `quickstart.md`, `research.md`, `threat-model.md` and the three contract files. Feedback 6 re-approves them at this gate, so this is not a finding.
- I did not run G4, because it is the gate under review.

## Earlier findings (pass 5)

| # | Finding | Status |
|---|---|---|
| B1 | The alias profiles could not be met under `access.columnProfileRoles`; no account was placed for them; no early test | **Fixed.** In T031 (c) L108, 001, 002 and 004 now hold `se_lead`, with "or `data_steward`" dropped. 005 holds `executive`, `[network]`, `sensitive`, column profile false. 006 holds `support_admin` with no scope, `hubWideClearance` `general` and column profile false. The change from true is recorded with the reason it is harmless. "Matches" is defined as: the user's role set includes the profile's role. T029 L106 places an account for each profile (A-04). T024 L98 adds a grant case for each profile and a refusal fixture that lacks the 005 account. `analysis.md` L18 and L86-88, G4 pack L29-31 and L52-54, and data-model §11 L198 all say the same. |
| W1 | `sys-001` team groups: T031 or T035? | **Fixed.** T031 (f) commits `sys-001` with the eight groups at 2.3.0. T035 L112 changes only `packVersion`. T046 L139 and data-model §11 L231 match. |
| W2 | The mock's user list grows from 6 to 44, so tests that loop over users run longer | **Not fixed.** Feedback 6 said to change nothing else. Still worth fixing; not blocking. |

## Blocking

None.

I checked that each new profile can be met and serves its callers.

**Roles exist in the directory** (**Observed**): `directory.json` L16 has `executive` (4 accounts) and L20 has `ust-support-administrator` (2 accounts).

**Column profile follows the role** under data-model §6 L92 and §5 L78. `executive` and `support_admin` are outside `columnProfileRoles`, so false is reachable. `se_lead` and `engager` are inside it, so true is reachable.

**`hubWideClearance` is consistent with §6 L95.** It is the highest per-scope clearance, or `general` for a role holder with no team scope, which is 006.

**Role rights against the F-005 callers** (data-model §3 L41-49):
- `se_lead` holds create, edit and archive for business records in scope. That covers 001's create and archive, 002's edit of another user's issue, and 004's create, edit and archive.
- `executive` holds business view and export. 005 only reads or is refused: `record-store-access.test.ts:17`, `record-ai-suggestion-class.test.ts:8`, `audit-forwarding-classifier.test.ts:23`, `dataverse-adapters.test.ts:19`.
- In `record-scope-rules.test.ts:111`, 005 and 006 read a configuration row. Every role holder may do that.
- `records-mock-operations.test.ts:84`: 003 deletes a `network` record and expects 404. The scope test is applied before the role, so 404 still holds under `engager`.
- 006 lists no interaction under `support_admin`. This is T046's refusal case, L139.

## Worth fixing

1. **`tasks.md` T024 L98 vs `contracts/access-answer-key.schema.json` L134-156: `hubWideClearance` is not a field of a `seeded-hub-users.json` entry.**
   - The new alias-profile check says an entry's "`scopes`, per-scope clearance, `hubWideClearance` and `holdsColumnProfile` equal the profile's".
   - `SeededHubUser` has `additionalProperties: false` and no `hubWideClearance`. Data-model §11 L196 lists no such field either. Only the loaded user carries it (T031).
   - An implementer who reads T024 literally might add the field to the file. T027's schema validation would then fail, or the G3 contract would change.
   - **Fix:** in T024, say that `hubWideClearance` is worked out from the entry's `clearance` and `roles` by the data-model §6 rule, or is read from the loader. It is not a field of the file.
2. **`tasks.md` T002 L49 still says each alias resolves to a user "whose role, scopes, clearance and column profile match its old row".** After feedback 6 this is not true for 006, whose column profile changes from true to false. The `implementation-notes.md` record would then contradict T031 (c).
   - **Fix:** add "except 006's column profile, now false (tasks feedback 6 item 1)".
   - Add the feedback 6 decisions to T002's test list, which stops at feedback 5.
3. **W2 from pass 5 (still open).** In T031's outcome, mention that `record-store-access.test.ts:19` and `records-canary.test.ts` now loop over 44 users, including the `no_hub_group` account, so the implementer does not take the longer run for a fault.

### Defaults and decisions for the approver (none blocking)

| Item | What is applied | Where |
|---|---|---|
| Eight stale G3 files | Re-approved at this gate (feedback 6 preamble) | G4 pack L3; analysis L123 |
| 006 column profile true → false | Decided in feedback 6 item 1; harmless, because only `mock-shared-extensions.test.ts:24` pins it and T031 (d) rewrites that test | T031 (c) |
| Alias to user choice | Lowest matching `hubUserId`; "match" means the role set includes the profile's role | T031 (c), data-model §11 |
| `sys-001` groups committed at 2.3.0 in T031 | Feedback 6 item 4 | T031 (f), T035, T046 |
| Staff scope `none`; N1 to replanning; P-A, P-B | Earlier feedback, unchanged | T034, T002, T022, T035 |

## Checked and found sound

- **Feedback 6 applied exactly, nothing else changed in substance.**
  - The `tasks.md` preamble L5 lists items 1 to 4.
  - The 003 profile (`engager`, `retail-facing`, `sensitive`, true) is unchanged from pass 5. Its old row in `mock-shared-extensions.test.ts:21` matches it.
- **T024 comes before T029 and T031.**
  - The alias-profile part has a grant for each of the six profiles and a refusal fixture.
  - It is stated to fail until T029 and T031.
- **T026's alias test uses the same match rule as T031 (c),** and the loaded user carries `hubWideClearance`, so T026 can check it.
- **T031 (c) still stops (G01) instead of relaxing a profile.** With T029 and T024 in place, a gap now fails in Phase 3, not part-way through T031.
- **Hashes and counts.** The G4 pack hashes for `tasks.md` (`24b12e598144`), `analysis.md` (`3f7c980f3097`) and `data-model.md` (`1be8ef669396`) match the files (**Observed**). There are 116 task lines (**Observed**).
- **Data.** Synthetic data only. No real person, domain or address is added.

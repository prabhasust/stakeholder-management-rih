# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed the revision made after plan feedback #1 (`review/plan-feedback-1.md`, `review/impact.md`), against E02, E03 and `prompts/author-self-check.md`. `spec.md` is unchanged since pass 1 (the feedback and impact note say so, and `git status` shows no `spec.md` change), so there is no spec change to list. I did not run the G3 gate check, as G3 is the gate under review.

## Earlier findings

| Pass 1 finding | State | Where I checked |
|---|---|---|
| Blocking: "Show all n" opened a different set than n | **Fixed** | `data-model.md` §5 (`column` row and the new "Show all n" paragraph), `accountability-bff.openapi.yaml` (`StatusFilter`, `ColumnFilter`, the operation text), ADR-F026-03 decision 5 (with the rejected first draft as alternative 0), `research.md` R-04, `plan.md` P3 and DEC-F026-01, `architecture.md` §20.4 A2, the answer-key schema, `accountability-screens-ui.md`, `quickstart.md` step 6, TS-09 |
| 1 Cursor and parameter threats | **Fixed** | `threat-model.md` T-16 and T-17, `test-strategy.md` TS-25 (pass and fail cases), the `BadRequest` text in the OpenAPI file |
| 2 Mock confusion | **Fixed** | `threat-model.md` T-18, `plan.md` security list |
| 3 `package.json` not listed | **Fixed** | `plan.md` source tree and Simplicity check |
| 4 Sandbox timing | **Fixed** | `nfr-verification-plan.md` (a person's run; parallel option named) |
| 5 Access log of up to 1,000 rows per table | Left as disclosed, as you decided. It goes to the security lead at the code gate. | — |
| 6 UI to contract names | **Fixed** | `data-model.md` §5, `accountability-screens-ui.md`, `research.md` R-05 |
| 7 "Distinct items" | **Fixed** | `plan.md` Scale row |

## Check of what the fixes changed

I worked the new rule through each status value. The rule is: `column` replaces `status` only under `all-open`; otherwise both apply.
- Under `all-open`, the Open, In progress and Overdue columns hold only open items, so the column's total and the rows the link opens are the same set. The Closed column is empty and has no link.
- Under `due-soon`, `open`, `in-progress`, `overdue`, `closed` and `all`, the link sends the board's `status` and the column, and the board's total is the count of that column's items meeting `status`. The two sets are equal. The old case (Open column under `due-soon`, 3 against 31) now gives 3 on both.
- After "Include closed items" the link carries `status=all`. That agrees with R-04.
- No leftover text says "status is not applied" or "column overrides status" in the plan, contract, ADR, research, data model or architecture file (grep).
- TS-09 now checks column `total` against the row count of the paired link under every `status`, including the Open column under `due-soon`.

## Worth fixing (none blocks approval)
1. `contracts/accountability-answer-key.schema.json`: the `column` change is only a description. The paired-total check that `impact.md` asks of the answer key (each column's `total` equal to the paired `arrange=column&column=<c>` rows) has no field of its own. When the task author writes the generator, TS-09 can compute it from `views`, or the schema can gain an explicit field. Say which in the task.
2. `TS-25` names only the list door. The cursor rule (T-16) applies to every door that returns one. Say "each door that returns a cursor" in the task.
3. `contracts/accountability-bff.openapi.yaml` (operation text, one long line): the sentence "status is replaced by column only when it is all-open, and applies as well in every other case" reads awkwardly. Wording only.

## Checked and found sound
- The requirement map, constitution check, no new technology, cost and rollback, views and security checks from pass 1 are unchanged by the fixes and still hold.
- The pack version 2.17.0 is now stated as one value, set only in `config/pack.json` and read by the generator and the tests (CR-F026-05, R-12). It is correct to leave the choice of the final number to merge order.
- The `architecture.md` edit is limited to the A2 sequence and matches the rule.
- No human-owned file other than the proposed `docs/architecture/architecture.md` §20 was edited.

## Decisions the approver confirms by approving

| ID | Default applied | Contradicts a source or weakens a control? |
|---|---|---|
| DEC-F026-01 | `status` values and sets; Closed column empty under the default; Cancelled only in the owner list; "Show as table" and "Show all" open `arrange=column`; `column` replaces `status` only under `all-open` | No; the earlier conflict with FR-009 is resolved |
| DEC-F026-02 | CR-F026-01 to CR-F026-04 on merged features | No; each is additive |
| DEC-F026-03 | Pack 2.17.0 (provisional; F-025 and F-027 also plan it) and 22 cases | No |
| DEC-F026-04 | Order detail | No |
| DEC-F026-05 | Message wording | No |
| DEC-F026-06 | Filter values and dropped-filter handling | No; the stricter option |
| OI-F026-01 to -04 | Compliance, E09, sandbox hierarchy | Open and not marked passed |

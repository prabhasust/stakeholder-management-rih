# CR-F021-12 — F-006: a link read for commitment ids skips the `srih_interactions(<id>)` read

**Status**: Proposed (G3), raised under T111. Decision (product owner, 9 Dec 2026, about 22:35: "skip the read, raise to
measured"). **Owning feature**: F-006 (access model, `services/bff/src/access/access-reads.ts`). **Reviewer for the
access check**: the product owner, as security lead (pr-feedback-2, item 1).

## Why (Observed, `npm test -- tests/system/interaction-store-calls.test.ts`, 10 Dec 2026)
- A person's timeline made **16** store calls against F-016's 8, an organisation's **33** against 14.
- The extra calls were `readRecord srih_interactions(<id>)`: F-006's second check reads the artefact of every link to see
  whether it is another user's draft interaction (CR-F016-02 A). F-021's commitment kind reads the person's links and the
  links of each commitment shown, and every artefact there is a commitment, so each read answers "not found".
- The link row read back carries a bare id, with no table (`connectors/record-store/mapping.ts`), so F-006 cannot tell a
  commitment link from an interaction link by looking at the row. The caller has to say so.

## Change
- `access-reads.ts`: new `ReadOptions { artefactsAreCommitmentIds }`, an optional last argument of `listRecords`. When set,
  the second check does not read the interaction behind a link's artefact. The default is unchanged: every other caller
  still reads it.
- `register-reads.ts`: `listAll` and `listIn` pass the option on. `entry-people.ts`: `entryPeopleOf` passes it on.
- `commitment-entry-kind.ts` is the only caller that sets it: for the person's links (to get commitment ids) and for the
  links of the commitments it has just read as the user (to get their people).
- No change to the F-005 connector, its contract or the mock. No new door, field or setting.

## What the access check still covers for those links (plainly)
- The role step, the store read as the user (so scope, clearance and column security are the store's), the hub's own
  scope and sensitivity rule on the link row, the owner-only rule, masking of hidden fields, and the access log entry.
- The ids are used only to read commitments through F-006 **as the user**, and each commitment gets its own full check. A
  commitment the user may not open is not returned or counted.
- Every person on a commitment's entry is read as the user too (person, role and organisation reads are unchanged).

## What it no longer covers
- For a link read this way, the check that the artefact is **not another user's draft interaction**. The link row itself
  is not shown: only its artefact id leaves it, and that id is looked up as a commitment. The id of a draft interaction
  finds no commitment, so nothing of the draft, and not its existence, reaches the reply. The one trace is that such a
  link row is counted in the access log entry of the request (a row the user's own store read returned, in scope).
- **Risk if a later caller sets the option and shows the link row, or its artefact, to the user:** it could reveal another
  user's draft. The doc comment on `ReadOptions` says so; a reviewer must refuse any other caller.

## Budgets (ADR-F021-08)
Measured after the change (`test-results/interaction-store-calls.json`): person **10**, organisation **11** (the
organisation's largest timeline in `interaction-organisation-timeline.test.ts`: 11). F-016's budgets move from 8 and 14 to
10 and 11.

## Tests
`tests/system/interaction-store-calls.test.ts`, `tests/system/interaction-organisation-timeline.test.ts`.

## Rollback
Revert the option and its three pass-throughs; the budgets then fail again at 16 and 33.

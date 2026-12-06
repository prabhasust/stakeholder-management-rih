# Change requests — F-017 Outlook mail and calendar connectors

**Needs input.** CR-F017-01 and CR-F017-02 are in `plan.md` ("Change requests") and were accepted at G3. This file
records CR-F017-05, named and accepted for the owners by the coordinator in pr feedback 1 (`review/pr-feedback-1.md`,
item 2). Its status here is **Proposed**: a person re-approves it at G5, and its edits are made only in the rebase step
of pr feedback 1 item 3, not on this branch now. Form: F14 (`governance/templates/F14-change-request.md`, 2.1.0).
Labels: **Source** (with id), **Decision**, **Observed**, **Proposal**.

---

# Change request CR-F017-05 — pack 2.7.0 in F-006's and F-009's pins, at the rebase on F-014

- **Status**: **Proposed**. Accepted for the F-006 and F-009 owners by the coordinator under DLG-001 (pr feedback 1
  item 2, 6 Dec 2026), the same pattern as CR-F014-07. A person re-approves it at G5.
- **Raised by** and date: coordinator agent under DLG-001, pr feedback 1 item 2, 2026-12-06. Recorded by the F-017
  feedback run, 2026-12-06.
- **What changes**: the `packVersion` const pin, from `2.6.0` (after F-014 merges; `2.5.0` on this branch today) to
  `2.7.0`, in three approved contracts of other features:

  | # | File | Before (after F-014 merges) | After |
  |---|---|---|---|
  | 1 | `specs/006-access-model/contracts/access-answer-key.schema.json`, `packVersion` | `"const": "2.6.0"` | `"const": "2.7.0"`. The `description` text gains "and to 2.7.0 by F-017 (CR-F017-05)"; its history is kept. |
  | 2 | `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`, `packVersion` | `{"const": "2.6.0"}` | `{"const": "2.7.0"}` |
  | 3 | `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json`, `packVersion` | `{"const": "2.6.0"}` | `{"const": "2.7.0"}` |

  With them, `data/synthetic/config/pack.json` `packVersion` becomes `2.7.0` and every seed is regenerated
  (`npm run generate`).
- **Why**: FR-032 needs one version per pack content. F-017's `sys-002` and `sys-021` seeds hold new content, and
  F-014's 2.6.0 seed is already reviewed (GEN-012), so F-017 cannot share 2.6.0 (pr feedback 1 item 1; DEC-F017-14,
  "next minor at merge"; rule D4). The generator stops on any version other than the one these three contracts pin
  (`directory-changes-answer-key-invalid`; implementation notes, "Blocked: T016"), so the pins must move with the pack.
- **Impact**:
  - Scope and design: none. The three contracts change only in the pinned version; no field, shape or rule changes.
  - Tasks and tests: no new task. At the rebase, `tests/unit/all-seeds-pack-version.test.ts` and the
    `outlook-mock-seed` version case pass once `pack.json` is 2.7.0 (they expect the base's version plus one minor,
    read from data; pr feedback 1 item d). Every other F-006 and F-009 test is expected to pass unchanged.
  - Data: every seed's `packVersion` changes. `sys-001` gets a new generation; the product owner records the
    version-only directory review for it (pr feedback 1 item 3, human-only; the coordinator names the file and sha).
  - Cost, schedule: none beyond the rebase step. Risk: a merge of F-014's generator, seeds and tests with F-017's that
    no one has reviewed yet; covered by the coordinator's review of the regenerated `sys-002`, `sys-021` and
    answer-key diff before merge (pr feedback 1 item 3).
- **When**: only in the rebase step of pr feedback 1 item 3, after F-014 has merged. **Not on this branch now**: this
  round stays on 2.5.0 and `sys-001` stays byte-identical to GEN-010 (pr feedback 1, "Do now").
- **Conditions before merge** (pr feedback 1 item 3): F-017 rebased on the base; `pack.json` at 2.7.0; `npm run
  generate`, `npm run validate` and `npm test` pass; the coordinator reviews the regenerated `sys-002`, `sys-021` and
  the answer-key diff; the product owner records the `sys-001` version-only directory review.
- **Gates to re-approve**: F-017's G5 (this CR, with the four plan documents of pr feedback 1 item 4). F-006's and
  F-009's approved contracts change only in the pinned version, accepted for their owners under DLG-001.
- **Decision** (approver, date): accepted for the F-006 and F-009 owners by the coordinator under DLG-001, 2026-12-06
  (pr feedback 1 item 2). **Re-approval by a person at G5: pending.**

## Evidence

- **Observed** 2026-12-06: on this branch the three pins read `2.5.0` (`git grep packVersion` over the three files).
- **Source**: the pins on `sdd/F-014` read `2.6.0` (pr review, "Blocking", **Observed** by the reviewer).
- No file named in the table above was changed in this round.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/review/pr-feedback-1.md` | pr gate feedback 1, 6 Dec 2026 | `fe0815199037` |
| `specs/017-outlook-mail-and-calendar/reviews/pr-review.md` | pr review pass 1 | `6aad6da5a072` |
| `governance/templates/F14-change-request.md` | 2.1.0 | `7043a1cb5c93` |

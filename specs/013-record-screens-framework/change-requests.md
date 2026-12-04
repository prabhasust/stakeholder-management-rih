# Change requests — F-013 Record screens framework

**Ready for review.** CR-F013-01 (F-005 record store sort and one-table search) and CR-F013-02 (F-006 door kind and
problem types) are written in `architecture/` and were accepted at G3. This file records CR-F013-03, accepted in
convergence feedback 1 (`review/convergence-feedback-1.md`, item 2). Form: F14
(`governance/templates/F14-change-request.md`). Labels: **Source** (with id), **Decision**, **Observed**.

---

# Change request CR-F013-03 — pack 2.5.0 in F-006's pins, and F-005's and F-006's tests for F-013's pack additions

- **Raised by** and date: implement run (role B08), stop note `governance/stops/2026-12-04-013-implement-gen-010-review.md`
  items 2 to 4, 2026-12-04.
- **Why**: DEC-F013-05 raises the pack to 2.5.0 (rule D4), DEC-F013-08 adds the setting row `records.listPageSize`, and
  FR-041 adds at least two archived records. Three of F-006's pins name 2.4.0; F-005's T-DM-13 compares the settings rows
  with an exact list; F-006's T-MCK-02 compares the default list (which leaves archived rows out, RS-12) with every row
  of the access answer key.
- **Decision** (approver, date): **accepted** by the product owner as the F-005 and F-006 owner under WVR-001,
  convergence feedback 1 item 2, 2026-12-04. Condition: every other F-005, F-006, F-007, F-008 and F-010 test passes
  unchanged. Item 3 of the same feedback: the access answer key is built from every row, archived ones included.
- **Gates to re-approve**: none beyond F-013's G5 (the changes are the ones the decision lists).

## Changes, before and after

| # | File | Before | After |
|---|---|---|---|
| 1 | `specs/006-access-model/contracts/access-answer-key.schema.json` line 10 | `"packVersion": { "type": "string", "const": "2.4.0", … }` | `"const": "2.5.0"`. The title and the `description` text, which name 2.4.0 as F-006's history, are unchanged. |
| 2 | `tests/unit/generator-access-pack.test.ts` line 16 | `const NEW_PACK_VERSION = "2.4.0";` | `const NEW_PACK_VERSION = "2.5.0";` The `describe` title "pack version 2.4.0" is unchanged (a name, not a pin). |
| 3 | `tests/unit/all-seeds-pack-version.test.ts` line 20 | `expect(currentPackVersion()).toBe("2.4.0");` | `expect(currentPackVersion()).toBe("2.5.0");` |
| 4 | `tests/integration/record-validation-reference.test.ts` (T-DM-13) lines 68 to 70 | The settings compared are every row not in `ACCESS_SETTING_KEYS`. | The settings compared are every row not in `ACCESS_SETTING_KEYS` and not `records.listPageSize`, with a comment naming DEC-F013-08 and this CR. The exact list of F-005's seven settings is unchanged. |
| 5 | `tests/integration/records-mock-access-rules.test.ts` (T-MCK-02) | One test: the default list of each table, for every seeded user, equals `recordVisibility` for every row. | Two tests. (a) The default list equals `recordVisibility` for the rows of `statecode` 0. (b) A list with `$filter=statecode ge 0` (a filter that names the state keeps archived rows, RS-12) equals `recordVisibility` for every row, archived ones included, and the seed holds at least two archived rows. Every visibility and hidden-field assertion is kept. |

## Evidence

- **Observed** 2026-12-04 13:12: `npm test -- tests/integration/records-mock-access-rules.test.ts
  tests/integration/record-validation-reference.test.ts tests/unit/all-seeds-pack-version.test.ts
  tests/unit/generator-access-pack.test.ts tests/contract/access-answer-key.test.ts
  tests/integration/records-seed-version.test.ts tests/integration/local-start-f008.test.ts
  tests/integration/local-start-simulation.test.ts`: 8 files, 48 tests passed.
- The full suite result, which shows the other features' tests pass unchanged, is in `implementation-notes.md`.

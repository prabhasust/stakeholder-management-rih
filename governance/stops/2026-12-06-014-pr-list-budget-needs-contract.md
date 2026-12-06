# Stop note: F-014 pr gate, TS-39 list budget (G01)

**Blocked.** Item 1 of pr feedback 1 cannot be met by batching alone.

- **Feature:** 014-stakeholder-register-and-organisation  **Branch:** `sdd/F-014`  **Stage:** pr (apply feedback)
- **Date:** 2026-12-06

## What I did (Observed)

- Wrote the failing test first: `tests/unit/register-card-batching.test.ts`. Before the change the organisation cards made one person read each (5 reads for 5 organisations). It now asserts one.
- Changed `services/bff/src/register/stakeholder-cards.ts`: `rollUpsOf` reads the people of all page organisations and their units in one `whereIn` read (existing F-005 query, no new contract, no new dependency). Last contact keeps its meaning (own people plus visible units' people, first 300 by id). Both new tests pass.
- Ran `npm run test:perf:register -- -g "store calls per door"`: list store calls went **34 to 22**. Person 7 and organisation 9 are within budget (8, 16). The list is still over 6, so the test still fails.

## What blocks the budget

Of the list's 22 store calls, 6 are the page's batched reads (references, people, links, interactions, assignments, status). The rest come from the page read itself, the settings read and the hierarchy query. I could not break these down further: the records mock's request log names the operation (`listRecords`), not the table, and my attempt to log tables from the BFF did not give a usable count (instrumentation removed again).

- **Exact contract gap (Inferred from `connectors/record-store/port.ts` and `register-reads.ts`):** CON-08 `listUnder(context, "organisation", id, query)` takes **one** organisation id. Each organisation card needs its visible units for last contact (A-06), so the list makes one `listUnder` per organisation card. There is no multi-id form. Finding units with `whereIn` on `parentOrganisation` would give direct children only, would stop at a hidden level, and would take one read per hierarchy depth. That changes what "last contact" covers, which the decision forbids.
- Even with `listUnder` removed, the page read, settings read and six batched reads already come to about 9 calls (Inferred) against a budget of 6.

## Options

1. **Add a multi-id `listUnder`** (`listUnderMany(ids[])`) to CON-08, and merge reads where tables allow. Needs an ADR and a G3 change request (contract change). Even so, 6 may still be unreachable.
2. **Re-set the list budget** from the measured minimum for an unfiltered mixed page (people and organisations). Needs a G3 change request to TS-39 and the plan. I did not do this: the decision says not to loosen it.
3. **Cap what a list card shows:** drop the organisation card's roll-up last contact on the list, leaving it on the organisation page. Changes FR-002/A-06 behaviour, so it needs the product owner.

## Who decides

Architect (F-005/CON-08 owner) for option 1; product owner and tech lead for options 2 and 3.

## Items 2, 4 and part of 3

- Item 2 done: `tests/unit/register-pack-items.test.ts` asserts the exact sets (PACK-PER-3001 to 3040; PACK-PER-001 to 006; internal PACK-PER-007 and 008). 18 tests pass.
- Item 4: `npm run type-check` and `npm run lint` pass (Observed). Full `npm test`, build, graph-scopes and residency: **not run** in this session.
- Item 3: **not done.** `sys-001-changes.json` in the working tree already says pack 2.6.0 and GEN-009-R2, so the file the feedback describes may already be regenerated. `f009-pack` (2 tests) and `f009-joiner` JNR-02 still fail. I did not regenerate the answer key and scenario files: the failure output is too large to read here, and `npm run generate` rewrites many generated files, which I would not do without seeing the diff first.

## Branch state and last safe state

Builds, type-checks and lints (Observed). Uncommitted: `stakeholder-cards.ts`, the two test files, `implementation-notes.md`, this note. Last safe commit: `5fcf903`.

Note: running the Playwright perf test clears `test-results/`, which deleted two untracked scratch files from the earlier run (`debug-t016.txt`, `register-duplicate-timing.json`) and modified two tracked files there (`.last-run.json`, `contrast-report-e2e-profile.json`). Restore the tracked ones with `git checkout -- test-results/`.

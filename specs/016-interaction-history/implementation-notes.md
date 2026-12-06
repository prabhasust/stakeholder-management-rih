# F-016 implementation notes

## Progress

- T001, 21:34, `npm test -- tests/contract/interaction-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` — wrote the test; first run failed (below). Passes after T002. Observed.
- T002, 21:36, `npm test -- tests/contract/interaction-bff-contract.test.ts tests/contract/record-door-conventions.test.ts tests/contract/register-bff-contract.test.ts` — 3 files, 30 tests passed. Observed.

## Observed fail-first runs

- T001, command `npm test -- tests/contract/interaction-bff-contract.test.ts tests/contract/record-door-conventions.test.ts`
  (before any contract edit): 6 failed, 13 passed, 19 total.
  - `refuseHardDelete declares no 400` (operation-statuses test) and the DELETE status list was `401, 403, 429`
    (no `400`).
  - `SourceInput.reference` had no `pattern` (G3 item 1).
  - `SourceView.openUrl.pattern` was undefined (G3 item 2).
  - `record-door-conventions` with the interaction contract included: 3 findings on `refuseHardDelete`:
    `RDC-04` (no Idempotency-Key), `RDC-08` (no 404), `RDC-09` (no 503). See the decision below.
  - Already passing on the first run (contract was sound there): every `$ref` resolves, exactly 12 operations,
    `additionalProperties: false` everywhere, Problem bodies, Idempotency-Key and If-Match, every schema compiles
    under ajv 2020, the answer-key schema compiles.

## Decisions taken by default

- ASSUMPTION: the task text "no DELETE path declares any status but 400 and 403" is read as "no success, 404, 412 or 503";
  401 and 429, which every door declares, stay. So `refuseHardDelete` declares exactly 400, 401, 403, 429. Why: it
  decides nothing and reads no store (BRU-10), and a literal reading would drop 401, which every door needs.
- ASSUMPTION: the generic rule "every operation declares 404 where the path has an id, and 503" does not apply to
  `refuseHardDelete` (it answers 403 to every signed-in user whatever the id, and never calls a store).
- ASSUMPTION: the record-door convention check (`RDC-04`, `RDC-08`, `RDC-09` "no 503") is set aside for the one
  operation `refuseHardDelete` only, in `tests/contract/record-door-conventions.test.ts` (`HARD_DELETE_SET_ASIDE`).
  Why: the plan names the operation and the task says it declares no 404 or 503; adding them would invent answers it
  can never give. Every other rule still applies to it. A person may prefer to drop `x-srih-door-kind` from it
  instead; that is a contract change the plan does not name, so it was not made.
- ASSUMPTION (G3 item 1): the `SourceInput.reference` pattern accepts (a) an id of letters, digits, `_`, `=`, `-`;
  (b) `driveId/itemId` for a document (one slash, `!` allowed in the ids); (c) an Outlook web link on
  `outlook.office.com` or `outlook.office365.com` under `/mail` or `/calendar`. No dot appears in (a) or (b), so `..`
  and hostnames cannot pass. The exact link shape of the Graph mock is not yet known; T028/T029 may tighten it. The
  gateway must still build its request from the parsed id, under `/me` (T029).
- ASSUMPTION (G3 item 4): applied the Proposal. Non-owner confirming a confirmed interaction: 403 `not_allowed`
  (`not_owner`), owner check first; 400 "already confirmed" is for the owner only. Added reason `already_confirmed` to
  data-model §6.
- ASSUMPTION: `refuseHardDelete`'s 400 is for a malformed id (shared id check first), described in the operation text.

## Plan documents updated

- `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` (T002: reference pattern, openUrl pattern, 400
  on refuseHardDelete, confirm and NotAllowed text)
- `specs/016-interaction-history/data-model.md` (T002: section 4 post-filter paragraph moved below its table; section 6
  not_owner wins, new already_confirmed row)
- `specs/016-interaction-history/checklists/open-items.md` (T002: OI-F016-08 read-only Files scope note)
- `contracts/interaction-answer-key.schema.json`: no change needed (compiled clean).

## Not run

- `npm run lint` and `npm run type-check`: this worktree's `node_modules` holds no `eslint` or `tsc` binary
  (`node_modules/.bin` is absent; vitest resolved from elsewhere), so both exit 1 with no output. Not run, not passed.
  A person needs to run `npm install` in the worktree or run them in the main checkout.

## How to read this change

(Written in T040.)

# CR-F021-13 — F-016 port, F-005 connector and records mock: `hasHiddenLinks` takes a commitment

**Status**: Proposed (G3), raised under T117 (pr-feedback-2, item 2). **Owning features**: F-016 (the port and its overlay
contract `record-store-hidden-links.openapi.yaml`, CR-F016-09), F-005 (the connector), the records mock.

## Why
FR-024: the page's fourth header fact says "None recorded" for a commitment with no link, and "Hidden" for one whose links
the viewer may not read. `hasHiddenLinks` answered for an interaction id only, so the page said "Hidden" for both (a
fail-closed default recorded in the notes) and 139 key cases that say `none` could not pass.

## Change (additive; an interaction is asked exactly as before)
- `connectors/record-store/port.ts`: `hasHiddenLinks(context, id, table?)`, `table` being `interaction` (the default) or
  `commitment`.
- `connectors/record-store/record-store-connector.ts`: the call goes to `srih_commitments(<id>)/...srih_HasHiddenLinks()`
  for a commitment; any other table is refused before a call. Still simulated mode only; outside it the answer is
  `unavailable`, and the page then says "Hidden" (fail closed).
- `mocks/record-store/server.ts`, `hidden-links.ts`: the route accepts `srih_commitments` too; the rule is the same: a
  commitment the caller may not open is the same 404 as a missing one (RS-09); `true` when a link in use is one the caller
  may not read.
- `specs/016-interaction-history/contracts/record-store-hidden-links.openapi.yaml`: one new path, same response (one
  boolean, nothing else), same 401, 404, 429, 503.
- `services/bff/src/commitments/commitment-page.ts`: `madeToOf` asks when no external person can be named, and writes each
  question to the access log through `withQuestionLogged` (CR-F016-09 condition 2). The answer is never in the entry.

## What it does not change
The answer is one boolean: no name, no count. The security lead's conditions on CR-F016-09 (review of the Dataverse rule,
a sandbox test, DEC-F016-CR09) still stand and now cover the commitment table too; they are still open (OI in the notes).

## Tests
`tests/system/commitment-page.test.ts` (`fr_023` page equals key, `fr_024` none and hidden cases);
`tests/system/interaction-hidden-writes.test.ts`, `tests/unit/interaction-hidden-links-log.test.ts` (unchanged, still green).

## Rollback
Revert the four files and the contract path; the page goes back to "Hidden" for both.

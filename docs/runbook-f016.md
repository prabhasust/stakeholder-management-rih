# Run book — F-016 interaction history and the timeline building block

**Ready for review.** For a developer, tester or operator, in simulated mode only. No tenant, no internet, no deploy.
Source: `specs/016-interaction-history/` (spec, plan, `contracts/`, `quickstart.md`) and the code under
`services/bff/src/api/interaction-*.ts`, `services/bff/src/interactions/`, `services/bff/src/timeline/` and
`apps/web/src/shared/timeline/`, `apps/web/src/features/interactions/`.

## 1. Start it

```sh
npm run start:local
```

The timeline and interaction doors and the interaction screens start with everything else (F-013's run book, section 1).
Interactions are at `/interactions` in the web app. A person's page and an organisation's page show the timeline in
their timeline column. Every door is under `/api/v1/interactions` or `/api/v1/timeline`.

Known limit: for an organisation with 300 visible people the first page of its history took 41 store calls in simulated
mode, above the budget of 14 (NFR-PERF-10), because the history is read 20 people at a time to stay inside the record
store's 2,000-character next-page address.

## 2. Read the answer key run

The synthetic pack at 2.8.0 holds 37 case interactions and an answer key,
`data/synthetic/answer-key/interaction-answer-key.json`: for each seeded user, the timelines, filters, writes, removals and
sources they should get. The tests read it, and so can you: pick a case, sign in as its `seededUser` and compare the
page with the key's entries. The key is written first by `npm run generate`; do not edit it by hand.

## 3. The restore list

A soft-deleted or archived interaction leaves every list and timeline. The people who may restore it find it at
`/interactions` (links to the lists their rights allow) or directly at
`/interactions/removed?removal=soft-deleted` or `removal=archived`.

- A SRIH S&E Lead restores what was soft-deleted; a SRIH Data Steward restores what was archived. The other kind is a
  403, and the page does not offer it.
- A removal is never a delete: `DELETE /api/v1/interactions/{id}` is always a 403.
- Another user's draft is treated as missing.

## 4. The calendar-event default (DEC-F016-09 is Open)

"View source" for an interaction whose source is a calendar event answers `source_unavailable` and makes no call to the
calendar. This stays until the privacy and compliance owner decides DEC-F016-09 and CR-F016-06 is approved. Email and
document sources work in simulated mode, as the signed-in user, from their own mailbox and folders only.

## 5. Interaction types and topics

`interaction.types` is one setting, changed by the hub administrator through the settings door. A type that is already
in the list can be retired, never removed. The `topic` list is changed through the register's reference-value doors. The
administrator screens for both are built by F-034.

## 6. Monitoring and support by request id

Every reply carries `X-Request-Id`; an error body carries `requestId`. To follow one request, search the backend's lines
and F-006's access log for that id. A refused change is in F-006's access log with its reason; a hidden interaction is the
same 404 as a missing one on purpose, so the log is the only place to tell them apart. No log line holds interaction text.

## 7. Check it works

```sh
npm test -- tests/system/door-inventory.test.ts
npm test -- tests/security
npm run test:e2e
npm run test:perf:interactions
npm run probe
```

The door inventory fails naming any of the 12 interaction operations that is unwired, and any interaction or timeline
route the contract does not declare.

## 8. Rollback

Revert the F-016 merge commits, with the six change requests (CR-F016-01 to CR-F016-06), then rebuild the synthetic pack
2.7.0 and its seeds:

```sh
npm run generate
```

There is **no data migration, no cloud resource and no tenant change** to undo: `removal` is optional and the type
pattern accepts every earlier value.

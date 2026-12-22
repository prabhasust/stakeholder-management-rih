# Quickstart: validate Notifications (F-032) in simulated mode

A run guide, not an implementation. Interfaces: `contracts/`; tables, states and settings: `data-model.md`. Every step
runs with no tenant and no internet (NFR-003).

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0 (`package.json` engines).
- This branch checked out; nothing else running on ports 3000 to 3002, 3007, 3101, 3410, 3443 to 3458, 4443, 5173.

## Set up

```bash
npm ci
npm run generate        # pack 2.36.0: every seed re-derived, Teams seed and answer key built
npm run validate        # pack against the catalogue
npm run build
npm run lint
npm run type-check
```

Expected: `data/synthetic/seeds/` holds 25 files, each with `packVersion` 2.32.0; `sys-003.json` is valid against
`contracts/teams-seed.schema.json`; the Teams answer-key entries are valid against
`contracts/teams-answer-key.schema.json`.

## Run the tests

```bash
npm test                # all suites
npx vitest run tests/unit/notifications-*.test.ts tests/unit/teams-*.test.ts
npx vitest run tests/contract/notifications-*.test.ts tests/contract/teams-*.test.ts
npx vitest run tests/integration/notifications-*.test.ts tests/integration/teams-*.test.ts
npx vitest run tests/security/notifications-*.test.ts tests/security/teams-*.test.ts
npx vitest run tests/system/notifications-*.test.ts
npm run probe           # ring-fence probe, including the three notification doors
```

## Start the system and play the sample scenario

```bash
npm run start:local     # all mocks, the Teams mock on 127.0.0.1:3458, backend, background service, web
npm run scenario -- mocks/teams/scenarios/sample-teams-meeting.json
```

## Checks per story (expected outcomes)

| Story | Do | Expect |
|---|---|---|
| 1 Reminders | Advance the simulated clock across 7 days before, 1 day before, the due day and due+1, +8 for a pack commitment | Owner: one in-hub entry and one Teams message "Commitment reminder" per step at the reminder time; overdue also to informed users; nothing after Done or Cancelled; above general no title in the entry |
| 2 Positions | Submit, approve and return pack positions as seeded users | Approver, then author and owner: one entry and one "Position …" Teams message each; a person in two roles gets one |
| 3 Risk escalation | Escalate to ELT with every Teams choice off | Each contact: entry and "Risk escalation" message within 5 minutes; same level again: nothing; ELT → Board: Board contacts once; restricted risk: entry only |
| 4 Owner change, capture | Change a primary owner; open the hub with capture items waiting | Old and new owner notified; one capture summary entry with the count; nothing to Teams for it |
| 5 Access | Run the ring-fencing pack; reclassify a record before the send | No entry or count for a record the user may not open; reclassified record: no Teams message, entry stays |
| 6 Own list and choices | Open the header control and the profile section; try to turn off risk escalation | Own notifications only; unread count falls on read; risk escalation refused with the reason |
| 7 Connector faults | Switch the Teams mock to down, slow, throttled, bad data, duplicate | `unavailable`, `timeout`, `throttled`, `bad_data`; held aside, never reported sent; one send per row in duplicate mode |
| 8 Mock and seed | Read the mock's description and status view; reset | Version, copied interface, rules, left-out list; counts only; seed state after reset |
| 9 Answer key | Look up each Teams seed item | Backend SYS-003, recipient, expected result per connector test |
| 10 Modes | Set `CON04_MODE=live`; set the location outside Australia | Both refused |

## Sources used

As `plan.md` "Sources used".

# Quickstart — validate F-016 end to end (simulated mode)

**Ready for review.** A run guide, not code. Contracts: `contracts/interaction-bff.openapi.yaml`,
`contracts/timeline-building-block.md`, `contracts/interaction-screens-ui.md`; data: `data-model.md`.

## Prerequisites
Node.js `24.18.0`, npm `11.16.0`; `npm ci`; no tenant, no internet.

## Steps and expected outcomes

| Step | Command | Expected |
|---|---|---|
| 1. Contract first | `npm test -- tests/contract/interaction-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` | parses, every `$ref` resolves, 12 operations, 0 convention findings (TS-01) |
| 2. Build the pack | `npm run generate && npm run validate && npm run reconcile` | pack 2.8.0; every FR-031 case present; Local counts within 5%; answer key written before items (TS-29, TS-30) |
| 3. Start everything | `npm run start:local` | backend serves the 12 F-016 operations; mail, calendar, documents gateways constructed (TS-02) |
| 4. Doors and probe | `npm test -- tests/system/door-inventory.test.ts` then `npm run probe` | every operation answers; 0 out-of-scope rows (TS-02, TS-03) |
| 5. Timelines | `npm test -- tests/system/interaction-timeline.test.ts tests/system/interaction-organisation-timeline.test.ts` | each person and organisation timeline per seeded user = answer key (TS-04, TS-06) |
| 6. Drafts and removal | `npm test -- tests/security/interaction-drafts.test.ts tests/security/interaction-removal.test.ts` | drafts owner-only on every surface; removal and restore cases = key (TS-07, TS-25) |
| 7. Ring fence | `npm test -- tests/security` | canary sweep 0 findings on every F-016 surface, restore list included (TS-08) |
| 8. Faults | `npm test -- tests/system/interaction-faults.test.ts` | five fault modes per door: plain message, no partial page, nothing lost (TS-28) |
| 9. Screens | `npm run test:e2e` | journeys, accessibility, responsive (TS-36, TS-33) |
| 10. Performance | `npm run test:perf:interactions` | ≥ 95% within 3 s and 5 s; store calls within budget (TS-32) |
| 11. All checks | `npm run build && npm run lint && npm run type-check && npm test` | all pass |

## By hand (optional)
Sign in as a seeded engager at `https://localhost` (simulated sign-in, F-004), open a government contact: the Summary
shows "Upcoming and overdue" then "History"; "Log one" opens the form pre-linked; save, confirm, and the entry shows
"Confirmed" with the people's role chips.

## Sources used

As `plan.md` "Sources used".

# Independent review: plan gate

Blocking findings: 0

Pass: 2. Followed E02 and E03, the plan list in `prompts/author-self-check.md`, and E09 and E12 (due at this pass, plan feedback). **Ready for review**, in this order: re-approve the spec (G2), then decide G3.

## First item: what changed in `spec.md` since G2

`check_gate.py --gate G2 --feature 040` reports STALE for `spec.md`, as expected. I compared the approved text (`a152ad182385`) with the current one (`9975a6e7c998`). The changes match `checklists/spec-changes.md`:

| Change | Now |
|---|---|
| FR-009 (OI-05 (c)) | Only hub-wide records at General or Sensitive; the connector enforces it too |
| OI-04 | `general` only; nothing is sent until a person records it in the catalogue |
| FR-023 | The generator adds hub-wide synthetic records; existing volumes unchanged |
| FR-025, SC-006 | Exactly 18 messages plus 2 fixtures (was 95 to 105). SYN §8.3 gives 100, marked [Proposed] |
| FR-004, SC-002 | With no approved class, a malformed message is reported and given back, not moved |
| FR-024, P-01 | Pack version is the next free minor at merge |
| Story 5 scenario 2 | A sandbox with duplicate detection shows no second copy |

## Earlier findings

| Finding | Result |
|---|---|
| B1 own service identity | Fixed (ADR-F040-04, MSG-01, T-ID-02, T-MCK-02) |
| B2 limiter without data classes | Fixed (`createRequestRateLimiter`, T-LIM-02) |
| B3 malformed forward with no approved class | Fixed (port, FR-004, T-MAL-02) |
| B4 duplicate handling | Fixed (`SequenceNumber`, `inHand`, T-DUP-02 to 05) |
| B5 duplicate fixture and publish tests | Fixed (data model §9 "Seed load", empty-run publish tests) |
| B6 failure part way through | Fixed (partial result, retry and 410 rules, T-REC-04, T-RET-01) |
| B7 held-aside listing | Fixed (lock all then unlock, four sources, T-HELD-02) |
| B8 seed rules | Fixed (data model §6). The generator changes miss two existing checks: first item under "Worth fixing" |
| B9 OI-04 and OI-05 | Fixed (answered and applied) |
| B10 simulated address | Fixed (loopback only, T-MODE-03) |
| Worth fixing: mock log, minute re-basing, SYS-020 derivation, held id, `duplicate: false`, 4xx and 5xx responses, forced reply, back-off waits, T-LIM-01, mock seed order | Fixed |
| Worth fixing: E09 and E12 | Run in this pass |
| Worth fixing: contracts parsed | Fixed per the G3 pack; I did not re-run the parse. Lint is still not run (DEC-F040-10) |

## Blocking

None.

## Worth fixing

- `data-model.md` §6.1 and §6.3, `plan.md` Project Structure: the new routing breaks checks the plan does not list. Both new kinds are routed to SYS-020, but only the 18 messages are seeded. (**Inferred** from the code; not run.)
  - `data/synthetic/reconcile-seeds.ts:83-88` compares routed item ids with seed record ids, so it would find 24 against 18. That fails `npm run validate` and `tests/contract/connector-seed-contract.test.ts`. The plan changes only `reconcileSeedWithPack`.
  - `tests/contract/seed-routing.test.ts:53-63` makes the same comparison.
  - The same file checks SYS-020 against F-003's unchanged seed schema (lines 23-34), which refuses the new `kind` field.
  - Fix: list `reconcile-seeds.ts` and `seed-routing.test.ts` as changed, with a SYS-020 branch in each, so `tasks.md` picks them up.
- `docs/architecture/architecture.md` §15.4 S2: a refused token is shown as `forbidden`. `messaging-port.md` ("Identity rule" and the case table) says `unauthorised`. Fix: change S2.
- `docs/architecture/architecture.md` §15.4 S5 (E12 check 10): the workflow sequence has no time-out, throttling or retry path. Fix: add them, or say they are as in S2.
- `messaging-port.md` "Malformed messages" and `connector-specification.md` §5: the forward happens when "a class is approved", but the bytes are labelled `general`. With only some other class approved, this would break FR-007. Fix: say "when `general` is approved".
- `data-model.md` §4.1 and §9 against FR-004 (Q5, "the maximum delivery count is a setting"): the queue and subscription maximum of 10 is fixed in the mock; only the held-aside value can be changed. Fix: make all three creation options of the mock, with these defaults.

## E09 and E12 results

- **E09**: no AI runs in the hub or the mock, and the messages are composed by rule with no prose. Checks on product prompts, filtering, model access, answers and spend do not apply. Build-time writing is covered by manifest decision 4 (WVR-002).
- **E12**: no browser call, Graph scope or live mode. Contracts precede code and the OpenAPI properties carry data classes. Mock and connector are separate. All five fault modes have tests. Every result in this build is simulated; sandbox is T-SBX-01, by a person. The record rule inside the connector is required by FR-009. Open: contract lint (DEC-F040-10, by G5), SYS-020's region (OI-03) and the two sequence points above.

## Assumed and proposed defaults for the approver

| Item | Default | State |
|---|---|---|
| DEC-F040-04 / OI-06 | 3,000 ms, 3 attempts, 12,000 ms budget, breaker 5 / 30 s, 20 per second, 1,024 bytes | Accepted as test-only; SYS-020 values open |
| DEC-F040-05 / OI-02 | Entity-scoped Service Bus Data Sender and Receiver | Approve before sandbox |
| DEC-F040-07 | Six hub-wide records giving 18 messages | Rules proposed |
| DEC-F040-13 | The six records are not loaded into the record store, so a message's record id opens nothing in the hub | Proposed |
| DEC-F040-14 | No managed-identity token source is built; sandbox is refused without one | Proposed |
| DEC-F040-03, 06, 08, 11; ADR-F040-01 to 04 | As written | Proposed |

`review/plan-feedback-2.md` has the same text as feedback 1. If the second note was meant to say something else, it is not in the plan.

## Checked and found sound

- FR-001 to FR-029, NFR-001 to NFR-004 and the success criteria map to a component and a test or review.
- Claims about existing code that the design rests on: the identity mock knows only the directory client and its Graph routes answer 403 without the role; `createTargetRateLimiter` throws with no data class; `calculateRetryDelay` gives waits of 400 and 800 ms; the limiter is a fixed window; `rebaseSeedDates` takes minutes; seed review records apply only to seeds with a `generationId`.
- Fail-closed publish, workflow call and malformed forward with `data_classes: []`.
- Own service identity with no role, two audiences, and refusal of other connectors' tokens.
- Loopback-only simulated addresses; sandbox refused without region, permission, limits and a token source; live refused.
- Cost, cost owner and rollback are stated.
- `check_gate.py --baseline` passed. Six G3 pack hashes I recomputed match (spec, plan, data model, port, test strategy, architecture). The only changes under `governance/` are this feature's two gate packs.
- Not run by me: build, tests, lint, contract parse, residency and Graph-scope checks.

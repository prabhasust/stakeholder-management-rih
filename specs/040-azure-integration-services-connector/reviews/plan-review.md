# Independent review: plan gate

Blocking findings: 10

Pass: 1. Followed E02 and E03 and the plan list in `prompts/author-self-check.md`. Observed on 2026-12-08: `check_gate.py --gate G2 --feature 040` passed; `spec.md` is unchanged since G2, so there are no spec changes to re-approve. Findings about code and pack data were checked by reading the files and querying `data/synthetic/generated/pack.json`. No build or test was run, and the contracts were not parsed or linted.

Short names: `plan`, `data-model`, `port` (`contracts/messaging-port.md`), `contract` (the OpenAPI file) and `tests` (`test-strategy.md`) are files in this feature folder.

## Blocking

- **B1. There is no service identity for CON-22** (`plan` "Cross-feature dependencies", F-004: "Nothing missing"; `port` "Identity rule"; `data-model` §9 MSG-01). The identity mock's `client_credentials` grant accepts only the CON-01 directory connector's client and secret (`mocks/identity/oidc-routes.ts:104-114`). It issues a Graph-audience token with the role `Directory.Read.All` (`token-claims.ts:80-97`). Built as written, CON-22 would borrow the directory connector's identity and send a directory-read token to SYS-020. That breaks FR-002 and least privilege. MSG-01 also checks no audience, although `mocks/shared/mock-token-verifier.ts` says each caller must. Fix: design a separate CON-22 client (id, credential name, audiences for messaging and workflow, no directory role) and list the identity mock change, with its contract or ADR. MSG-01 refuses a wrong audience and CON-01's token. Add both cases to T-MCK-02 and the threat model.

- **B2. The request limiter cannot be built with the catalogue as it stands** (`plan` "Cross-feature dependencies": "Needed and missing: none"; `connector-specification.md` §6). `createTargetRateLimiter` calls `validateTargetLimits`, which reports "Approved data classes" as missing when the list is empty and then throws (`connectors/shared/types.ts`). With `SYS020_APPROVED_DATA_CLASSES = []` the factory would fail, including for `receive`, `settle`, `listHeldAside` and T-DCF-03. The likely workaround is to give the limiter a made-up class list. Fix: say how the limiter is built without approved classes (a change to the shared module with its test, or a limiter that does not need them). Forbid placeholder classes.

- **B3. The malformed-message forward sends unfiltered data to SYS-020** (ADR-F040-02; `connector-specification.md` §5 "Out (malformed forward)"). `receive` sends arbitrary, unparsed bytes to the held-aside queue with no data-class filter, and the plan labels them `general` without having read them. FR-007 says that while no class is approved the connector MUST send nothing, and MUST never send a prohibited field. The plan does not say what happens to a malformed message while `data_classes: []`, and T-DCF-03 covers only publish and workflow. Fix: a person decides. Either the forward is also refused while no class is approved (give the message back and report it, so the service dead-letters it), or FR-007 is changed to allow a move inside SYS-020. Record the decision and test it with the catalogue as it stands.

- **B4. Duplicate handling can destroy a message** (`port` `receive`; `data-model` §9 "Fault modes"; architecture §15.4 S3).
  - In `duplicate` mode the mock returns the same stored message with a new lock. The connector then deletes with the new lock, which removes the only copy. The lock the caller holds (L1) is dead, so `settle` returns `conflict` and `give_back` cannot happen. Real Service Bus does not hold two live locks on one message, so this is also mock-only behaviour.
  - Nothing says what a caller may put in `alreadyReceived`. A caller that lists every id it has received, then gives one back, has it deleted on redelivery. That contradicts Story 2 scenario 2 and the "given back, delivered again" edge case.
  - Fix: model a duplicate as a second stored message with its own sequence number. State that `alreadyReceived` holds only ids the caller has finished processing. Tell a redelivery of the same message from a second copy (`SequenceNumber`). Add tests: duplicate then `settle(done)` and `settle(give_back)` on the first copy; give back then receive with `alreadyReceived`.

- **B5. The duplicate fixture and the publish tests contradict MSG-02** (`mock-specification.md` "State per run"; `data-model` §6.2 MSB-08 and §9; `tests` T-PUB-01, T-DUP-01).
  - The fixture is "sent a second time with MSG-0001's id", but MSG-02 stores no repeat. The real service with duplicate detection on does the same. So the answer key's "second copy reported as duplicate" cannot happen by that route, and the sandbox load differs from the mock (SYN-CHK-16).
  - T-PUB-01 and T-PUB-02 publish a message the mock already holds from its seed. If the seed counts for duplicate detection, the publish stores nothing and the test passes anyway. If it does not, the message arrives twice.
  - Fix: say how the seed loads the duplicate (bypassing detection, and what the sandbox expects instead). Say whether seeded ids are in the detection record. Make the publish tests use an empty entity or fresh ids and assert that the publish itself stored the copy.

- **B6. `receive` has no rule for a failure part way through** (`port` "Operations" and "Case table"). If the fourth Peek-Lock returns 503, 429 or times out, three messages are locked, and some duplicates may already be deleted and malformed ones moved. Returning a failure loses the lock tokens and the reports (FR-004 "reported", NFR-INT-03), and repeated expiry pushes good messages to dead-letter. The plan also does not say whether the retry budget is per vendor call or per operation, or what retrying a timed-out Peek-Lock or Delete does. A retried Delete that had succeeded returns 410, reported as `conflict`. Fix: define a partial result (what was received plus the error), the budget scope, and the retry rule for Peek-Lock and Delete. Test a fault on the second call.

- **B7. `listHeldAside` cannot list reliably** (`port`; ADR-F040-02; architecture §15.4 S4).
  - The text and S4 give each item back as soon as it is read. An unlocked message is at the head again, so the next read returns the same item and a second held-aside item is never seen.
  - Each listing raises the delivery count. Past the maximum (10 in the mock, which defines one value for all entities) the item moves to the held-aside queue's own dead-letter sub-queue, which the connector never reads. The spec says a held-aside message stays readable in the list.
  - T-HELD-02 lists twice with one item per source, so it catches neither.
  - Fix: lock up to `maxItems` first, then unlock them all. Read the held-aside queue's dead-letter sub-queue too (or give the mock a per-entity maximum and state what happens at it). Test three items and more than ten listings.

- **B8. The seed rules cannot produce the seed the plan describes** (`data-model` §6; `plan` Summary item 3; research R-10; DEC-F040-07). Observed in pack 2.10.0:
  - All eligible position versions are `draft` with no submitted or decided date, and all eligible risks have `srih_escalated: false`. MSB-03 and MSB-04 therefore give no messages. The "commitments, positions and risks" seed would be commitments only.
  - By my count, MSB-02 gives about 59 events dated at or before T. It passes 95 only by including future events, such as "overdue" for something not yet due. "Inside the pack timeline" is not defined.
  - Events go back more than 600 days (COM-019), and MSB-05 keeps the earliest. The seed schema limits `eventTimeOffsetMinutes` to ±525,600 (365 days), so the build would fail its own schema.
  - The `commitment` items have no `responsiblePersonId` (FR-024). Nothing says whether `recordId` is the pack item id or the hub record id.
  - The fallback of adding commitments changes the pinned totals in `local-generation-plan.json` (20 commitments and their status mix).
  - Fix: extend the generator with submit, decide and escalation events (FR-023). Define the time window and widen the bound to match. Name the sources of `responsiblePersonId` and `recordId`. Choose a fallback that keeps the SYN §9 volumes. Make T-SEED-01 require at least one message of each record kind.

- **B9. OI-04 and OI-05 are still open at the gate they are due, and the recommended OI-05 answer cannot work** (`ring-fencing-residency.md` §2; G3 pack §5). The G2 approval carried both to G3. The pack recommends option (c), only records outside every ring-fenced scope. In pack 2.10.0 that leaves one hub-wide Sensitive risk and no commitment, so FR-025 (95 to 105, with "commitment overdue") cannot be met. Fix: record both answers with the G3 decision. If (c) is chosen, change the spec first (volume, or new hub-wide records). Otherwise correct the recommendation.

- **B10. Simulated mode accepts any host** (`data-model` §8 `CON22_SIMULATED_URL`, `CON22_PROCESSING_LOCATION`; `connector-specification.md` §8). Simulated mode is "always" allowed, passes `Australia` to the filter without reading a location, and accepts the test-only classes. Nothing limits the address to loopback. A simulated URL pointing at a real or overseas host skips the region, permission and limit checks (FR-011). CON-09 already refuses this (`connectors/power-automate/index.ts:41-49`). Fix: refuse any non-loopback `CON22_SIMULATED_URL` and add the case to T-MODE-03 and the threat model.

## Worth fixing

- `data-model` §9 MSG-09 and `tests` (T-ID-01, T-HELD-02, T-LIM-01, T-RID-01, T-REC-01): F-002's `MockRequestLog` holds no identity, operation, entity, message id or time, and keeps only the latest 100 entries. These tests and the Story 1 independent test cannot be written against it. Name the mock's own log or the shared change.
- `data-model` MSB-09: `rebaseSeedDate` takes **days**. Minute offsets need `rebaseSeedDates` (`mocks/shared/seed-rebase.ts`).
- `plan` Project Structure and `contracts/messaging-seed.schema.json`: the generic `deriveSeedItem` sets `responsiblePersonId` to `MOCK-READONLY-PERSONA`, adds `dataClass` and omits `kind`, so its output breaks FR-024 and the schema. Name a SYS-020 derivation and fixture path.
- `contract` `BrokerPropertiesOut.MessageId` (pattern `MSG-…`) and the `sendMessage` body schema do not allow the forward of a malformed message with a foreign or missing id. R-03 says "a new identifier", while `BrokerPropertiesReceived` says to name it by `SequenceNumber` and also marks `MessageId` required. A new identifier on each attempt would also defeat ADR-F040-02's crash argument. Pick one rule and allow it in the contract.
- `contract` `x-srih-duplicate`: the connector reads a header only the mock sends to return `duplicate: true` (CF-13; Story 6 scenario 6). In the sandbox a repeat will probably start a second run. State in `port` that `duplicate: false` does not prove a first run.
- `contract` responses: no Service Bus operation declares 502 or 504, which the connector retries. The two dead-letter unlocks lack 500, and `peekLockFromSubscription` lacks 400.
- `tests` T-FLT-04: the mock has no way to answer 400 or 403 to a valid publish (Story 2 scenario 6 needs the mock to record one call). Define a test control or say how.
- `connector-specification.md` §6, R-05 and architecture S2 say back-off 200 ms then doubling. `calculateRetryDelay` gives `base × 2^attempt`, so the waits are 400 and 800 ms.
- `tests` T-LIM-01: the shared limiter uses a fixed window and only returns true or false. "Never more than 20 in any one-second window" can fail at a window edge, and the connector's waiting loop is not described.
- `tests` T-MCK-01 and DEC-F040-02: the early tasks run on the current two-fixture seed, whose `duplicateOf` is `null` and which fails the new schema (minimum 97). Say what the mock accepts before the seed tasks.
- `plan` "Decisions and waivers": E09 and E12 are due "before G3 approval" and have not run. This review covers E02 and E03 only.
- `plan` P5 / DEC-F040-10: the four contracts have never been parsed. Run the parse before approval if possible, since several fixes above change them.

## Assumed and proposed defaults for the approver

| Item | Default | Note |
|---|---|---|
| OI-04 | `general` only (nothing sent until recorded) | Answer due now |
| OI-05 | Recommended (c) | See B9 |
| OI-06 / DEC-F040-04 | 3,000 ms, 3 attempts, 12,000 ms budget, breaker 5 / 30 s, 20/s, 1,024 bytes | Test-only; sandbox refused until approved |
| OI-02 / DEC-F040-05 | Entity-scoped Service Bus Data Sender and Receiver | Approve before sandbox |
| DEC-F040-01 | Pack 2.10.0 → 2.11.0 | Follows P-01 |
| DEC-F040-07 | MSB-01 to MSB-09 | See B8 |
| DEC-F040-12 | Unknown dead-letter reasons counted, not listed | Items stay in SYS-020 |

## Checked and found sound

- Every FR-001 to FR-029, NFR-001 to NFR-004 and SC is mapped to a component and a test or review (subject to the gaps above).
- ADR-F040-01 gives real options and adds no package. The `trial` radar status is raised for the architect.
- The fail-closed rule for publish and workflow calls, and the check that the constant equals the catalogue (T-DCF-02).
- Live mode is refused by the existing `selectConnectorMode`. Sandbox is refused without region, permission and limits.
- The empty sandbox workflow list (ADR-F040-03) and no trigger signature or key held.
- Mock and connector in separate folders, and the mock left out of deployment.
- Processing locations are listed, with the unrecorded SYS-020 region left open and not marked satisfied.
- Cost (zero in simulated mode, with the reason), cost owner and rollback are stated.
- Architecture section 15 and the three section 3 rows are present (S3 and S4 need the B4 and B7 corrections).
- The five hashes I recomputed (plan, data model, test strategy, contract, architecture) match the G3 pack. The working tree shows no change to a human-owned file.

# Independent review: plan gate

Blocking findings: 9

Pass: 1. Prompts followed: E02, E03 and the "Plan and checklist" list of `prompts/author-self-check.md`. Nothing was built or tested; code claims below come from reading the files named.

## Spec changes since G2 (the approver re-approves these)

`check_gate.py --feature 041 --gate G2` reports STALE (run in this review). `checklists/spec-changes.md` lists the changes. The branch has one snapshot commit for `spec.md`, so I could not diff it against the approved text. I checked that the current text carries each listed change.

| Change | Where |
|---|---|
| SCH-01, SCH-02: the mock records every field of every call, including refused ones | FR-019; Story 4 scenario 3 |
| SCH-03, SCH-04: "appears in the mock's received-fields record" | Story 1 scenarios 4 and 5; SC-002 |
| SCH-05: "the approver confirms" A-06 | Assumptions, A-06 |
| SCH-06, SCH-07: Sources table and Status header | end and top of `spec.md` |

## Blocking

- **B1. `data-model.md` §2 and §3, `test-strategy.md` T-DCF-01: the data class filter test required by the spec cannot be built.** Story 1 scenario 4 (FR-010, IT-48) needs a send whose record holds one field of each of the eight classes. `OutboundRecord` has three fields and one `source.dataClass` for the whole record, and `RecordOffer` allows only `subject` and `occursOn`. §3 step 3 gives every field the same class, so the per-field drop is never exercised and "a send whose source fields span all eight classes" has no input shape. Fix: define how a test supplies a record with a class per field (for example a field-to-class map on `OutboundRecord`, defaulting to the contract class and only ever raised), and say what the mock receives for it.

- **B2. `data-model.md` §4.1, `contracts/saas-ports.md` "F-012 jobs", T-HLD-02: the send states do not fit how F-012 works** (read `services/background/src/domain/job-runner.ts` and `held-aside.ts`).
  - F-012 has no attempt limit. `failed` holds an item aside at once; `waiting` repeats for ever. "The job's attempt limit" has no value or owner.
  - If retryable errors return `waiting`, a long outage never reaches UST support. Story 3 scenario 7 and FR-013 require that report. If they are held aside instead, they are not delivered after recovery without a person (IT-79).
  - `not_sent` is meant to be final and "reported", but only `holdAside` raises an alert, and it leaves the item open to send-back. The alert holds no item ref, so T-HLD-02 cannot pass as written.
  - Send-back and discard change only F-012's work item. Nothing moves `SendRequest.state` from `held_aside`.
  - A `WorkItem` needs `scope`, `sensitivity` and `dataClass`. The plan does not say what they are, and a missing one holds the item aside as malformed.

  Fix: give a table from each connector result to an `ItemOutcome`, a `SendRequest` state and an alert. Name the retry limit or say there is none and how support is told.

- **B3. `data-model.md` §4 and §3, `contracts/saas-ports.md` `deliverPendingSend`: the delivery re-check uses the classification captured when the send was asked for.** `source.scope`, `sensitivity` and `dataClass` are stored on the `SendRequest` and reused. A record made restricted or moved into a ring-fenced scope while the product is down would still be sent (constitution P7; DC handling table). Fix: re-read the source through `SourceRecordReader` at delivery, and do not send if it is missing, changed in class or no longer visible. Add that case to T-HLD-02.

- **B4. `contracts/saas-bff.openapi.yaml` `requestSaasSend`: no `Idempotency-Key`.** API-08 requires it on write operations. A repeated or retried POST makes a second `sendRequestId`, so a second key to the product and a second record. This breaks FR-013 "A record MUST never be sent twice". Fix: require the header, return the first receipt on a repeat, and add the test.

- **B5. `plan.md` "Cross-feature dependencies" and DEC-F041-14, `test-strategy.md` T-RFP-01, `quickstart.md` step 7: the probe's webhook door will not work as designed.**
  - `npm run probe` starts only the simulation environment, not the backend, so nothing listens on `127.0.0.1:4443`.
  - A refused connection rejects the adapter, and the probe's `withTimeout` does not catch it.
  - The settings carry no certificate to trust.
  - "Nothing changed" is the adapter's `changedState` flag. No route exposes the inbox or outcomes, so the adapter cannot know it, and a bare 401 would count as passed (FR-009, SC-011).

  Fix: run this door against a started system through a plan file, as the record and assistant doors do (or define another way). Say how `changedState` is observed and what plain `npm run probe` reports with no backend.

- **B6. `data-model.md` §5.2, ADR-F041-02, `contracts/saas-webhook.openapi.yaml`: not every refused delivery is sent as a security event.** FR-009 says every refused delivery is logged and sent on F-008's path. The design does this only for the four signature reasons (401). The 400, 413, 415 and 429 refusals get no event, and the log line for them is not stated. The plan summary says "every refusal". Fix: log and send each one (with a stated limit for floods if wanted), or ask the approver to narrow FR-009. Add the assertions to T-WH-07 and T-WH-09.

- **B7. `data-model.md` §5.4 and `research.md` R-05: `superseded` is decided against any earlier outcome.** FR-008 and Q4 say "older than a change already **processed**". As written, a newer event recorded `rejected` or `not found` makes an older one `superseded`, so it is never read back. Fix: `latestFor` considers `processed` outcomes only. State the DEC-F041-08 tie rule the same way and test this case.

- **B8. `contracts/saas-webhook.openapi.yaml` `WebhookDelivery.eventId`, `data-model.md` §5.1 and §5.3: a contract-valid event id can never be processed.** The contract allows `.` and `_`. F-012's item ref allows only `^[A-Za-z0-9:-]{1,128}$` (`job-runner.ts`). A delivery with `eventId` `evt_1` gets 202, then its item `saas-webhook:evt_1` is held aside as malformed and no outcome is recorded (FR-008, SC-004). Fix: narrow the contract pattern or encode the id in the item ref, and test it.

- **B9. `contracts/saas-bff.openapi.yaml` and `saas-webhook.openapi.yaml` `Problem`: the contracts do not match the BFF's error shape.** `sendProblem` sends `type: "urn:srih:problem:<kind>"`, and the earlier BFF contracts list those URNs. Both new contracts list bare words, so T-CTR-01 would fail or a second error writer would be built. The webhook's 413 and 415 also have no problem kind (`services/bff/src/api/problem.ts` allows neither status), and CR-F041-03 does not add them. Fix: use the URNs, and name the type and kind for 413 and 415 in the contract and CR-F041-03.

## Worth fixing

- `contracts/saas-ports.md` line 31: `requestSend` calls "the port's `previewFilter`", which is not an operation of `SaasProductPort` (T-OPS-01 fixes the list at four). The domain may not import the connector. Declare the interface it does use.
- `data-model.md` §3 against `saas-ports.md` `requestSend`: one checks location before the approved list and one after. §3 step 2 also says "before anything else".
- `data-model.md` §7, DEC-F041-11: say whether 2,000 ms limits one attempt or the whole call. In F-002's `retryConnectorCall`, `timeoutMilliseconds` is the whole budget. With that, two `Retry-After: 1` waits end as `timeout`, not `throttled`, and the 30,000 ms cap never applies. Name `attemptTimeoutMilliseconds`, the total budget and `throttledWhenRetryAfterExceedsBudget`.
- `test-strategy.md`: there is no 401 or 403 refusal test for `/api/v1/saas/send-requests` or `/changes` (E03 check 8). Threat S-03 cites T-SEND-01, which tests only the administrator. Add one per route.
- `contracts/saas-ports.md` `health`: say how the state is found. The product slice has no health operation. If only the breaker is read, a product that is down shows `available` until five failures, against Story 6 scenario 6 and quickstart step 6. Also, `mode: "disabled"` cannot be reported if the factory throws.
- `contracts/saas-bff.openapi.yaml` `/changes`: "more than 1,000 entries → 400" cannot happen, because 20 pages of 50 ends first as `bad_data` (502). The list also has no cursor (API-07).
- `test-strategy.md` T-HLD-*, T-DCF-*: say how the test-only list reaches a connector inside `startSystem()`, and how "current settings" are re-read. T-HLD-02 narrows a list that is a factory argument.
- FR-017 asks for a span **and metrics**. The plan, `CON-23.md` and T-TEL-01 cover the span only.
- Request identifier on delivery: F-012 gives each run its own id. Say that `deliverPendingSend` sends the `SendRequest.requestIdentifier`; `data-model.md` §4 and T-SEND-03 depend on it.
- `data-model.md` §5.2: the F-006 event builder takes no free refusal reason and expects a log entry id and an acting user. Say which values a webhook refusal uses. The webhook contract says the reason goes into the security event.
- `contracts/sys-017-seed.schema.json` `recordReal` and the event `realInterfaceForm` forbid the "SIMULATED DATA" marker that today's real-interface forms carry. FR-022 says every item carries it.
- `mock-specifications/saas-mock.md` SM-04: the two opinion plants are `general` sensitivity in `network` scope. Say whether the mock holds plants as product records. If it does, a change read returns opinion content to the hub.
- `plan.md` "Post-design re-check": "Five rows are conditions" names four.
- `threat-model.md`: threat ids E-01 to E-04 repeat the element ids E-01 to E-04.
- Due "before G3" and not done: the review E09 and the REG-001/002/003/009 applicability decision (spec "Governance flags"), the compliance owner's class approval (DC-02), and OI-01 and OI-02 (G2 record). Nothing can be sent meanwhile. Record the approver's decision or the new due gate.
- `/speckit.checklist` has not run for this plan (no plan checklist or `checklists/open-items.md`).

## Assumed defaults and proposals for the approver

| Item | Default | Review note |
|---|---|---|
| Q8, DEC-F041-13 | Mock applies scope rules to the service identity; offers judged by seeded titles only | Acceptable as early warning |
| DEC-F041-05 | Product source reader finds nothing | Fails closed |
| DEC-F041-07 | SaaS routes for hub administrators only; no content returned | Acceptable |
| DEC-F041-08 | Equal change time → `superseded` | Acceptable once B7 is fixed |
| DEC-F041-10 | `not_sent`; neutral `bad_data` and `timeout` titles | Check the assistant's screen text still reads well |
| DEC-F041-12 | Rotation every 90 days or the vendor's schedule if shorter | **Needs your decision at G3** |
| A-04, A-05, A-06 | As confirmed at G2 | No change |

## Checked and found sound

- With `data_classes: []` every send is refused before any read or call; `prohibited`, `restricted`, `opinion` and the linked stakeholder reference are never sent.
- Sandbox is refused while the residency is a placeholder; live is refused. Every component has a stated location.
- No new package, no hub table, no direct browser call, no Graph scope, no secret in the browser.
- Webhook signature: signed over time and raw body, constant-time compare, 300-second window, one 401 body for every reason.
- Mock is test-only, in its own folder, and accepts only a made-up key.
- Cost (zero run cost, with reasons), cost owner and rollback are stated.
- `docs/architecture/architecture.md` §15 has the context and container changes, trust boundaries and six sequences with failure paths. It needs updating with B2, B5 and B6.
- ADR-F041-01 to 04 and CR-F041-01 to 03 cover the new interfaces and schema change.
- Seed today: 20 records, 4 plants and 2 fault fixtures, as the plan observed.
- Contract lint is honestly marked not run, and P5 is not marked passed.

**Verdict (E02 and E03):** not ready. 9 blocking findings. The G3 pack hashes will need refreshing after the fixes.

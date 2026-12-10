# plan gate feedback #1

Plan gate decision for F-041, pass 1 review, product owner, 8 Dec 2026. **Not approved.** Revise the plan for every item below, then return to this gate. Where the review offered a choice, the choice below is the more restrictive one.

## Blocking findings
- **B1, data class per field:** add a field-to-class map on `OutboundRecord` that defaults to the contract class and can only raise a field's class, never lower it. Say what the mock receives. T-DCF-01 uses a record whose fields span all eight classes.
- **B2, send states:** give one table from each connector result to an `ItemOutcome`, a `SendRequest` state and an alert. Retryable errors return `waiting` up to a **named retry limit** (propose the value with its source; do not invent one without a source). At the limit the item is held aside and UST support is alerted **with the item ref**. `not_sent` is final and raises an alert with the item ref. Send-back and discard also move `SendRequest.state`. State the `WorkItem` scope, sensitivity and data class.
- **B3, re-check at delivery:** re-read the source through `SourceRecordReader` at delivery. Do not send if it is missing, changed in class or scope, or no longer visible (constitution P7). Add the case to T-HLD-02.
- **B4, Idempotency-Key:** required on `requestSaasSend`; a repeat returns the first receipt. Add the test (FR-013, API-08).
- **B5, probe webhook door:** run it against a started system through a plan file, as the record and assistant doors do. Say how `changedState` is observed (not from the adapter's own flag), and that plain `npm run probe` with no backend reports the door as "not run", never as passed.
- **B6, every refusal is a security event:** keep FR-009 as written. Log and send every refused delivery (400, 401, 413, 415, 429). A flood limit may combine identical refusals into one counted event, but never drop one. Add the assertions to T-WH-07 and T-WH-09.
- **B7, superseded:** `latestFor` considers `processed` outcomes only. DEC-F041-08's tie rule says the same. Test the case.
- **B8, event id:** narrow the contract pattern to F-012's item-ref characters (`^[A-Za-z0-9:-]{1,128}$`) and refuse others with 400. Test `evt_1`.
- **B9, Problem shape:** use the `urn:srih:problem:<kind>` types. Name the type and kind for 413 and 415 in the contract and in CR-F041-03.

## Worth fixing (all accepted)
- Declare the filter interface `requestSend` uses; the domain does not import the connector.
- One order for the location and approved-list checks, stated once.
- Name `attemptTimeoutMilliseconds`, the total budget and when "throttled" is returned (DEC-F041-11).
- A 401 and a 403 refusal test for each SaaS route.
- `health`: say how the state is found; report "unknown" rather than "available" when it cannot be checked; report `disabled` without the factory throwing.
- `/changes`: correct the 1,000-entry case and add a cursor (API-07).
- Say how the test-only list reaches a connector inside `startSystem()` and how current settings are re-read.
- FR-017: add metrics, not only the span.
- `deliverPendingSend` sends the `SendRequest.requestIdentifier`.
- Say which values a webhook refusal gives the F-006 event builder.
- The seed and event real-interface forms carry the "SIMULATED DATA" marker (FR-022).
- The mock does not hold the two opinion plants as product records; a change read never returns opinion content.
- Fix the "five rows" count in the post-design re-check, and give threats ids that do not clash with element ids.
- Run `/speckit.checklist` for this plan.

## Decisions for the approver
- DEC-F041-12 key rotation: **every 90 days, or the vendor's schedule if shorter** (accepted).
- Q8, DEC-F041-05, -07, -08, -10, -13; A-04 to A-06: accepted as the review notes them.
- Due before G3 and not done: run the E09 review at the next pass. The REG-001/002/003/009 applicability decision, the compliance owner's class approval (DC-02), and OI-01 and OI-02 **stay due before G3**; this gate will not pass until each is recorded or its due gate is moved by the product owner in writing. Meanwhile nothing can be sent (`data_classes: []`).

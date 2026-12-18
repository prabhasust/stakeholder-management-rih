# plan gate feedback #1

Plan gate decision for F-040, pass 1 review, product owner (security lead and, under the single-approver waiver, compliance owner), 8 Dec 2026. **Not approved.** Revise the plan for every item below, then return to this gate. Each choice is the more restrictive one.

## Compliance answers (G2 condition)
- **OI-04: `general` only.** Nothing is sent to SYS-020 until it is recorded in the catalogue; the connector stays fail-closed (`data_classes: []`).
- **OI-05: option (c).** A message may be about a record only if that record is outside every ring-fenced scope. MSB-01 becomes "records outside every ring-fenced scope".
- **Consequence, spec change:** pack 2.10.0 then gives one hub-wide Sensitive risk and no commitment, so FR-025's 95 to 105 messages cannot be met. Raise a spec change with this plan: F-040's generator adds hub-wide synthetic records (at least one commitment, position and risk for each event kind, including "commitment overdue"), and FR-025's range is restated to what those records give. Keep the SYN §9 volumes of the existing records unchanged. The spec change returns to G2 for the product owner.

## Blocking findings
- **B1, own identity:** design a separate CON-22 client (id, credential name, audiences for messaging and workflow only, no directory role) and list the identity mock change with its contract or ADR. MSG-01 refuses a wrong audience and CON-01's token. No borrowing of the directory connector's identity.
- **B2, limiter without classes:** change the shared module so a limiter can be built with no approved classes, with its test. Placeholder classes are forbidden.
- **B3, malformed messages: refused while no class is approved.** The connector gives the message back and reports it, so the service dead-letters it. FR-007 stays as written. Test it with the catalogue as it stands.
- **B4, duplicates:** model a duplicate as a second stored message with its own sequence number. `alreadyReceived` holds only ids the caller has finished processing. Tell a redelivery from a second copy by `SequenceNumber`. Add the four tests the review names.
- **B5, duplicate fixture and publish tests:** say how the seed loads the duplicate (bypassing detection) and what the sandbox expects instead; say whether seeded ids are in the detection record. Publish tests use an empty entity or fresh ids and assert that the publish stored the copy.
- **B6, failure part way through `receive`:** return a partial result (what was received, with lock tokens and reports, plus the error). State the retry budget scope and the retry rule for Peek-Lock and Delete (a retried Delete that returns 410 after success is not a conflict). Test a fault on the second call.
- **B7, `listHeldAside`:** lock up to `maxItems` first, then unlock them all. Read the held-aside queue's own dead-letter sub-queue too, and give the mock a per-entity maximum with its behaviour stated. Test three items and more than ten listings.
- **B8, seed:** extend the generator with submit, decide and escalation events (FR-023). Define the time window (no future events dated at or before T) and widen the schema bound to match. Name the sources of `responsiblePersonId` and `recordId`. Keep the SYN §9 volumes. T-SEED-01 requires at least one message of each record kind. Apply OI-05 (c) above.
- **B9:** answered above (OI-04, OI-05).
- **B10, simulated address:** refuse any non-loopback `CON22_SIMULATED_URL`, as CON-09 does. Add the case to T-MODE-03 and the threat model.

## Worth fixing (all accepted)
- The mock keeps its own per-run log (identity, operation, entity, message id, time), not F-002's 100-entry log.
- Use `rebaseSeedDates` for minute offsets.
- A SYS-020 seed derivation and fixture path that meet FR-024 and the schema.
- One rule for a malformed message's id on forward, allowed by the contract (only used once classes are approved, per B3).
- State that `duplicate: false` does not prove a first run.
- Declare 502 and 504 where the connector retries; add the missing 500 and 400 responses.
- A test control for the mock to answer 400 or 403 to a valid publish.
- Correct the back-off waits (400 and 800 ms).
- T-LIM-01: describe the waiting loop and test against the fixed window as built.
- Say what the mock accepts before the seed tasks.
- Run E09 and E12 at the next review pass (due before G3), and parse the four contracts before returning.

## Defaults
- OI-06 / DEC-F040-04 test-only limits, OI-02 / DEC-F040-05 entity-scoped roles (approve before sandbox), DEC-F040-12: accepted as proposed.
- DEC-F040-01: take the **next free pack version at merge time** (2.11.0 belongs to F-051); the product owner writes the new seed review records then.
- Candidate obligations REG-001, -002, -009, -010: applicability stays open for the compliance owner.

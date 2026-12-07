# Clarifications pending — F-041 SaaS Product Connector

Written at the specify stage, 2026-12-04, with no person available (`prompts/clarify-headless.md`). For each question: why it matters, the options, the recommended default and its reason.

Updated 2026-12-04 from spec feedback 1 (`review/spec-feedback-1.md`): the coordinator agent, acting for the product owner under the overnight delegation of 4 December 2026, decided Q1 (option C) and Q2 to Q7 (the recommended defaults stand as decided). It raised Q8 from review finding A-03; Q8's recommended default is applied in `spec.md` and is **(assumed - pending review)** until the security lead confirms it. `spec.md` holds no `[NEEDS CLARIFICATION]` marker.

Checked 2026-12-05 against spec feedback 2 (`review/spec-feedback-2.md`). Its text is the same as spec feedback 1, so it brings no new decision: Q1 stays decided (option C), Q2 to Q7 stay decided defaults, and Q8 stays an applied default **(assumed - pending review)** for the security lead. No status below changed.

Updated 2026-12-08 from plan feedback 1 (`review/plan-feedback-1.md`): Q8 is accepted. The notes above are as they stood on their own dates.

## Status

| # | Topic | Status | Owner |
|---|---|---|---|
| Q1 | Data classes SYS-017 may receive | **Decided (spec feedback 1)**: option C. Parked points in OI-01, carried to G7 | Decided by the coordinator for the product owner; parked points: architect, compliance owner |
| Q2 | Recorded processing location | **Decided default** (spec feedback 1): option A | Architect |
| Q3 | Webhook signature and age window | **Decided default** (spec feedback 1): option A, 5 minutes | Security lead |
| Q4 | What an accepted webhook changes | **Decided default** (spec feedback 1): option A, with result `superseded` added | Product owner |
| Q5 | Size of the SaaS seed | **Decided default** (spec feedback 1): option A | Product owner |
| Q6 | Who holds sends while the product is down | **Decided default** (spec feedback 1): option A, with the filter and location check run again at delivery | Tech lead |
| Q7 | Limits, time limit and breaker values | **Decided default** (spec feedback 1): option A | Tech lead |
| Q8 | How the SaaS mock applies the seed's access rules (SIM-MCK-16) | **Decided** (plan feedback 1, 2026-12-08): option A, accepted by the product owner, who holds the security lead role under WVR-001 | Security lead |

## Q1 — Which data classes may CON-23 send to SYS-017?

**Why it matters**: The catalogue entry for SYS-017 has `data_classes: []`. Under NFR-INT-08, CF-09 and IA-16 the connector then sends no field, so the send half of IT-64 ("a record is sent") cannot pass. SYN section 8.3 says SaaS data holds no restricted or opinion content, which points to `general`, but only the catalogue approves a class, and the catalogue is human-owned.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The architect, with the compliance owner, records `data_classes: ["general"]` for SYS-017 in the catalogue | IT-64 can pass with `general` fields; the linked stakeholder reference (`general-personal`) is not sent; no disclosure under DC-14 |
| B | A simulation-only allowance of `general` in the simulation settings, leaving the catalogue empty | IT-64 passes in simulated mode only; a second place that approves classes, which weakens IA-16; not recommended |
| C | Leave the list empty | The connector sends nothing; IT-64's send half and SC-001 stay unmet until a product is named |
| D | `general` and `general-personal` | Lets the stakeholder reference be sent; a disclosure of personal information to a third party (DC-14) needing a legal basis; not recommended without a named product |

**Recommended**: A. It is closest to the baseline (SYN §8.3), the most restrictive answer that lets IT-64 run, and easy to reverse.

**Decision (spec feedback 1)**: option C. The catalogue is not edited and SYS-017 keeps `data_classes: []`, so the connector sends no field and refuses a send with the bad-data error that says no class is approved (FR-010). This feature proves: (a) the send is refused, nothing leaves and the mock holds no record; (b) the read half of IT-64; (c) the data class filter test and IT-48, using a test-only approved list that exists only in the test, never in settings or the catalogue. The round-trip send half of IT-64 is Partial, reason "SYS-017 has no approved class", open item OI-01 owned by the architect and compliance owner, carried to G7. If they later record `general` in the catalogue, the send half is enabled with no spec change.

**Parked for a person (OI-01)**: whether to record `general` (option A); whether the linked stakeholder reference is `general-personal` and may ever be sent (DC-02, DC-14). Until then the reference is never sent.

## Q2 — What processing location does the connector record?

**Why it matters**: SYS-017's residency is the placeholder `"<must be Australia>"`. NFR-INT-08 and CF-12 refuse a target outside Australia.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | Simulated mode records the mock hub's location (Australia, SIM-MCK-02); sandbox and live use the catalogue value, and a placeholder or missing value counts as "not Australia" | Builds and tests run; nothing can be enabled outside simulated mode until a real location is recorded |
| B | Treat the placeholder as Australia everywhere | Would let a future target be enabled with no recorded location; weakens SAAS-03 |
| C | Refuse in every mode until the catalogue holds a real value | Blocks the simulated build |

**Recommended**: A. Most restrictive while still allowing the simulated build.

**Decided default (spec feedback 1)**: A. Setting sandbox mode with no target, or with a placeholder location, is refused (spec Story 6 scenario 4).

## Q3 — What makes a webhook "signed", and how old may a delivery be?

**Why it matters**: IT-65 needs a rule for accepting and refusing; SAAS-08 says "signature or shared secret" and that a replay has no second effect, but no source gives the scheme or a time window.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | A signature with a shared secret over the body and the sending time; refuse when missing, wrong, or more than 5 minutes from the hub's clock | Stops a captured delivery being replayed later; common practice; the window is a setting |
| B | Shared secret in a header, no signature over the body | Weaker: a changed body would be accepted |
| C | Signature over the body only, no time window | Replays are stopped only by the event-id check |

**Recommended**: A, with 5 minutes. When a real product is named, its own scheme replaces this in the mock (SYN-EXT-05, SIM A7).

**Decided default (spec feedback 1)**: A, with 5 minutes.

## Q4 — What does an accepted webhook change in the hub?

**Why it matters**: No functional requirement says what SaaS data is for (FS O19). IT-84 expects "one change in the hub", and D12 and constitution P20 forbid keeping copies of business records outside Dataverse and SharePoint.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | Acknowledge, then read the record back once and record an outcome (event id, record id, change time, result; no content); change no business record; an older or repeated change has no second effect | Proves IT-64, IT-65 and IT-84 without inventing a business use or a copy |
| B | Create or update a hub record (for example a note on the linked stakeholder) | Invents a requirement no source has |
| C | Acknowledge only, no read-back | IT-64's "read back once" is not proved from a webhook |

**Recommended**: A.

**Decided default (spec feedback 1)**: A, with result value `superseded` added. An older change for the same record records one outcome `superseded` and is not read back. A repeat of a delivery already processed is acknowledged and records no second outcome. The answer key states which change wins. SC-004 counts exactly one outcome per accepted, first-time, non-superseded event.

## Q5 — How large must the SaaS seed be?

**Why it matters**: SYN §8.3 gives Pilot volumes (200 records, 40 events, "[Proposed]"); the Local pack (§9.1) gives no SaaS count. **Observed**: the current `sys-017` seed (pack 2.5.0) holds 20 records, 4 filter plants, 2 fault fixtures and no webhook event.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | Local: at least 20 records each with a title, date and linked stakeholder; at least 4 webhook events (the 40:200 ratio), at least 2 out of order; the SYS-017 filter plants; exactly 2 fault fixtures. Pilot volumes when the Pilot pack is built | Small, fast to start (SIM-MCK-14), covers every SaaS test |
| B | Full Pilot volumes now (200 and 40) | Larger than the Local pack is meant to be (§9.1) |
| C | Only what each test needs (for example 3 records, 2 events) | Too thin to show out-of-order or paging behaviour |

**Recommended**: A. Pilot volumes are carried by OI-04.

**Decided default (spec feedback 1)**: A.

## Q6 — Who holds sends while the SaaS product is down?

**Why it matters**: IT-79 says items "queue and are sent after recovery; none lost", but CF-04 says a connector keeps no state, and no hub feature yet sends to a SaaS product.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The connector keeps no queue; this feature provides an outbound path in which the hub holds each send request aside through F-012's mechanism and delivers it once after recovery. Only tests (and later the integration console) start a send | Meets IT-79 and CF-04; reuses F-012; nothing sends on its own (IT-127) |
| B | The connector keeps its own queue | Breaks CF-04 |
| C | No hold; the caller is told "unavailable" and must try again | IT-79's "sent after recovery" is not met |

**Recommended**: A.

**Decided default (spec feedback 1)**: A. A send is started only by a named user acting (a test acting as a named seeded user, or a person in the integration console, BI-21); each send request records that user's identity and the request identifier. The data class filter (FR-010) and location check (FR-011) run again at the moment of delivery against current settings, and a held item stores only fields that already passed the filter.

## Q7 — What limits does the connector use?

**Why it matters**: SYS-017 has no rate limit, time limit or breaker values (SAAS-02 needs a named product). NFR-PERF-10 asks for 50% headroom.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | Limits are settings; simulated tests use test-only values with the time limit below 10 seconds; the headroom measure waits for a named product and F-036 | Same pattern as F-005 and F-007; behaviour is tested now |
| B | Invent plausible vendor limits now | Unsupported numbers in the spec |

**Recommended**: A.

**Decided default (spec feedback 1)**: A.

## Q8 — How does the SaaS mock apply the seed's access rules? (raised by spec feedback 1, from review finding A-03)

**Why it matters**: SIM-MCK-16 says mocks "shall check the caller's token and return only what that user would be allowed to see … using the access rules in the seed", and SYN-SEED-02 says the seed carries the access fields so the mock can apply them. The SaaS connector acts as the hub's service identity, so no user is present. The first draft narrowed this to "service key only" and labelled it an assumption; an approved source decides the point, so it is a question for the security lead, not an assumption.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The SaaS mock applies the seed's scope and sensitivity rules to the hub's service identity: it accepts and returns only items in scopes the service may use, and refuses ring-fenced or restricted items | Meets SIM-MCK-16 for a service caller; a second check behind the connector's filter; adds no credential, scope or data class |
| B | Service key only, recorded as an approved deviation from SIM-MCK-16 | Narrows a baseline control; needs a recorded deviation |

**Recommended**: A. It is the more restrictive option and closest to the baseline.

**Decided (plan feedback 1, 2026-12-08)**: A, as applied in `spec.md` Story 4 scenario 3, FR-019 and the SIM-MCK-16 coverage row (Covered). `spec.md` still reads "(assumed - pending review)" there; it is not edited at the plan gate, and this entry is the record of the acceptance.

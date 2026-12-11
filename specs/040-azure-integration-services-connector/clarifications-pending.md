# Clarifications pending — F-040 Azure integration services connector

Raised at specify, 2026-12-04, with no person available. Spec feedback 1 (coordinator agent, acting for the product owner under the overnight delegation of 4 December 2026; `review/spec-feedback-1.md`) decided Q2 and Q4 to Q8 and parked Q1 and Q3 for the compliance owner. Spec feedback 2 (`review/spec-feedback-2.md`) re-issued the same text unchanged; it changes no decision or open item below. `spec.md` holds no `[NEEDS CLARIFICATION]` marker and no "assumed - pending review" line.

Summary: decided = 6 (Q2, Q4 to Q8), parked = 2 (Q1 as OI-04, Q3 as OI-05), open items added = 3 (OI-04, OI-05, OI-06).

**8 December 2026 (plan gate, `review/plan-feedback-1.md`)**: Q1 / OI-04 answered `general` only (a person records it in the catalogue before anything is sent); Q3 / OI-05 answered option (c), records outside every ring-fenced scope only; the Q6 count is replaced by exactly 18 messages (FR-025). No question is parked now. The sections below are the earlier record.

## Parked (compliance owner)

### Q1 — Which data classes is SYS-020 approved to receive? → OI-04 (due G3)

**Why it matters**: the catalogue records `data_classes: []` for SYS-020 (**Observed**, integration-catalogue.yaml 2.7.0). Under NFR-INT-08 and CF-09 the connector may send no field at all. Any answer changes the integration catalogue and a data class, which are human-owned (DC-02), so only the compliance owner can answer.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | `general` only | A message carries event metadata and identifiers (Q2). Smallest set that lets IT-118 run against the catalogue. |
| B | `general` and `general-personal` | A message could also name the responsible person; adds personal data to a system with no functional requirement (O20). |
| C | None until a functional requirement exists (O20) | Connector stays fail-closed; IT-118 is proved only with a test-only setting. |

**Meanwhile (decided)**: the catalogue is taken as it stands. The connector sends nothing and refuses every publish and workflow call with "not allowed" (FR-007; Story 6 scenario 1). Everything that needs an approved class runs only with a test-only setting that changes no catalogue entry. Fail closed.

### Q3 — Does a message that holds only identifiers, an event kind, a time and labels hold restricted content when its record is in a ring-fenced scope? → OI-05 (due G3)

**Why it matters**: the data classification standard's `restricted` class covers "any record at the top sensitivity level or in a ring-fenced scope", and SYN-EXT-03 bars restricted content for a wider backend. SIM section 5.6 (the retail-side system probe tries every door, the connector endpoints included) and SIM section 8 row 11 ("A retail-facing user … sees nothing from Network") protect Network; NFR-RF-01 enforces the ring fence on both scopes. The baseline does not say whether a message of labels and identifiers is itself restricted content.

| Option | Answer | Implications |
|---|---|---|
| (a) | No, whatever the scope | Messages may be about records in any scope at General or Sensitive. |
| (b) | Network is not ring-fenced for the `restricted` class | Messages may be about Network records; Retail-facing depends on the same ruling. |
| (c) | Only records outside every ring-fenced scope | May leave no records at all to build messages from. |

**Meanwhile (decided)**: a seed-only rule. The seed and FR-009 are limited to Network records at General or Sensitive. Nothing is sent while OI-04 is open, so no message leaves the mock. The rule is replaced by the answer to OI-05; FR-009, Story 4 scenarios 7 and 8, the data table and SC-006 then follow the answer.

## Decided (spec feedback 1, 4 December 2026)

### Q2 — What does a message carry, and for which hub events? → Decided

A message carries a message identifier, an event kind, the hub record identifier, the event time, and the record's scope and sensitivity level; no free text, title, name or opinion. Event kinds are limited to records that are not about a person (commitment, position, risk): FS-NOT-01 to FS-NOT-04, always including "commitment overdue". FS-NOT-05 and FS-NOT-07 are dropped. FS-NOT-06 is also left out (spec A-06, an assumption: the most restrictive reading). The "About a person? No" answer in the data table holds.

### Q4 — What is the messaging mock's copy of the access rules? → Decided

Only the hub's service identity (mock-issued) is accepted; every user token, probe token and real token is refused. Items still carry scope, sensitivity, responsible person and who may see it (SYN-SEED-02).

### Q5 — Which operations form the generic set, and when is a message held aside? → Decided

Six operations, counting receive from a queue and from a subscription as one: publish to a queue; publish to a topic; receive; settle (done or give back); list held-aside with reason; start a named workflow (acceptance and run reference). Held aside when malformed, or at the maximum delivery count (a setting whose default is the real service's documented default).

### Q6 — How many messages must the messaging seed hold? → Decided

100 messages, the SYN section 8.3 pilot volume, which SYN marks **[Proposed]**, within a 5% tolerance (95 to 105) that is part of this decision, not SYN-CHK-08 (which covers section 9 volumes). Plus the 2 fault fixtures, left out of the count (SYN-CHK-19).

### Q7 — Request limit, time-out, retry cap and breaker period → Decided

The headroom measure moves to F-036; F-040 builds the limiter with a test-only limit. The time-out per attempt, retry cap and circuit-breaker period are absent from the catalogue (CF-10); F-040 uses test-only values that the plan states and labels **Proposal**. The values for SYS-020 are open item OI-06 (tech lead, due G3). The spec sets no number.

### Q8 — May the connector be enabled when the catalogue residency is the placeholder `<Australian region>`? → Decided

A placeholder counts as not recorded; no enabling until a person records the region. Manifest decision 6 (pilot in a UST internal Azure environment, in an Australian region) does not record the sandbox target's region, so the fail-closed default stands. The mock's location is recorded, so simulated mode runs.

## Status

| Q | Status | Owner | Due |
|---|---|---|---|
| Q1 | Answered: `general` only (OI-04); fail closed until the catalogue records it | Compliance owner | Done, 8 Dec 2026 |
| Q3 | Answered: option (c) (OI-05) | Compliance owner | Done, 8 Dec 2026 |
| Q2, Q4, Q5, Q6, Q7, Q8 | Decided (spec feedback 1); Q6 count replaced by FR-025 | Product owner | Done |
| OI-06 | Test-only values accepted (8 Dec 2026); values for SYS-020 still open | Tech lead | Before sandbox |

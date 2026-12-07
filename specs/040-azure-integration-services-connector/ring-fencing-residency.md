# Ring-fencing and residency assessment (D14): Azure Integration Services Connector (F-040)

**Ready for review (G3); Needs input from the compliance owner (OI-04, OI-05).** Drafted by the plan agent; the compliance owner decides. Triggered by the spec's governance flag "Adds a surface where a record can be seen" (a message names a hub record with its scope and sensitivity and goes to another system; the mock's status view shows messages). Labels as `plan.md`.

## 1. Surfaces added

| Surface | What a record exposes there | Who can see it |
|---|---|---|
| A message on SYS-020 (publish, workflow call) | record id, event kind, event time, scope, sensitivity; no title, text or name | Whoever can read the queue, topic, subscription or workflow in SYS-020 (service identities with Data Receiver; a person with portal access) |
| Held-aside queue and dead-letter sub-queues | the same, or raw bytes of a malformed message | as above |
| Messaging mock status view | message ids, event kinds, entity, held-aside reasons | developers and tests on loopback; synthetic only |
| Messaging seed and answer key | access fields of the record (scope, sensitivity, responsible person, viewers) | repository readers; synthetic only; answer key tests only |

## 2. Same rule on every surface (P7, DC-05)

SYS-020 does not apply hub access rules: anyone who can read an entity reads every message on it. So the control is **what may be put on it**: (1) the data-class filter (nothing while `data_classes: []`, FR-007); (2) which records a message may be about. Point (2) is OI-05: does a message holding only identifiers, an event kind, a time and labels hold restricted content when its record is in a ring-fenced scope? Options: (a) no, whatever the scope; (b) Network is not ring-fenced for the `restricted` class; (c) only records outside every ring-fenced scope. Until answered, the seed holds only Network records at General or Sensitive (FR-009), and no message leaves the mock (OI-04 open). **Recommendation for the compliance owner (Proposal)**: answer OI-04 `general` only, and OI-05 with (c), the most restrictive, until a functional requirement exists (O20); under (c) the generator rule MSB-01 becomes "records outside every ring-fenced scope", which the placeholder scopes (A-02) may leave empty — then the seed cannot be built and the spec's volume needs a decision.

**Kept-reply rule**: the connector keeps nothing between calls (CF-04); the mock keeps state for one run only.

## 3. Residency

| Component | Location | Australia? |
|---|---|---|
| `connectors/azure-integration` | In the calling hub process: workstation or CI now; UST Azure Australian region when hosted (F-011) | Yes |
| Messaging mock | Loopback, workstation or CI, port 3448 | Yes (synthetic only) |
| SYS-020 sandbox (UST Azure subscription) | **Not recorded** (catalogue placeholder `<Australian region>`; manifest decision 6 does not record it; OI-03) | Unknown: sandbox refused until a person records one of the four Australian regions (FR-011, Q8) |
| Workflows and their onward targets | Not recorded; none enabled for sandbox (ADR-F040-03) | Recorded per row before enabling |
| Generator and seeds | Repository / workstation | Yes |

## 4. Findings

- F-1: No hub access rule can be applied inside SYS-020; protection rests on the data-class filter and the record rule (OI-04, OI-05). **Open**.
- F-2: SYS-020's region is a placeholder; fail closed (FR-011). **Open** (OI-03).
- F-3: A workflow can send onward; only listed, approved workflows (ADR-F040-03). **Controlled**.
- F-4: A simulated run is never evidence of ring-fencing (CF-21). **Noted**.
- F-5 (**G2 condition**): OI-04 and OI-05 must be answered before any seed is built on the interim Network rule (DEC-F040-02).

## 5. Compliance owner's decision

To record: answers to OI-04 and OI-05 (G3, per the G2 condition), and acceptance of findings F-1 to F-5. Candidate obligations `REG-001`, `REG-002`, `REG-009`, `REG-010`: applicability is the compliance owner's.

## Sources used

As `plan.md`.

# Ring-fencing and residency assessment (D14): Azure Integration Services Connector (F-040)

**Ready for review (G3).** Drafted by the plan agent; the compliance owner decides. OI-04 and OI-05 were answered on 8 December 2026 (`review/plan-feedback-1.md`). Triggered by the spec's governance flag "Adds a surface where a record can be seen" (a message names a hub record with its scope and sensitivity and goes to another system; the mock's status view shows messages). Labels as `plan.md`.

## 1. Surfaces added

| Surface | What a record exposes there | Who can see it |
|---|---|---|
| A message on SYS-020 (publish, workflow call) | record id, event kind, event time, scope, sensitivity; no title, text or name | Whoever can read the queue, topic, subscription or workflow in SYS-020 (service identities with Data Receiver; a person with portal access) |
| Held-aside queue and dead-letter sub-queues | the same, or raw bytes of a malformed message | as above |
| Messaging mock status view | message ids, event kinds, entity, held-aside reasons | developers and tests on loopback; synthetic only |
| Messaging seed and answer key | access fields of the record (scope, sensitivity, responsible person, viewers) | repository readers; synthetic only; answer key tests only |

## 2. Same rule on every surface (P7, DC-05)

SYS-020 does not apply hub access rules: anyone who can read an entity reads every message on it. So the control is **what may be put on it**: (1) the data-class filter (nothing while `data_classes: []`, FR-007; decided class `general` only, OI-04, to be recorded in the catalogue by a person); (2) which records a message may be about. **Decided (OI-05, option (c))**: only records outside every ring-fenced scope (hub-wide), at General or Sensitive (FR-009). It is applied three times: the connector refuses any other publish or workflow call before sending (T-SCOPE-01), the seed build fails on it (MSB-01), and the mock refuses to load it (MSG-10). Because pack 2.10.0 has too few such records, F-040 generates six hub-wide ones (research R-10); they are not loaded into the record store (DEC-F040-13).

**Kept-reply rule**: the connector keeps nothing between calls (CF-04); the mock keeps state for one run only.

## 3. Residency

| Component | Location | Australia? |
|---|---|---|
| `connectors/azure-integration` | In the calling hub process: workstation or CI now; UST Azure Australian region when hosted (F-011) | Yes |
| Messaging mock | Loopback, workstation or CI, port 3451 | Yes (synthetic only) |
| SYS-020 sandbox (UST Azure subscription) | **Not recorded** (catalogue placeholder `<Australian region>`; manifest decision 6 does not record it; OI-03) | Unknown: sandbox refused until a person records one of the four Australian regions (FR-011, Q8) |
| Workflows and their onward targets | Not recorded; none enabled for sandbox (ADR-F040-03) | Recorded per row before enabling |
| Generator and seeds | Repository / workstation | Yes |

## 4. Findings

- F-1: No hub access rule can be applied inside SYS-020; protection rests on the data-class filter and the record rule. **Controlled** (OI-04, OI-05 answered). The connector can check only the scope and sensitivity it is given; a future hub caller must pass the record's own labels.
- F-2: SYS-020's region is a placeholder; fail closed (FR-011). **Open** (OI-03).
- F-3: A workflow can send onward; only listed, approved workflows (ADR-F040-03). **Controlled**.
- F-4: A simulated run is never evidence of ring-fencing (CF-21). **Noted**.
- F-5 (**G2 condition**): met; both answers were recorded before any seed was built, and the interim Network rule is not used.

## 5. Compliance owner's decision

Recorded: OI-04 `general` only; OI-05 option (c) (8 December 2026). To record at G3: acceptance of findings F-1 to F-5. **Open**: applicability of candidate obligations `REG-001`, `REG-002`, `REG-009`, `REG-010` (compliance owner).

## Sources used

As `plan.md`.

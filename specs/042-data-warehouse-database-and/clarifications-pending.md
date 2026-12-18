# Clarifications — F-042 Data warehouse, database and reporting tool connectors

Q1 to Q5 were raised at specify on 2026-12-04 with no person available. Q6 and Q7 were raised by the independent review (`reviews/spec-review.md`). All seven are decided by spec feedback 1 (`review/spec-feedback-1.md`, coordinator agent acting for the product owner under the overnight delegation of 4 December 2026), and spec feedback 2 restates the same decision. Each decision is applied in `spec.md` and marked **Decided (FB1)**. The product owner, architect and compliance owner may widen any of them later by change request.

## Q1 — What may each connector send or read while the catalogue approves no data class?

**Why it matters**: `integration-catalogue.yaml` v2.7.0 lists `data_classes: []` for SYS-016, SYS-025 and SYS-026 ("an empty list means none has been approved yet"). NFR-INT-08 and IA-16 allow a field to be sent only if the target is approved for its class. SIM section 5.10 still expects the warehouse to receive rows, and manifest decision 3 expects every connector to be seen working in simulated mode.

| Option | Answer | Implications |
|---|---|---|
| A | Fail closed: with an empty list the connector sends and reads nothing and refuses the work before any call, in every environment; tests prove the behaviour with a test-only approved list of `general`, never read in a running environment | Most restrictive; changes no human-owned file; manifest decision 3 not met for these three until OI-01 |
| B | Ask the architect to add `general` to the three entries now, before G3 | Needs a change to a human-owned file first; the plan waits on it |
| C | Treat simulated mode as exempt from the filter | Weakens a control (NFR-INT-08); not offered |

**Decision (FB1)**: A. Manifest decision 3 is **not met** for CON-24, CON-25 and CON-26 until OI-01 is done; OI-01 is a dependency of the integration console feature (F-047), owned by the architect and compliance owner; the product owner must accept this against decision 3 (OI-04). In simulated mode the three connectors refuse the work and the console shows "blocked: no approved data class (OI-01)". SC-011 proves "refused before any call", and tests with the test-only `general` list show the connector working. P-01 applies in simulated mode too: a mock's location counts as not recorded until the catalogue records it.

## Q2 — Who is a report's audience, and who decides which rows they may see?

| Option | Answer | Implications |
|---|---|---|
| A | Each report has a recorded audience (scopes and highest sensitivity). The hub filters rows with the app's rules before asking the connector to send. The seeded executive report's audience is Network at General | Keeps access decisions in the hub (CF-04) |
| B | The audience is a list of named users; the hub sends rows any of them may see | Sends the union |
| C | The reporting tool applies its own row rules; the hub sends all rows | Breaks FS-RPT-04 and DS-13 |

**Decision (FB1)**: A.

## Q3 — What starts a warehouse load or a report push?

| Option | Answer | Implications |
|---|---|---|
| A | On request only (a test, a person's sample call, or a later feature). A load covers changes since a point the caller gives | No unrequested feature |
| B | Build a nightly schedule now through F-012 | Adds scope the brief does not ask for |

**Decision (FB1)**: A. SIM section 5.10 "Reached by: A scheduled load through a code connector" is cited in the coverage table and marked **deferred**, carried by F-012's background service.

## Q4 — How large are the three seeds?

| Option | Answer | Implications |
|---|---|---|
| A | Warehouse, database and reporting seeds as FR-026 | Matches SYN section 8.3 |
| B | Keep today's seeds and add only a few rows | Cannot prove IT-67 or IT-68 |
| C | Pilot-pack volumes | Slower start; no extra proof |

**Decision (FB1)**: A, with the warehouse seed stated by scope and sensitivity level: every pack record at General or Sensitive level from both scopes, with Ministerial – restricted records present only as records the filter must exclude. The count test uses that definition. "`general`" is the field class, not a record property.

## Q5 — What makes a warehouse load safe to re-run?

| Option | Answer | Implications |
|---|---|---|
| A | A hub-chosen load identifier per load and the source record identifier per row; re-sending the same load identifier replaces that load's rows; the hub keeps only count, checksum and result | No copy of rows in the hub |
| B | The warehouse de-duplicates on source record identifier alone, across loads | Depends on an unnamed product |
| C | The hub keeps the rows it sent until reconciled | A second copy, against D12 |

**Decision (FB1)**: A.

## Q6 — Do the ring-fence rules apply to reference rows read through the backend-for-frontend?

**Why it matters**: the reference read is a surface where records can be seen; NFR-RF-01 requires ring-fence scopes to be enforced in the app; the database rows agree with storylines C and D and may be scope-specific.

| Option | Answer | Implications |
|---|---|---|
| A | The backend-for-frontend applies the app's scope and sensitivity rules to each reference row before returning it; the reference read is added to FR-030 and the ring-fencing test pack | Keeps the control; seed rows need scope and sensitivity |
| B | Every reference row is seeded hub-wide at General, checked by a test, with the compliance owner confirming projects and sites are not ring-fenced | Needs a compliance decision first |

**Decision (FB1)**: A. A Retail-facing user is not given a Network-only row (US2-9, FR-007a, SC-012). The compliance owner may later decide that some reference data is not ring-fenced.

## Q7 — Under which identity does CON-25 read reference data for a signed-in user?

**Why it matters**: SIM-CON-06 ("A connector shall act as the signed-in user wherever a user is present") and NFR-SEC-A11 ("Work with no user present shall use a service identity with the least permission") point to the user; SIM section 3.2 lists CON-25 as acting as "The service" with the reason "CON-21 to CON-26: Scheduled reads and approved loads".

| Option | Answer | Implications |
|---|---|---|
| A | US2 reads act as the signed-in user; no service identity added | Matches SIM-CON-06 and NFR-SEC-A11 for this flow |
| B | A service identity for the client database, with its reason in the D11 specification | Adds a service identity |

**Decision (FB1)**: A. FR-015's reason for CON-25 is changed to match. The conflict between SIM section 3.2 and SIM-CON-06 / NFR-SEC-A11 is open item OI-03 (architect, due before any feature runs a read or load with no user present). The D11 connector specification states that the identity for no-user work is not yet decided.

## Points feedback 1 left open (most restrictive option applied, recorded as assumptions in `spec.md`)

- **A-04**: tests set a test-only recorded location in Australia alongside the test-only `general` list.
- **A-05**: CON-24 and CON-26 also act as the signed-in person who asks; no service identity for any of the three.
- **A-06**: the database seed rows carry scope and sensitivity, with at least one Network-only, one Retail-facing-only and one Sensitive row.

## Spec feedback 2 and independent review pass 2

Spec feedback 2 (`review/spec-feedback-2.md`) repeats feedback 1's decision word for word (**Observed**: only the heading differs), so Q1 to Q7 stay as decided above. It also asks that every finding in `reviews/spec-review.md` be applied, and that anything it does not decide take the most restrictive option, recorded as an assumption. Pass 2 of the review raised findings that no decision covers. They are settled this way and are not open questions:

- **A-07** (pass 2, blocking): a load contains only the records the person who asks for it may see, and a push only the rows both in the report's audience and visible to that person. Tests run as the pack's seeded executive cleared to Sensitive in both scopes, and again as a seeded person with less access. The answer key gives the expected rows per test and requesting person.
- **A-08** (pass 2, worth fixing 2): the warehouse seed keeps the decided Q4 scopes (Network and Retail-facing). The pack's Network-and-Retail-facing and hub-wide records are not in it, and the count test fails if one appears.
- **A-09** (pass 2, worth fixing 3): the backend-for-frontend filter is also tested with the database mock's own filter switched off by a test-only scenario, so the test fails if the filter is missing.
- Pass 2, worth fixing 1: the SYS-001 touchpoint row is corrected to "the signed-in person's tokens". This is an editorial fix, not an assumption.

## Open items for people (not questions for the spec)

- **OI-01**: **Decided: DEC-F042-OI01** (2026-12-08). Nothing is approved yet: SYS-016, SYS-025 and SYS-026 keep `data_classes: []` and a placeholder location in `integration-catalogue.yaml`. Due before any sandbox run (architect, compliance owner records the classes and an Australian location). Sandbox and live stay refused until then. Dependency of F-047 (integration console). The agent does not edit that file.
- **OI-02**: name a vendor test system for CON-26 if one exists (SIM Q11).
- **OI-03**: decide the identity for work with no user present for CON-24 to CON-26 (SIM 3.2 against SIM-CON-06 and NFR-SEC-A11) (architect; before any feature runs a read or load with no user present).
- **OI-04**: product owner accepts that manifest decision 3 is not met for CON-24, CON-25 and CON-26 until OI-01.

`assumed=0 open=0` (7 decided by feedback 1, restated by feedback 2; A-04 to A-09 are assumptions under the feedback's "most restrictive" rule, for confirmation at G3)

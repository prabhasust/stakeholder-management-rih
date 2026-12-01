# Pending Clarifications: Background Service and Scheduled Work

Q1 to Q5 were decided on 2026-12-01 at the G2 review by the product owner, who also holds the security lead and compliance owner roles under waiver WVR-001 (`review/spec-feedback-1.md`). Each answer is recorded below and in `spec.md` (Clarifications, decisions D-Q1 to D-Q5 and D-CLS). No `[NEEDS CLARIFICATION]` marker remains in `spec.md`.

Q6 and Q7 followed from those decisions and were decided on 2026-12-01 at the second G2 review by the product owner (`review/spec-feedback-2.md`), together with the review's findings B1 and B2 and assumption A-09. Each answer is recorded below and in `spec.md` (Clarifications, decisions D-B1, D-B2, D-Q6, D-Q7 and D-A09). No question is open. One action remains for a person: open item OI-01 (the catalogue change for SYS-011), due before G3.

## Q1. How UST support is alerted when a job or flow fails

**Question**: When a job or flow item still fails after its retries, how does the alert reach UST support without the hub sending anything outside the client on its own?

**Why it matters**: NFR-AVL-11 says failures "alert UST support" and NFR-OPS-05 says UST monitors flow failures "with alerts to the support team". NFR-INT-13 and DC-14 say the hub sends nothing to a person or organisation outside the client on its own, and UST is a supplier outside the client. FS-ACC-10 and NFR-SEC-A03 give UST support no standing access to business records. **Source**: NFR-AVL-11, NFR-OPS-05, NFR-INT-13, NFR-SEC-A03 @ Non-Functional Specification v1.5; FS-ACC-10 @ Functional Specification v1.5; DC-14 @ Data classification and privacy standard v2.4.0.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The alert is raised inside the client's environment (its own monitoring, for example the security monitoring tool SYS-011 / CON-13, or the hub's monitoring that UST support reads). It carries the job, run, time and failure category only, never business content. | Nothing leaves the client on its own; no new approval. UST support sees the alert through the client's tooling. In simulation it is checked in the monitoring mock or the run history. |
| B | The alert is sent directly to a UST support mailbox or channel outside the client, with operational detail only. | Becomes a send outside the client: the "sends outside" governance flag turns Yes and needs the compliance owner's approval under DC-14. |
| C | The alert goes to hub administrators at the client, who pass it to UST support. | Nothing leaves on its own, but support is told later and depends on a person at the client. |

**Recommended default**: A.

**Status**: Decided 2026-12-01 by the product owner: option A. The support alert is raised inside the environment that runs the hub, through SYS-011 / CON-13, with the job, run, time and failure category only. The "sends outside" flag stays No. Classification decided with it (D-CLS): run history entries and support alerts are `general`, readable by hub administrators and UST support; `security` is kept for audit-log records only. Follow-up: Q6, Q7.

## Q2. Who may use a job's manual trigger, and where

**Question**: Every job has a manual trigger (SIM-RT-04). Who may use it, and is it accepted in client environments?

**Why it matters**: The manual trigger runs work now with the service identity's permissions. The baseline requires it to exist but does not say who may use it. The same package runs in every environment (SIM-PRN-03), so the trigger exists everywhere; only who may use it can differ. **Source**: SIM-RT-04, SIM-PRN-03 @ Integration Simulation Specification v1.5; BE-09 @ Backend service standard v2.7.0.

| Option | Answer | Implications |
|---|---|---|
| A | Only the scenario engine and tests, in simulation environments. Refused in every client environment. | Smallest exposure. Support cannot rerun a failed job at a client without a new release or a change. |
| B (recommended) | The scenario engine and tests in simulation environments; in a client environment, only a named administrator role, with every use recorded in the run history and the audit log. | Support can rerun work after a fault under the normal admin controls (and privileged access, where it applies). Adds an audited admin action. |
| C | Any caller the background service trusts, in any environment. | Simplest, but anyone who can reach the service can start work as the service identity. Not recommended. |

**Recommended default**: B.

**Status**: Decided 2026-12-01 by the product owner: option B. In simulation environments, the scenario engine and tests; in a client environment, only the named hub administrator role, with every use recorded in the run history and the audit log.

## Q3. Which jobs this feature delivers

**Question**: D18 names calendar matching, reminders, the weekly digest, feeds and loads as background work, and says the service handles scheduled and event-driven work. Does F-012 deliver any of those jobs, or event-driven starts, or only the service, CON-09 and a synthetic test job?

**Why it matters**: It sets the size of this feature and which features own each job. The backlog gives those jobs to other features through their FS sections. **Source**: D18 @ Functional Specification v1.5; `features.yml` entries F-009, F-017, F-018, F-031, F-032, F-042, F-044, F-045.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | F-012 delivers the service (scheduled and manual starts, run history, retries, held-aside items, alerts, the outside-send refusal), CON-09 and its mock, the flows seed, and a synthetic test job to prove them. Each business job, and each event-driven start (for example a meeting-ended notification), is added by the feature that owns it: F-018 calendar matching, F-032 reminders and notifications, F-031 digest, F-044 and F-045 feeds, F-042 loads, F-009 directory changes. | Small, testable feature. Later features add jobs to a service that already enforces the rules. |
| B | As A, plus a general way to start a job from an event, which later features use. | Somewhat larger. Needs a decision now on which event sources exist before their features are specified. |
| C | As B, plus the D18 jobs themselves. | Large. Pulls work from F-018, F-031, F-032, F-042 and F-044/F-045, whose own requirements are not yet specified. |

**Recommended default**: A.

**Status**: Decided 2026-12-01 by the product owner: option A. US1 scenario 7, FR-004 and US3 scenario 1 are reworded to be proved with the synthetic test job only; the D18 scope row is updated.

## Q4. What happens to scheduled times missed while the service is stopped

**Question**: If one or more of a job's scheduled times pass while the background service is stopped (a fault, a restart or maintenance), what happens when it starts again?

**Why it matters**: US2 scenario 6 covers items left unfinished by a stop, but not a run that never started. The answer sets a restart test, a field in the run history and whether a weekly digest or a reminder is late, doubled or skipped. **Source**: NFR-AVL-12, NFR-INT-03 @ Non-Functional Specification v1.5; D18 @ Functional Specification v1.5. The baseline does not state a rule.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The job runs once as soon as the service is ready, however many times were missed. The run history shows it was started by its schedule, late, with the first missed time and how many were missed. | Nothing is skipped and nothing runs over and over. Late work can be seen and measured. One rule for every job. |
| B | The job runs once for each missed time. | Matches every scheduled time, but after a long stop the same job runs many times in a row. Idempotency (FR-006) keeps the results single, so the extra runs are wasted work. |
| C | Missed times are skipped; the job waits for its next scheduled time. | Simplest, but a weekly job could be a week late with no run recorded for the missed time. |
| D | Each job states which of A, B or C applies to it, with A as the default. | Flexible, but every feature that adds a job has to decide and test it. |

**Recommended default**: A. It loses no work, gives each job one late run and keeps the delay visible in the run history. It adds no data, permission or recipient and is easy to change later.

**Status**: Decided 2026-12-01 by the product owner: option A, confirmed. The `(assumed - pending review)` labels are removed from `spec.md`.

## Q5. How long a held-aside item is kept, and who acts on it

**Question**: An item that still fails after its retries is held aside with its scope and sensitivity (FR-005; BE-17 "dead-letter store"). How long is it kept, and who may send it back for another try or discard it?

**Why it matters**: A held-aside item can hold personal information or restricted content from the original record. UST support has no standing access to business records (FS-ACC-10, NFR-SEC-A03); reaching content needs a time-limited elevation (NFR-SEC-A05). The baseline asks for the item to be kept and an alert raised, but sets neither a keeping period nor who may act. The answer sets the data model, a retention rule and an access rule, so it is material and is **not assumed**. **Source**: NFR-AVL-11 @ Non-Functional Specification v1.5; BE-17 @ Backend service standard v2.7.0; FS-ACC-10 @ Functional Specification v1.5; NFR-SEC-A03, NFR-SEC-A05 @ Non-Functional Specification v1.5; DC-01 @ Data classification and privacy standard v2.4.0.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The item is kept until a permitted person sends it back for another try or discards it with a recorded reason. It is never deleted on its own while it is held; its keeping period is the retention rule of the record it came from. Support works from its reference and failure category; reaching its content needs an approved elevation. Who is permitted follows the answer to Q2. | Nothing is lost silently. One extra audited admin action. The retention rule is reused, not invented. |
| B | As A, but the job also retries held-aside items on its own at each later run, up to a set number of times, before a person is needed. | Fewer manual steps. Needs a number that the baseline does not give. |
| C | The item is deleted on its own after a set period if nobody acts. | Limits how long data is kept, but a missed alert means the item is lost, which conflicts with "never lose an item" (NFR-AVL-11). Needs a period from the compliance owner. |

**Recommended default**: A.

**Status**: Decided 2026-12-01 by the product owner: option A. The permitted person is the hub administrator role of Q2. Reaching the item's content needs an approved elevation. Recorded in FR-005, US2 scenario 8 and the data table.

## Q6. The data class of the support alert on SYS-011

**Question**: Decision D-CLS makes the support alert class `general`, and decision D-Q1 sends it to the security monitoring tool SYS-011 through CON-13. The integration catalogue lists `data_classes: ["security"]` for SYS-011, and the data classification standard allows a `general` field to a connector target only "if the catalogue allows". How is this put right?

**Why it matters**: Without a fix, CON-13 refuses the alert under FR-008 (a field whose class the target is not approved to receive is not sent), or the alert is sent against the catalogue. The catalogue is human-owned, so the agent cannot change it. **Source**: SYS-011 @ integration catalogue v2.7.0; handling table and DC-03 @ Data classification and privacy standard v2.4.0; NFR-INT-08 @ Non-Functional Specification v1.5.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The catalogue owner adds `general` to the approved data classes of SYS-011, for operational alerts only. | Matches D-Q1 and D-CLS as decided. One catalogue change by a person before G3. |
| B | The alert is sent to SYS-011 as a `security` event; the `general` copy stays in the run history, which hub administrators and UST support read. | No catalogue change. UST support sees the alert in the run history, not in the monitoring tool. |
| C | The alert is raised in the hub's own monitoring of the custom services (NFR-OPS-05), not in SYS-011. | Needs a different catalogue entry and touchpoint; reverses part of D-Q1. |

**Recommended default**: A.

**Owner**: Product owner (with the architect as catalogue owner). **Due**: before G3.

**Status**: Decided 2026-12-01 by the product owner: option A (decision D-Q6). The support alert is `general` and goes to SYS-011. The catalogue owner adds `general` to the approved data classes of SYS-011, for operational alerts only. **Open item OI-01, for a person to make before G3** (the catalogue is human-owned): add `general` to `data_classes` of SYS-011 in `governance/semantics/integration-catalogue.yaml`. The earlier wording that Q6 does not change what F-012 builds is removed: until OI-01 is made, FR-005 sends the alert only to the test double for CON-13.

## Q7. Dependencies on F-004, F-006 and F-008

**Question**: F-012 depends only on F-002 in `features.yml`. The decisions make it use five things other features build: CON-13 and the security monitoring mock (F-008), the audit log for manual-trigger uses, send-backs and discards (BE-21; the backlog names it only under F-008), the hub administrator role check (BE-09; `features.yml` gives role and scope checks to F-006), the approved elevation (CON-14, F-008), and the hub-user list in the identity mock seed `sys-001.json` (F-004, which today holds generic thread items, not a user list). Is a dependency added, or does F-012 test against stand-ins until those features land?

**Why it matters**: It sets the build order and what the F-012 tests can prove. **Source**: `features.yml` entries F-004, F-008, F-012; decisions D-Q1, D-Q2, D-Q5; D20 @ Functional Specification v1.5.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | Add F-004 and F-008 to F-012's `depends_on` in `features.yml`. F-012 is planned after both reach G3. | Tests use the real mocks and seeds. F-012 may start later. |
| B | F-012 tests against stand-ins (a test double for CON-13 and the audit log, a test hub-user list, a test role check and a test elevation), and the full check runs when F-004, F-006 and F-008 land. | F-012 starts now. The stand-ins must be removed later; risk of drift. |

**Recommended default**: A.

**Owner**: Product owner. **Due**: before G3.

**Status**: Decided 2026-12-01 by the product owner: option B, with F-006 included (decision D-Q7). F-012 does not wait for F-004, F-006 or F-008. The stand-ins are named in `spec.md` ("Stand-ins"): a test double for CON-13 and the audit log, a test hub-user list, a test role check and a test elevation. US1 scenario 3, US2 scenarios 2 and 8, US3 scenario 1 and SC-008 are proved here against the stand-in and proved in full when the owning feature lands, with the full check at F-036. A stand-in lives with the tests, never in a deployable package. `features.yml` is not changed.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/spec.md` | F-012 draft, 2026-12-01 | See G2 pack |
| `specs/012-background-service-and-scheduled/review/spec-feedback-1.md` | Feedback 1, 2026-12-01 | `e31b63509f40` |
| `specs/012-background-service-and-scheduled/review/spec-feedback-2.md` | Feedback 2, 2026-12-01 | `76eade0e3470` |
| `governance/decisions/single-approver-waiver.yaml` | WVR-001 | `f1af54610859` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `54fc883f1800` |
| `data/synthetic/seeds/sys-001.json` | F-003 output | `2b21a86d6cbc` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `features.yml` | Draft backlog | `9dd2af7a712e` |

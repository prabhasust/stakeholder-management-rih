# spec gate feedback #1

Decisions by the product owner, who also holds the security lead and compliance owner roles under WVR-001. Record each in spec.md as a decision with owner and date, and remove every NEEDS CLARIFICATION marker.

Q1: option A. The support alert is raised inside the environment that runs the hub, through its own monitoring (SYS-011 / CON-13). It carries the job, run, time and failure category only, never business content. Nothing is sent outside on its own, so the sends-outside flag stays No. Name SYS-011 / CON-13 as a touchpoint.

Classification: a run history entry and a support alert hold operational detail only (job, run, time, outcome, failure category, item reference) and no business content. Class them general. Hub administrators and support may read them. Keep the security class for audit-log records only. Make the data table and the actors table agree.

Q2: option B. In simulation environments the scenario engine and tests may use a manual trigger. In a client environment only a named administrator role may, and every use is recorded in the run history and the audit log.

Q3: option A. F-012 delivers the service, CON-09 and its mock, the flows seed and a synthetic test job. Each business job and each event-driven start is added by the feature that owns it. Reword US1 scenario 7, FR-004 and US3 scenario 1 to match, proved with the synthetic test job only, and update the D18 row.

Q4: option A, confirmed. A job runs once when the service is ready, however many times were missed, and the run history shows it was late.

Q5: option A. A held-aside item is kept until a permitted person sends it back for another try or discards it with a recorded reason. It is never deleted on its own. Its keeping period is the retention rule of the record it came from. The permitted person is the administrator role of Q2. Reaching its content needs an approved elevation.

A-05 (calendar matching in the background service against acting only as the signed-in user): relabel as a conflict between approved sources (D18 against D19, NFR-SEC-A11 and SIM 3.2), owned by the product owner, to be decided before the spec gate of F-018. It does not change F-012.

Review fixes, all to be applied as the independent review describes:
1. Limit US3 scenario 5 and SC-003 to what this feature runs: the flows mock request log, the run history and the refusal records. The full IT-127 check is carried by F-036.
2. The hub-user list a job checks recipients against comes from the identity mock seed. Name it.
3. Apply every item under Worth fixing in reviews/spec-review.md.
4. Regenerate the G2 pack and the requirements checklist so hashes, counts and questions match the current files.

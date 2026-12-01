# spec gate feedback #2

Decisions by the product owner, who also holds the security lead and compliance owner roles under WVR-001. Record each in spec.md as a decision with owner and date.

B1: the identity mock (SYS-001) touchpoint is general-personal, as the catalogue says. The hub-user list and refused recipients never enter the run history or logs. Say so in FR-004 or FR-007.

B2: option (a). A person's identifier is kept only in the audit-log record. The run history entry holds a reference to that audit record and no identifier of a person.

Q6: option A. The support alert is general and goes to SYS-011. The catalogue owner adds general to SYS-011 for operational alerts only; list this as an open item for a person to make before G3. Remove the wording that Q6 does not change what F-012 builds.

Q7: option B, with F-006 included. F-012 does not wait for F-004, F-006 or F-008. Name the stand-ins in the spec: a test double for CON-13 and the audit log, a test hub-user list, a test role check and a test elevation. Say for each affected scenario (US1 scenario 3, US2 scenarios 2 and 8, US3 scenario 1, SC-008) that it is proved here against the stand-in and proved in full when the owning feature lands, with the full check run at F-036. A stand-in lives with the tests, never in a deployable package.

A-09: confirmed as a decision. The UST internal environment of the pilot counts as a simulation environment, so the scenario engine and tests may use manual triggers there. The client-environment rule is proved under the test configuration of SC-008.

Apply the other two items under Worth fixing in reviews/spec-review.md: add the hub administrator case to US2 scenario 8 with D-Q5 as its source, and move SC-008 after SC-007.

Regenerate the G2 pack and the requirements checklist so they match the current files.

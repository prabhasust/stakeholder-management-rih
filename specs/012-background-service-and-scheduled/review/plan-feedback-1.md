# plan gate feedback #1

Decisions by the product owner, who also holds the tech lead, security lead and architect roles under WVR-001. Record each in the plan's decisions table with owner and date and make every design file agree.

Blocking finding, caller check and trigger rule: apply all four parts of the fix. (a) With no environment profile the trigger rule is client. (b) main.ts refuses to start when the environment profile is a client environment and the verifier is the mock-token one or the rule is simulation. (c) The mock-token verifier moves out of the deployable service into the test stand-ins, and main.ts takes the verifier as a required argument. (d) Add the threat row and a security test with a pass and a fail criterion, a TS id and a line in the requirement map.

DEC-F012-01, limit values: no approved source gives the SYS-007 request limit or the CON-09 time limit, and none is invented. They are settings. Tests use the test-only limits fixture, with the time limit below the mock's 10-second slow delay. The real values stay open with the catalogue owner until sandbox mode, and SC-005 is proved in sandbox by a person.

DEC-F012-03, the copied Power Automate interface: accepted as the mock's proposed shape for simulated mode. A person confirms it against the vendor's documentation before sandbox mode; list that as an open item carried to F-036.

DEC-F012-04, pack version: an additive minor version. Every existing seed is re-derived from the new pack in the same change, with an acceptance check that every mock still starts. Note in the plan that other features in flight also extend the generator, so the seeds are regenerated again after rebasing onto the base branch.

DEC-F012-05: option (b). The run history holds a fixed reason category; free text is kept only in the audit record. Change spec.md to match (US2 scenario 8, FR-004, SC-008), list the change in checklists/spec-changes.md, and update the contract and threat-model P-05. The spec is re-approved at this gate.

Security test command: npm test -- tests/security is confirmed as this feature's security tests. The repository's security scan command stays as F-001 set it.

Review fixes: apply every item under Worth fixing in reviews/plan-review.md. In particular: mark P5 and P20 Open, not Pass; the connector follows a nextLink only when its origin equals the configured base address; TS-09 reads data classes from a fixture catalogue with one case with general and one without; name where the last scheduled time is read; name the allowed callers in each 403; the alert sink dedupes on alertId. Make running the contract check the first task.

Regenerate the G3 pack so hashes and counts match the current files.

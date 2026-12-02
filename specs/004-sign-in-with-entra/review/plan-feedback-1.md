# plan gate feedback #1

Decisions by the product owner, who also holds the tech lead, security lead and architect roles under WVR-001. Record each in the plan's Decisions for G3 table with owner and date, tick the checklist item it settles, and make every design file agree. Where a decision changes the spec, change spec.md as a G2 change and list it in checklists/spec-changes.md; the spec is re-approved at this gate.

CHK001: option C. CON-01 uses one read-only application permission, Directory.Read.All, as FR-012 says. The plan, ADR-003, the connector specification and the mock follow it, and the mock's read role is named for it. Record the narrower pair (User.Read.All and GroupMember.Read.All) as a change to make before any client deployment.

CHK002: option A. Reword FR-017 and Story 4 scenario 4: F-004 proves the request identifier in two segments, and the full chain from the web app to a mock is carried to F-005.

CHK003: option A. Reword FR-014 and Story 3 scenario 6 to the F-002 meaning: the circuit opens after a call fails all its retries and stays open for the period.

CHK005: option A. The review is an approval record under governance/approvals/004-sign-in-with-entra/. The generation log holds its path and hash, never a name. Add the control that enforces before used: the seed loader refuses a seed whose review record is missing or pending, outside the generator's own tests.

CHK012: option A. Drop User.Read from the scopes requested; change FR-012 and O-01.

CHK013: option A. A guest account is refused as not allowed, even when it holds a hub group. Add the requirement, the refusal reason, a threat-model row and a refusal test.

CHK015: option A, idle time-out. CHK016: option A; record the copied-token risk as residual risk. CHK017: option A. CHK020: option A; reword FR-011 so the identity service's sign-in log is the record, and the mock's request log in simulated mode. CHK022: option A. CHK025: option B. CHK026: option A. CHK042: option B until DG-10 is decided, recorded as a known limit.

CHK043: option B. The four terms are defined in the spec for now; the glossary owner adds them before G5. List it as an open item.

CHK044: options B and C. The invented name list is due before G4, and the tasks for FR-024 to FR-033 are ordered last so the rest of the feature is not blocked.

Package versions: pinning at install with exact versions is accepted, and the lock file is reviewed at G5. Name each new package and its licence in the plan.

Review fixes, all to be applied as the independent review describes:
1. Move the mode guard before signature verification. It reads only the unverified key id prefix and the unverified simulated claim, and it only ever refuses. Update the outcome order, the refusal table and T-05.
2. Add overrides to TestTokenRequest so a token with no scope and a token with no groups claim can be issued, and reference them in R-09 and the test strategy.
3. The environment profile schema refuses simulated mode in a client environment, applies the loopback refusal to every address field, and has the backend rate-limit setting.
4. Group display names and job titles in the directory configuration are derived mechanically from the baseline text (SIM 6.2 personas, SYN 5.3 roles); none is written by the agent.
5. Apply every other item under Worth fixing in reviews/plan-review.md.
6. Regenerate the G3 pack and the checklists so hashes and counts match the current files.

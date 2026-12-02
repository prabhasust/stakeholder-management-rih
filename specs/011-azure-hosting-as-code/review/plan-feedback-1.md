# plan gate feedback #1

Decisions by the product owner, who also holds the tech lead, architect, security lead, compliance owner and cost owner roles under WVR-001. Record each in the plan's decisions table with owner and date, tick the checklist item it settles, and make every design file agree. Where a decision changes the spec, change spec.md, list it in checklists/spec-changes.md, and cite the current spec hash everywhere; the spec is re-approved at this gate.

CHK027: option A. A deploying identity is a service principal, never a person. FR-018 reads: no group or person has standing write access. State why the conditioned role-assignment role is needed and what its condition limits it to. Add the decision to the plan table and the threat model.

CHK028: option A. Reword FR-014, SC-005 and Story 3 scenario 6 to every resource that can carry a tag, list the exempt types in the plan, and make TS-36 test that list. List a note to the standard's owner for AZ-15 and FO-12 as an open item.

CHK033, PD-02 and PD-03: option A. Private DNS zones with location global are accepted (they hold names only). Azure Monitor ingestion over its public endpoint with Entra ID sign-in is accepted in both postures. Record both in FR-006 and FR-013.

CHK040 and PD-01: no price is invented. G3 is decided on quantities. The cost owner supplies unit prices before the deployment feature reaches its plan gate, and nothing is deployed before then.

PD-04: accepted. PD-05 and CHK002: 90 days in the UST profile; a setting with no default in a client profile. PD-06: accepted as proposed. PD-07: the security scan is gitleaks with the repository's .gitleaks.toml; the version is pinned at install and recorded at G5.

CHK001: option A, two passes; add the flow to the plan and name the certificate's renewal owner as the platform owner. CHK003: option B. CHK004: options A and B. CHK006: option C, recorded against N16. CHK007: option A. CHK008: option B. CHK010: options A and B. CHK013: option A. CHK014: option B. CHK016: option A. CHK020: option A. CHK021 and CHK041: option B, with F-008 told the hosting gives only the workspace. CHK024: option B. CHK030: option A. CHK034: option A. CHK038: option A. CHK039: option B. CHK044: option A. CHK046: option A. CHK048: option A.

CHK037: the approval tooling or a person fills the status lines; no action by the agent.

CHK047: the new profile fields are general configuration. A placed profile holds named references only, so it may be kept in the repository. REG-005 does not apply to the UST internal environment of the pilot, which holds synthetic data only; whether it applies to a client deployment is confirmed with the client before release.

List for the product owner at the next replanning: the deployment feature, the mock package items (image definition, health endpoint, vault read), and the tenant-side access set-up.

Review fixes: apply every item under Worth fixing in reviews/plan-review.md. In particular: settle in research how the entry point reaches the internal backends and correct the DNS zone and private endpoint counts by kind; align FR-026, D-10 and Story 3 scenario 12 with the references file; add CHK001, CHK003 and CHK010 to the pack as named decisions.

Regenerate the G3 pack and the checklists so hashes, counts and the list of open items match the current files.

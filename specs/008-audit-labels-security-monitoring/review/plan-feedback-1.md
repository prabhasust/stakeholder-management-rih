# plan gate feedback #1

Decisions by the product owner, who also holds the tech lead, architect, security lead and compliance owner roles under WVR-001. Record each in the plan's decisions table with owner and date, tick the checklist item it settles, and make every design file agree. Where a decision changes the spec, change spec.md, list it in checklists/spec-changes.md, and cite the current spec hash everywhere; the spec is re-approved at this gate.

CHK003: option 2. The hub's own clock decides. The tool's timestamp is kept as evidence only.
CHK004: option 1. A yes from the check also returns the role's scopes and levels; F-009 enforces them, and this feature tests the returned value. Change FR-001.
CHK005: option 1. The hub also reads refused approval attempts through CON-14 and sends them to the monitoring tool. It is not in SIM 5.3: add it to change-requests.md as a CON-14 change, mark the requirement Proposed until the baseline is changed, and design the mock operation and the test.
CHK006: option 1. Accepted; state the maximum effective window once, in FR-004.
CHK018: option 1. CHK028 and OD-2: option 2; change the touchpoints row to before code that requests the permission (G4). CHK030: option 1, confirmed as the compliance owner's decision under DC-02. CHK032: option 1, confirmed.
CHK026 and CHK027: listed for the product owner at the next replanning. CHK031: the nine terms are accepted; the glossary is human-owned, so list the change as an open item before G5.

Record store design (blocking finding 2): the elevation request table is append-only. A request is written once; each later step (approval, refusal, lapse, end) is a new appended record, and the current outcome is derived from them. No audit record is ever updated. The security-event outbox is working state, not an audit record, and may be updated; say so and keep it out of the append-only tests. Bring ADR-001, the data model, the port, architecture S-1 and the tests into line.

OD-1: F-008 depends on F-005. The Dataverse adapter tasks are ordered last and start after F-005 is merged; an in-memory adapter behind the port serves simulated mode until then. List the features.yml change for the next replanning.
OD-3: each Graph path, version, permission and metering fact stays marked Confirm in ADR-003. A person confirms them against the vendor's documentation before G4; this is a condition of G4, not of G3. Say so in the plan and the pack.
OD-4: listed as an open item for a person: install the contract checker and add an override for copied vendor interfaces, before the first task that runs the contract check.
OD-5: the feature branch takes the base branch before implement; keep it a stop condition for implement.

Refusal events for the ring-fence probe (needed by F-043): an access.denied event carries the door and the request identifier in its detail field, using the same detail grammar as the alert rules. Do not add a field to the SIM 5.2 format. Add it to FR-010 and a test.

Review fixes: apply every item under Blocking and Worth fixing in reviews/plan-review.md that the decisions above do not already settle. In particular: missing_reason and missing_minutes are removed from the recorded refusal codes; the contract declares 413 and 400 where the tests expect them; F-004 is named as a dependency for mounting the routes; G5 relies on the pipeline's secret scan, listed as a condition in the pack; the threat model notes that P-10 is not in SIM 5.3 and needs the client's confirmation before live.

Regenerate the G3 pack section 9 and the checklists from the current files, with the spec-changes list and the re-approval item.

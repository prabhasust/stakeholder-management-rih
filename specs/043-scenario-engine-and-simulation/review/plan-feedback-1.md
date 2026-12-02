# plan gate feedback #1

Decisions by the product owner, who also holds the tech lead, test lead, security lead and architect roles under WVR-001. Record each in the plan's decisions table with owner and date, tick the checklist item it settles, and make every design file agree. Where a decision changes the spec, change spec.md, list it in checklists/spec-changes.md, and cite the current spec hash everywhere; the spec is re-approved at this gate.

CHK001 and CHK015, what counts as refused: not option A. A restricted record is refused as not found (data classification standard: not findable by any route), and a mock must copy the real interface, so a door is not required to answer 403. Rule: the probe asks for one known item by its identifier. A reply of 403, or of 404 or an empty result, that carries no content of the item counts as refused only when the matching access.denied event is in the security monitoring mock. The same reply with no matching event is a fail. 401 means the probe's credential is broken: not tested. An error, a timeout or a fault in force is not tested. Write this into FR-023, FR-024, PD-15 and the classifier design, and into the intake each door feature receives.

CHK003: option A, PD-06 option A. Reword P-01 and FR-032.
CHK004: option B. The proxy fault is keyed by run, selected by a run header. FR-015 stands unchanged.
CHK014: option A. The webhook door is checked for refusal and no change only, with no event match, and the report says so. Amend FR-024.
CHK018: option A. Week offsets on closes_at and new_at only. Weekend steps play at their time, outside the compressed window.
CHK027: option A. Add the sentence to FR-011 and an acceptance scenario.
CHK016: option A. CHK017: option B. CHK020: option A. CHK026: option A. CHK028: option A. CHK029: option A. CHK030: option A. CHK031: option A. CHK033: option A. CHK040: option A.

PD-01: option B; reword Story 5 scenario 1 to reports the time taken. PD-02: option A, a Monday-to-Sunday week of T, with steps before T played at once in fast timing mode. PD-03: as proposed, stated as a rate. PD-04, PD-05, PD-07, PD-10 (with the fault keyed by run), PD-13, PD-14: accepted. PD-08: option A. PD-11: option A. PD-09 and PD-12: approved; raise each as the G3 change request the standards require, and name the js-yaml licence.

CHK037: the scenario is not-checked until the catalogue owner settles S1, before F-017 reaches G3. CHK038: the product owner names the owner of sandbox play before F-036 reaches G3. CHK009: the approval tooling fills the status lines; no action here. CHK011: the retail-side glossary terms are accepted; the glossary is human-owned, so list the change as an open item for a person to make before G5.

Review fixes: apply every item under Blocking and Worth fixing in reviews/plan-review.md that the decisions above do not already settle. In particular: tie the status of P7 to the probe decisions; one count for doors and attempts in every file; cite the current spec hash in every Sources table.

Regenerate the G3 pack and the checklists so hashes, counts and the list of open items match the current files, with the spec-changes list and the re-approval item.

# spec gate feedback #2

Spec feedback 1 (coordinator agent, acting for the product owner under the overnight delegation of 4 December 2026). This is the written decision for Q1 to Q5, OI-02 and every finding in reviews/spec-review.md. Revise spec.md so that no [NEEDS CLARIFICATION] marker and no "assumed - pending review" line is left. This is the only spec reject: apply everything below in this round. Every choice below keeps or strengthens a control; none adds a data class, credential, service identity, scope or cost. The product owner may widen it later by change request.

Blocking findings:
1. Q2 (scope of public items): the reviewer's option (a) with Network as the single scope. Each directory entry, policy item and consultation carries ONE scope, Network, as the existing sys-013 fault fixtures do (FS-ACC-03: each record belongs to one ring-fence scope). Remove "every placeholder scope". Sensitivity General; the Network scope's data steward is the responsible person; read only by the reading connector's service identity, every other caller refused. Reason Retail-facing consumers need no access: only the service identity reads the mocks. Submissions keep the lodger's scope. Update Q2, FR-023, FR-025, the Q2 row of the assumptions table and the "Data steward" row. Whether a seed item's scope carries to a hub record is for F-044 and F-045 to decide when they create one; say so.
2. Q1 / OI-02 (which connector reads consultations): decided as option A. CON-15 reads all three SIM 5.4 feeds, consultations included; CON-16 reads the receipt, status and the consultation the submission answers. This is a recorded decision, not an implied one. The portal mock gets no consultations interface (SIM 5.5 is used as written). Record an open item for the product owner and catalogue owner: the SYS-023 `purpose` text ("Reads consultations and submissions") and the F-045 description ("Uses the consultation portal connector (CON-16)") are human-owned and conflict with this decision; they update them by change request. Until then F-045 plans against CON-15 for consultations. Show both source texts with their IDs in the item. Mark the CON-16 coverage row Partial with this item as the reason.

Worth fixing, decided:
3. FR-007: reword to "Each connector MUST NOT have an operation that writes...".
4. Q3 / FR-010 receipt identifier: state the basis plainly: not published; classed `public` for sending only because it is the portal's own identifier, sent back to the portal that issued it. Add it as an explicit point for the compliance owner at G2 and an open item for the Catalogue owner (list `general` for SYS-023 if they prefer). Meanwhile send nothing else.
5. FR-024 B4 consultation: opening offset is T minus 8 months (SYN section 6 beat B4), closing at T+21 days (SYN 12.1 row 14). State both. It also appears in the policy-items feed from its opening date.
6. Consultation paper form: a PDF (SYN content type 12). The read returns the paper's reference (link and its metadata), not the file body. Label it Proposal, owner product owner. Keep the two forms matching (SYN-PRN-09).
7. Policy item: say it is a new kind added to the pack from SIM 5.4 (not a SYN content type), and its answer-key record is written before the item (SYN-KEY-01), so SYN-SEED-05 holds.
8. Submission statuses: list as Proposal, owner product owner: received, under review, closed. The late-lodging edge case and the "two statuses" seed minimum use these.
9. Scope coverage rows: add SIM-PRN-13 to FR-022's src, and SYN-CHK-18 and SYN-PRN-10 to FR-024's src.
10. FR-022, SC-005, US4-1: keep the five-minute start-up but note SIM-MCK-14 is marked [Proposed].
11. Content type 13 row: do not say F-024 carries it. List submission drafts and review comments as an open item for the product owner (roadmap), as with OI-01.
12. Q4: the recommended default A stands. Q5: the recommended default A stands; no AI writes any content, no waiver asked. Q3 other points stand. OI-01 stays a roadmap item for the product owner.

Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.

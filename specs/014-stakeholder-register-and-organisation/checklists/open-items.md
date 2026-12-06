# Open items — F-014 (plan stage)

**Needs input.** Every checklist item in `requirements.md` is ticked. The items below are not checklist failures:
they are decisions that belong to a named person and are not marked as satisfied anywhere. The full list of
decisions and open items, with every owner and gate, is `plan.md` "Decisions and waivers"; this file gives the
options and a recommendation for the three raised by plan feedback 1, as plan feedback 2 left them.

## OI-F014-08 — Change history class against FR-021, FR-012 and Story 3 sc. 9 (G02 source conflict)

- **Sources in conflict**: `governance/standards/data-classification-privacy-standard.md` v2.4.0, "Handling by class":
  `security` is "Shown in UI: Compliance reviewers". F-005 classes the store's change history `security`. Spec FR-021
  ("its change history MUST keep the earlier name and the date"), FR-012 ("ended assignments MUST stay visible on the
  record as history") and Story 3 sc. 9 ask that users who may open the record see history.
- **Options**:
  - (a) The register's history view projects business fields (owner names, earlier name, dates) at their own
    classes (`general-personal`, `public`); the raw audit stays `security`.
  - (b) The raw history is the SRIH Compliance Reviewer's only; FR-021 and FR-012 are met from the assignments table
    and a stored earlier name (`earlierName`, `nameChangedOn`). **Applied** (DEC-F014-13, plan feedback 1).
- **Plan feedback 2 item 1**: F-014 now has **no** history door (the door, `HistoryEntry`, `HistoryPage`, sequence
  S6, CR-F014-06 part B and `history_not_allowed` are removed). FR-012's and FR-025's "audited" is proved by the CON-08
  history-values contract test (TS-15, TS-25, TS-28). FR-021, FR-012 and Story 3 sc. 9 stay met under (b).
- **Plan feedback 3**: (b) is now enforced by design: the values are filled only for a separate audit call context
  that no user route is given (CR-F014-01 part B, mock rule RS-19); a user's history read gets action, user and time
  only (TS-44). The feature named here also designs the audit identity and its Dataverse privilege; until then an
  audit-context read outside simulated mode answers `unavailable`.
- **Recommendation**: keep (b): it needs no reading of the standard beyond its text, and it meets the requirements'
  outcomes. Choosing (a) later is a change request.
- **Also to name**: the feature that builds the compliance reviewer's history read. That feature designs the read
  with F-006, including whether scope and clearance apply to it, whether it may carry record content (F-006 D5,
  Story 1 sc. 11, Story 4) and its export rule. Recommendation: the feature that builds the compliance reviewer's
  screens; the compliance owner names it.
- **Owner and gate**: compliance owner; no gate is blocked by it while (b) stands.

## OI-F014-09 — Duplicate-check timing residual (threat T-04)

- **Options**: (1) accept the residual without padding, because the store trims hidden rows before returning and the
  backend does no extra work per hidden row (the agent's earlier proposal, DEC-F014-08); (2) pad the door to a fixed
  minimum reply time; (3) add random delay.
- **Recommendation**: (1), with TS-12's check that no extra store call is made when only a hidden match exists.
  (2) is the fallback if the security lead does not accept (1).
- **Owner and gate**: security lead; before G5. Not accepted by plan feedback 1.

## OI-F014-10 — D14 confirmation of FR-020 and the duplicate warning

- **What is asked**: the compliance owner and the security lead confirm that the hidden-level rule and the duplicate
  warning, as corrected in `ring-fencing-residency.md` (point 2: ids sent in a request; point 5: one fallback, now
  covering every door that calls the hierarchy queries), reveal nothing under FS-ACC-03 and FS-ACC-04.
- **Options**: confirm; confirm with conditions; refuse (the plan then changes before tasks).
- **Recommendation**: confirm, with OI-F014-09 decided separately.
- **Owner and gate**: compliance owner and security lead; **due at G3**. Decided by plan feedback 2 item 2: FR-020
  stays as written, and those two owners record the D14 confirmation in the G3 approval record (option (a) of the
  plan review). No agent rework. The earlier reading that plan feedback 1 item 16 moved it to G5 is withdrawn.

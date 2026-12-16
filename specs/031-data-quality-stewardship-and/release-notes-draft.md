# Release notes (draft) — F-031 Data quality, stewardship and weekly digest

**Needs input.** Drafted by the agent (T130) for the product owner. Not approved. Read against `spec.md`. Synthetic pack 2.31.0.

## What a user sees

- **Every external person, organisation, issue and position can have a named steward** (FR-001, FR-002). A record page shows who looks after it,
  its next review date and whether the review is due, and a data steward or S&E lead can assign a steward from a short list of eligible hub users.
- **Review dates and one-action recertify** (FR-004 to FR-006). A new external person or organisation gets a review date six months out; a
  data steward recertifies a record with one button and the next review date moves on.
- **Stale records are flagged in words** (FR-007, FR-008): no contact in the last 60 days, a draft-only history, a person who has left.
- **A Data quality page** for stewards and S&E leads (FR-010 to FR-014): five lists (Reviews due, Stale, Unverified, No steward, Leaver
  handover), four measures (complete records, records reviewed on time, records with a steward, unverified records), and the view choice
  "My records" or "All I may open".
- **A weekly digest page** for every user with a business role (FR-017, FR-018): what changed, what is overdue, what is next, and for the S&E lead
  the new interactions by role. It is built when the user opens it, from what that user may open.
- **A "Weekly digest" card on the profile page** (FR-021): choose Teams or email and the day. It is saved for that user only.
- A confirmed interaction now carries the date it was confirmed (FR-006 digest input, CR-F031-06).

## What the system does behind the screens

- Every list, count, measure and digest item is worked out as the signed-in user, so a record outside a user's ring fence is not shown,
  counted or hinted at (FR-024). The hub administrator sees none of the data quality pages.
- Each door call writes one log line with the request id and no content (NFR-SEC-L01).
- No AI is used anywhere in this feature (FR-023).

## What is NOT in this release (read before approving)

- **No digest notices are sent.** The weekly notice job, its outbox and the settings read it needs are not built: decision DEC-F031-01 option A.
  **FR-016, FR-020, FR-022, SC-008 and SC-009 are not met.** What would close it: reverse to option B, or approve option A with T132, T133, the P6
  listing and a durable store.
- **A person who moves is not marked Moved** (OI-F031-DEC01): FR-009's mover rule, Story 3 scenario 8 and SC-005 are partial and carried. A person who leaves is
  marked Left and their records appear on Leaver handover.
- **A position's review date at create** is partial (no position create door exists); carried to F-022. Commitments are not in the digest (F-021).
- **Page-load speed** at the Local pack missed the 3 s quick check (summary 4.9 s, list 6.7 s, digest 3.4 s at the 95th percentile of 20 loads);
  see `implementation-notes.md`. The full 95th percentile is the end-to-end speed pass (WVR-PERF-01).
- gitleaks was not run in this session (the command needed approval).

## Change requests built

CR-F031-01 (the no-user settings read) and CR-F031-11 (the notice outbox) are not built (option A). CR-F031-02 (store fields and the digest choice
table), 03 (the `recertify` grant), 04 (record section and status), 05 (pick-up listener), 06 (`confirmedOn`), 07 (settings), 08 (profile card),
09 (probe, surfaces, served contracts) and 10 (pack 2.31.0) are built. ADR-F031-07 (no notice inputs in this build) records option A.

## Items for people (T126; none marked satisfied)

| Item | Owner |
|---|---|
| OI-F031-03 privacy decision (D12; REG-003, REG-004) | compliance owner |
| OI-F031-04 ring-fencing confirmation (D14) | compliance owner; security lead consulted |
| OI-F031-08 graph permission register (no new scope used; does the owner want an edit?) | security lead |
| DEC-F031-01 notice job and the 133-task scope | product owner |
| OI-F031-09 what clears Moved; spec OI-05, OI-06, OI-10 | product owner |
| Baseline change note for FS-DQ-01 | product owner |
| Sandbox checks (TS-02, TS-03, the owner-only rule, `modifiedon`, RS-18) | UST test lead (see `sandbox-handoff.md`) |

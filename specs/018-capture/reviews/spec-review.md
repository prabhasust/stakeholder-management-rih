# Independent review: spec gate

Blocking findings: 1

Pass: 3

Reviewed: `specs/018-capture/spec.md` (`b7c507508356`), `clarifications-pending.md`, `checklists/requirements.md`, `review/spec-feedback-2.md`, `review/impact.md` and `governance/packs/018-capture/G2-pack.md`. All pass 2 findings are fixed. The one blocking finding comes from the new text that fixed N3.

## Blocking

- **R1. A hidden opt-in can come back to life and let the calendar be read again** (`spec.md` FR-006, FR-007, FR-041, P-19, and the edge case "An opt-in record the user can no longer read").
  - An opt-in record takes all the user's team scopes and highest level at creation (FR-041). Losing any one of them hides it.
  - While it is hidden, the hub may not read, change or delete it (FR-041). It still says "on".
  - The user can then opt in again, which makes a second record, and later opt out of that one. FR-007's "discard the read point" cannot reach the hidden records.
  - If the lost access returns (for example after a temporary team move), the old "on" record is readable again, next to the newer "off" one. The spec does not say which wins. A build that treats any readable "on" record as opted in reads the calendar of a user who opted out.
  - The same happens with no second opt-in: matching was off, and it turns on again by itself. The edge case says no calendar is read "until they opt in again".
  - This touches D5, NFR-PRV-03 ("Opt-out shall stop reads at once") and DC-07. No scenario covers access that returns.

  Fix: the restrictive rule, with one scenario (lose a scope, opt out or do nothing, regain it, no calendar read):
  - the newest opt-in decision wins, and an older "on" record never turns matching back on;
  - when a request from a capture user finds no readable opt-in, the hub records "off" under the user's current access, so that this newer record still wins after the access returns.

## Worth fixing

- FR-021, FR-024 and P-19: a file already stored with "label not applied" whose waiting reference becomes unreadable is never labelled. Retries never run out, so support is never alerted, and no user sees it listed. The edge case and P-19 speak only of a file that was never stored. Say this case too, and alert UST support (no content) at the first "label not applied" result, not only when retries run out (FS-ACC-07, F-007 FR-035).
- Key Entities, "Capture item": the new sentence about the four per-user records sits before "After dismissal it keeps only…", so "it" now reads as the waiting attachment reference. Move the new sentence to the end of the bullet.

## Checked and found sound

Pass 2 findings:

| Finding | Result |
|---|---|
| N1 meeting source at confirm | Fixed (FR-016, Story 3 sc. 19, OI-11). FS-INT-05 is Partial. It is in the G2 pack and `impact.md`. F-016's edit form does not send an existing source back, so later edits of such an interaction are not blocked by the source check |
| N2 notes without the column profile | Fixed (FR-025, FR-042, Story 6 sc. 4 and 5) |
| N3 access to the four per-user records | Fixed (FR-041, FR-028, OI-10, Story 3 sc. 16). See R1 for what follows when access is lost and returns |
| Worth fixing: read logging | Fixed (FR-045, Story 3 sc. 18) |
| Worth fixing: scope and level at creation; access lost later | Fixed (Story 3 sc. 17 and 20; known limit) |
| Worth fixing: "already recorded" at confirm | Fixed (FR-020, Story 4 sc. 7) |

- `check_gate.py --baseline` and `--gate G1` pass.
- The four hashes in the G2 pack match the files.
- No `[NEEDS CLARIFICATION]` marker is in `spec.md`.
- The new coverage rows were checked by reading, not by a traceability script.

## Decisions for the approver

The spec has no "(assumed - pending review)" line. These are the coordinator's decisions under DLG-001, and the new proposal.

| Item | Decision | Note |
|---|---|---|
| Q1 | Add-in saves one chosen email or meeting | A meeting save without opt-in needs the security lead (OI-09) |
| Q2 | Reads only on a request from the signed-in app | 30 minutes not met for signed-out users |
| Q3 | Attachments take the user's chosen sensitivity | IT-06 not met |
| Q4 | No AI | F-020 |
| Q5 | References only | A deleted email loses the attachment |
| B3 | "Already recorded" replaces "Add me" | Departs from the baseline until OI-07 is closed |
| N1 | Keep the meeting's reference; "View source" unavailable | FS-INT-05 Partial (OI-11) |
| N2 | "Add notes" refused without the column profile | - |
| N3 | Four per-user records are owner-only | Security lead at G3 (OI-10) |
| P-19 (proposal) | What follows when a user can no longer read their own records | Adds a second exception to "none lost" (NFR-AVL-11). See R1 |

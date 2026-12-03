# Independent review: spec gate

Pass: 2

Blocking findings: 0

Relied on: G0 and G1 gate check passed and `check_gate.py --baseline` passed (observed, this session). G2 not checked, as instructed. The four hashes in the G2 pack match the files (observed).

## Earlier findings (pass 1)
- Blocking, "ten roles": **fixed.** `spec.md` now says nine roles with the exact FS §2.2 names (FR-004, FR-006, FR-026, Story 2, Story 8, SC-002). Board report reader is a persona with no hub role and no row. The `grep` for "ten roles" and "top bar" in `spec.md`, `clarifications-pending.md` and the pack finds nothing. FR-006's row names match FS §2.2 lines 91 to 99.
- SC-006 count: fixed (it says six scenarios).
- "top bar" vs "Header": fixed.
- Answer key for an account with no hub role: fixed (FR-025, Story 8 scenario 1).
- Q1 gap note for the Compliance Reviewer: fixed (FR-006, D5, edge cases).
- G2 pack counts and hashes: fixed; they match the files.

## Blocking
None.

## Worth fixing
- `spec.md` FR-001 vs FR-010 and Story 3 scenario 1: FR-001 puts F-004's sign-in pages outside the shell, but FR-010 and Story 3 require the status strip "in the Header" on them. The sign-in pages have no Header. State that the marker (or a minimal status strip) is also shown on those pages, and where. The intent (marker everywhere) is clear, so this does not change what is built.
- `spec.md` FR-030 and Story 2 scenario 4: the message names "the role <role name>", but several FR-006 rows allow more than one role (for example "Business reader roles", six roles). Say what is named then (the first role in the row, or all of them). Without it the message and its test are ambiguous.
- `spec.md` FR-017 and Edge Cases: the spec names `apps/web/src/shared/design-tokens.css`, `web-settings.ts`, `SignedInHome` and `/api/me`. These are in the product owner's decisions D2, D3 and the token-migration item, so keep them. Do not add more file names.
- `spec.md` FR-028: FS-CAP-08 includes Teams single sign-on. The spec leaves that to F-018 (D4, OI-02). OI-02 is still an open item, so confirm F-018's brief names it before it is relied on.
- `spec.md` FR numbering runs FR-028 to FR-031 before FR-025 to FR-027. This is cosmetic.

## Assumed defaults for the approver (all `(assumed - pending review)`)
| Q | Default | Contradicts a source or weakens a control? |
|---|---|---|
| Q1 | Navigation by role as in FR-006 (nine roles; Compliance Reviewer and Support Admin see Home only) | No. The Compliance Reviewer gap is stated openly. |
| Q2 | Role lens means the user's own hub roles | No |
| Q3 | Neutral placeholder tokens | No |
| Q4 | "Not ready yet" page for allowed items; unbuilt header controls hidden | No |
| Q5 | Privacy notice once per browser; yes/no mark, no personal data | No |

## Checked and found sound
- Navigation groups and items match FS §9.3 (five groups, fifteen items). FR-006 lists all fifteen.
- Baseline numbers are restated and match: 3 s, 95%, 2.5 s, 200 ms, 4.5:1, 3:1, 1200 and 768 px, 200% zoom, 320 px.
- The marker fails safe (shown unless live), cannot be dismissed, prints, and live is tested on the web app alone. This is consistent with SIM-PRN-08, NFR-INT-02, NFR-INT-05 and AGENTS.md. No connector or environment is set to live.
- The refused-page message does not reveal whether a record exists (FS-ACC-04). The shell says access is decided by the backend, not the browser (FS §9.8).
- D1 to D5 and P1 to P3 are applied. Public API change (`/api/me` role names) and the routing library are flagged for an ADR and a G3 change request, not decided.
- No new connector, no AI, nothing sent outside the organisation, no business screen, no customer CRM scope. SYS-001 is named as the touchpoint. Governance flags are answered, and the "yes" rows leave the obligation decision to the compliance owner.
- Test data comes from the generator and the answer key; it is not hand-written and not loaded into the hub (FR-025 to FR-027). Names are screened under manifest decision 5.
- Zero `[NEEDS CLARIFICATION]` markers; open questions are in `clarifications-pending.md` with defaults. Every FR has an acceptance scenario, and the coverage table lists out-of-scope ids with the carrying feature.

Verdict: Ready for human decision.

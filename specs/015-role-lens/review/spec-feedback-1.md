# spec gate feedback #1

Spec gate decision for F-015, coordinator agent under DLG-001, 7 Dec 2026, 23:45. **Not approved yet.** Revise `spec.md` and `clarifications-pending.md` for the items below, then return to this gate. Where the reviewer offered a choice, the choice below is the recommended or the most restrictive one.

## Blocking findings: decisions
- **B4, F-016 order: F-016 merges before F-015 is planned.** This is a hard dependency.
  - Read F-016's spec on branch `sdd/F-016` (with `git show`) and list it in Dependencies and Sources used, with the note that its text may still change before it merges.
  - Say in Dependencies: "F-015's plan starts only after F-016 is merged into the base branch. The coordinator holds this feature at the spec gate until then." `features.yml` is owner-edited and is not changed here; record the extra dependency as **OI-F015-01** for the owner.
  - SC-003 then names F-016's confirm route, not "every confirm route on the base branch".
- **B3 and Q2, ownership: reuse F-016.** Rewrite Q2 as: "F-016 owns the confirm rule (F-016 FR-021), the side and retired-role rule (F-016 FR-015) and the role-per-person form. F-015 adds only what is missing." Name what is missing: the hidden-person case (B7), the AI-suggested marker and its confirm (B5, B6), and the lens itself. Move FR-011 to FR-013 to that shape; do not restate F-016's rules as F-015 requirements, cite them.
  - **Lens and a list's own role filter:** add a requirement. Both apply together (a record shows only if it passes both). A list's own "clear all" clears that list's filters and leaves the lens set; the lens is cleared only from the lens pills ("All contexts"). Name F-016 FR-012 (timeline) and F-023 FR-017 (risk register) as the lists this covers. FR-005's check passes a list that shows the lens pills and its own role filter together.
- **B1, drafts:** a draft's link may have no role; a confirmed record's link may not. Reword FR-011, Story 4 sc. 4 and SC-003 to match F-016's `peopleWithoutRole` (CR-F016-07). Drop the wrong-side draft case in FR-018 item 6 unless it can be seeded; if seeded, say "seed only".
- **B2, FS-DM-02:** cite FS-DM-02. A confirm succeeds only when every link has a role **and** F-016 FR-021's internal and external person conditions hold. Add this to FR-012, Story 4 sc. 2 and SC-003, and add a coverage row.
- **B5, unconfirmed suggestion:** state it as behaviour. The suggestion is held as a pending AI Suggestion log entry; the link has no role until a person confirms or changes it. F-020 creates the entry; in this feature's tests the entry is seeded from the answer key. The log entry records the outcome when the person acts (FS-AIC-03).
- **B6, AI off:** most restrictive. When the AI mode is Off, no suggested role is shown; the user picks the role by hand. Remove the contradicting edge case. FR-015 and SC-004 stand.
- **B7, hidden person:** a confirm with a role missing on a link the owner can no longer open is **refused**, with a message that names and counts nobody hidden (for example "One or more people on this draft need a role or are no longer available to you"). Add the case to FR-018 and FR-019. This closes the open item in F-016's implementation notes; say so.
- **B8, Home pills: not in this feature.** Home has no six-type card with data. Remove the Home pills from FR-004 (b), Story 3 sc. 5 and FR-018 item 8. Record **OI-F015-02**: "The first feature that fills a six-type Home card adds the lens pills to Home and makes its cards obey them (owner, after F-051 merges)." This matches F-023, which registers no Home card (OI-F023-12). Rewrite Q5 on the real state.

## Worth fixing (all accepted)
- Roles seen: quote F-014 FR-016 (drafts excluded). Limit Story 4 sc. 6 to links on confirmed interactions, as the code counts today; record the other types as **OI-F015-03** rather than widening scope.
- List caps: the lens is applied before the 100-per-type cut; when the organisation roll-up is cut at 300 people, the page says the list is incomplete. Reword SC-001 so "0 missing" counts only within the cap.
- Pill layout: two labelled groups ("Internal role", "External role"), each with its own "Any" choice; "All contexts" clears both. Fix Q4's "single-select" wording.
- F-013 framework lists: FR-004 (d), FR-005 and SC-005 include the `/framework/records/{table}` lists for the six types that exist in simulated mode.
- FR-017: add the data class filter test (SIM-MCK-10) and the request identifier test (SIM-MCK-12), or mark the coverage row partial.
- Role split: use SYN-CHK-08's "within 5%" as written (relative). Measure it over links on records created by this feature's seed step only, so no earlier item changes. Drop A-01's fixed count of 33; say it is read at build time.
- NFR-001: cite **WVR-PERF-01** (owner decision 7 Dec 2026, record pending; the owner places it before G5). Long speed runs are deferred to the end-to-end pass.
- Person page: add one on-screen sentence that the lens on a person's page shows records where anyone held the chosen role, and add a pack case for the count difference with the roles line.

## Assumed defaults
- Q1: **A** accepted, without Home (see B8).
- Q3: **B** accepted (no AI in this feature), with B5 and B6 applied.
- Q4: accepted with the pill layout fix.
- A-02 to A-05, P-01, P-02: accepted. P-03 and P-04: as fixed above.

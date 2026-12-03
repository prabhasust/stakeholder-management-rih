# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed the fixes for plan feedback 1 (`review/plan-feedback-1.md`, items 1 to 5) and what they changed. Relied on: G2 record `f8d8e959c8ae` equals the current `spec.md` hash (observed), so G2 is not stale and `spec.md` has not changed since approval. I did not run the G3 check.

## Earlier findings (pass 1)
| Finding | Status |
|---|---|
| Blocking: `tokenOverrides` did not enforce T-08 | **Fixed.** `environment-profile.schema.json` `$defs/tokenOverrides` (lines 218 to 243) gives each of the 14 colour tokens `$ref hexColour` (`^#[0-9A-Fa-f]{6}$`). `font.family` allows only letters, digits, space, comma, apostrophe and hyphen. `font.size.body` is 14 to 16 px, `space.unit` is the constant `8px` and `button.primary.case` is `uppercase`. Undeclared names are refused. T-08 (`threat-model.md` line 30) and `test-strategy.md` line 41 name the schema test `environment-profile-tokens.test.ts`, with the refused values listed and "fails against the old pattern". Values are set with `style.setProperty` (plan line 294). |
| `/api/me` called per page move; 429 and 400 not covered | **Fixed.** The call pattern is the same in `plan.md` "Opening" (lines 266 to 277), `bff-me.openapi.yaml` (lines 19 to 24), `threat-model.md` T-21 (new DoS row) and `test-strategy.md` FR-012. Calls are at sign-in, on focus at most once in 60 s, and once after a 401/403. A 429 or 503 repeats only on **Try again**, after `Retry-After`. Fake-clock counts are listed. |
| Rollback wording differed in `cost-model.md` | **Fixed.** `cost-model.md` line 18 now says no regeneration and no new review, as `plan.md` "Rollback" does. |
| Help link and framing missing from threat model | **Fixed.** T-19 (`frame-ancestors`, Teams hosts only, header test `shell-headers.spec.ts`, host list is DG-15) and T-20 (`rel="noopener noreferrer"`, text only for a placeholder, `Footer.test.tsx` with three cases). |
| Item 5: one role mapping with F-006 | **Fixed.** Roles are keyed by the nine F-006 identifiers in `hubGroupRoles`, `rolesHeldBy`, navigation roles and `/api/me`. FS 2.2 names are display labels. Plan lines 305 to 315 and the schema description (line 27) say F-006 adds optional sibling scope and clearance properties in a minor version, so `groupId` and `roles` do not change. DG-02 is marked decided. |
| Items already marked acceptable (P3/P11/P17, processing location) | Unchanged, as the feedback asked. |

**Pack hashes (observed):** I recomputed nine G3 pack hashes after the fixes: `plan.md`, `research.md`, `data-model.md`, `threat-model.md`, `test-strategy.md`, `cost-model.md`, `bff-me.openapi.yaml`, `environment-profile.schema.json` and `architecture.md`. All match the pack. I did not recompute the others.

## Blocking
None.

## Worth fixing
- **Approver decision, DG-14 (`plan.md` line 396 and "Opening" lines 275 to 279):** `spec.md` line 218 says "the next page move shows Story 6 scenario 1", and FR-012 and NFR-AVL-12 trace to it. The plan now makes no call on a page move, so the message appears at the next `/api/me` call (about a minute after the window regains focus) or when a later call fails. This departs from the approved spec's wording. The plan states it openly, leaves `spec.md` unedited and names DG-14 (product owner, G3). The product owner directed the pattern in feedback item 2, so I do not call it blocking. Approving the gate is what accepts the reading. Reword the spec edge case at its next change.
- **Spec change not yet made:** DG-13 (reorder FR-025 to FR-031) is still open, as in pass 1.
- **`plan.md` "Opening", line 266:** "On page load the web app calls `/api/me` (F-004 behaviour)" comes just before the list of calls. Say whether a full page load counts as sign-in so the fake-clock test has an unambiguous count.
- E04 (NFR) and E14 (cost) were not run, as the G3 pack records. E07 and E12 have little to find (no new package, no connector).

## Assumed defaults and decisions for the approver
No question is marked `(assumed - pending review)`. Decisions DG-01 to DG-15 are open with an owner and a gate. None contradicts an approved source or weakens a control, except that DG-14 reads the spec edge case differently (see above).

| ID | Recommended | Note |
|---|---|---|
| DG-01 | Accept CR-F010-01 | Public API and schema change |
| DG-02 | Decided: accept | Keyed by F-006 role ids, F-006 extends |
| DG-03, DG-04 | Accept | Change seed membership (pack 2.3.0, GEN-004, DG-11) |
| DG-05 to DG-09 | Accept | As in pass 1 |
| DG-10 to DG-12 | Before G5 | Need human-owned files |
| DG-13 | Reorder at checklist | Not yet done |
| DG-14 | Accept the reading | Spec wording departs, see Worth fixing |
| DG-15 | Security lead supplies the Teams host list | Needed for the T-19 test constant |

## Checked and found sound
- Traceability, Constitution Check, contract completeness, server-side authorisation, fail-safe marker, no secret or group id in the browser, no new package, residency and cost, tests first. I checked these in pass 1, and the fixes did not touch them.
- Plan, data model and contract spell the role identifiers the same way (`plan.md` 307, `bff-me.openapi.yaml` 186 to 193, both schemas' enums).
- The new `/api/me` limits do not weaken any control: 401/403 still trigger a confirming call, and a shell that cannot reach the backend shows nothing of the user.
- Human-owned files: no task writes one. The frame-ancestors constant sits in `apps/web/vite.config.ts`, which is not human-owned.

Verdict: no blocking findings; ready for human decision, with DG-14 and DG-15 to confirm.

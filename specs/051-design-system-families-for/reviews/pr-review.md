# Independent review: pr gate

Blocking findings: 1

Pass: 3. Verdict: **Not ready: 1 blocking.** The screen faults are fixed. What is left is the two data records and a test run on pack 2.11.0.

**Gate state first.**
- G2 is **STALE** for `spec.md`: the renumbering, and new wording of FR-061 and FR-064. **FR-061 now says something different, not just the same thing better.** It said the panel reads only the fields it shows. It now says the panel reads the full record, with one access-log entry for each selection. Re-approve it knowing that.
- G4 is **STALE** for `tasks.md`.
- The check reports no other stale gate. The baseline check passes.

Reviewed: `sdd/F-051` at `e9d7829`, plus the uncommitted `G5-pack.md` and `implementation-notes.md`, against `chore/sdd-factory-setup` (`0978795`, no commits missing from the branch).

## Earlier findings

| Pass 2 | State | What I saw |
|---|---|---|
| Blocking 1. Merge open, nothing committed | Fixed | `21db0cb` and `8466606` hold the merge and round 2; the round 3 code is in `e9d7829`. |
| Blocking 2. Not tested at pack 2.11.0 | **Not fixed** | See below. The pack and notes say so honestly. |
| Blocking 3. Page name cut at 1280 px | Fixed | "Stakeholders", "Organisations" and "Framework proving: record" are whole in the retaken pictures. The new check measures rendered width. |
| `G5-pack.md` hashes | Fixed | All hashes in section 1 and "Sources used" that I recomputed match. |
| Home beside the Ask pane | Fixed | One column at 1280 and 1440 px in the pictures. |
| FR-061 and FR-064 wording | Fixed | Worded in `spec.md`. One leftover in `tasks.md`, below. |
| Secret scan | Not fixed | Still not run. The pack says so, as feedback 3 asked. |
| `npm run probe` incomplete | Disclosed | The pack names the 10 tests. Their results are from round 2 at 2.10.0. |
| Waiver records | **Not fixed** | I found no record file for WVR-F051-01 or WVR-PERF-01. The pack says "record pending". T033 stays deferred on that basis. |
| F-050 chip check moved to 1440 px | Fixed | Back at 1280 px, and it now also checks that no column is out of view. |

## Blocking

- `data/synthetic/config/pack.json` and `G5-pack.md` section 4: **the tree you would approve has not passed its tests, and the system does not start on it.** No record for GEN-017 or GEN-009-R7 is in this worktree. The builder reports `npm test` failing at 2.11.0 (89 files, then 90). The browser suite has never run at 2.11.0. The full `npm test` at 2.10.0 was not run after the round 3 changes. Fix: the product owner writes the two records, then run `npm test` and `npm run test:e2e` in full on the committed tree.

## Worth fixing

- `G5-pack.md` and `implementation-notes.md` are changed but not committed. Commit them before approving, so the approval names files that are on the branch. Leave the untracked `test-results/debug-t016.txt` out.
- `register.css` (the `max-width: 1439px` rule) and `design-polish.spec.ts:93`: pairs of chips can no longer wrap from 1280 px, but the check only sees the rows on the seeded user's screen. The pictures show "Current" with "Sensitive". The pair that caused the earlier loosening was "Current" with "Ministerial – restricted", and I found nothing showing it was measured. I infer from the column widths that it fits. The three-mark wrap has no check either. Fix: check at 1280 px with a user cleared to see a Ministerial – restricted row, or with such a row as a fixture.
- `tasks.md:82` still says the panel "reads only the fields it shows", which contradicts FR-061. Reword it before G4 is re-approved.
- History: snapshot `9d80b86` holds the temporary 2.10.0 data. `HEAD` does not (no data file differs from `8466606`). Squash on merge.

## Assumed defaults and decisions for the approver

| Item | Where |
|---|---|
| Three marks on one row wrap below 1440 px | notes, "Cases that do not fit" |
| The search box words end in "…" beside a long page name | same |
| Traceability at `--stage implement` **fails** for 7 ids (BRU-014, FS-COM-03, FS-COM-05, FS-NOT-01, FS-POS-07, FS-RSK-01, FS-SOC-01). I saw the same result. The builder says the spec puts them out of scope. The default stage passes | `G5-pack.md` section 3 |
| 45 tasks, over the cap of 40 | accepted in feedback |
| Greeting hours and first name (Q6); hero button only with its tile (Q7) | spec Clarifications |
| Dark and contrast pictures use Teams token values in the browser page | `side-by-side.md` |
| Count line reads "More than 25"; no column sorting; no period control; bar rows instead of donuts | notes, "Decisions taken by default" |
| Search box promises "people, records and topics" but finds pages and records on screen | same |
| Second-brand check skips the style-guide preview | same |
| D14, REG-004 and glossary items (OI-F051-04, -05, -07) | open items |

## Checked and found sound

- **I ran, at 2.11.0:** lint (token-use 0 findings), type check, and `npm test -- tests/unit/shell apps/web/src/features` (44 files, 386 tests passed). Traceability at the default stage passes. I did not run the build, the full suite or the browser suite.
- **Round 3 code:** three style sheets and three browser specs, matching feedback 3. No behaviour, request, access or text change in the app.
- **New browser checks:** the breadcrumb check would fail on a cut name, and the Home check would fail on the wrong column count. I did not see them run.
- **Pictures looked at:** stakeholder list (light, dark), organisation list, framework record and organisation page, Home, and the Ask pane (1280 and 1440 px). At 1440 px the top bar controls stay on the right.
- **Protected files:** against the base, the only differences under `governance/` are this feature's approvals, packs and stop notes. `AGENTS.md`, `CLAUDE.md`, `prompts/` and `.github/` do not differ.
- **Identity seeds:** hashes match the pack (`ab9720790a71`, `ea9cad343665`) and did not change this round.

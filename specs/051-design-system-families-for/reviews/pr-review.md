# Independent review: pr gate

Blocking findings: 3

Pass: 2. Verdict: **Not ready.** The code fixes are good. What is left is the commit, two data records with a test run, and one fault on screen.

**Gate state first.**
- G2 is **STALE** for `spec.md`. The cause is the renumbering of SC-021 and SC-022 and one coverage row in `1ea213a`; I read that diff and no requirement text changed.
- G4 is **STALE** for `tasks.md` (Phase 3, trace ids, ticks).
- G3 passes. The baseline check passes.
- You re-approve G2 and G4 at this gate.

Reviewed: the working tree of `sdd/F-051` (HEAD `1ea213a`, merge of `0978795` open) against `chore/sdd-factory-setup`.

## Earlier findings

| Pass 1 | State | What I saw |
|---|---|---|
| 1. Branch behind base; Ask pane not themed | **Partly fixed** | The pane is themed, with class and CSS changes only, and no conflict markers show. The merge is not committed (item 1 below). |
| 2. Kind pills could send a refused request | Fixed | `roleSeen` and `status` are dropped and not offered for organisations; a test covers it. |
| 3. Home row item showed its kind by icon only | Fixed | Kind word chip, with a test. |
| 4. KPI strip not in a card | Fixed | Seen in `shell-home-light.png` and `-dark.png`. |
| 5. No "Recent interactions" card | Fixed | Seen in the same pictures, with its empty state. |
| 6. Answer-key cases unused | Fixed | `home-answer-key.test.tsx` and `design-home.spec.ts` read the key, for all six profiles. |

## Blocking

1. **Nothing from this round is committed, and the merge is still open.**
   - Where: the worktree (`MERGE_HEAD` = `0978795`); `implementation-notes.md` "Merge and commits".
   - What is wrong: HEAD holds none of the fixes above. Approving or merging the branch now would take the old code.
   - Fix: commit the staged merge, then this round's work, including the untracked tests and pictures. Leave the untracked `test-results/` files out.

2. **At pack 2.11.0 the system does not start, so the final tree is not tested.**
   - Where: `data/synthetic/config/pack.json`; `directory-changes.json`. No record for GEN-017 or GEN-009-R7 is in this worktree.
   - What is wrong: `npm test` at 2.11.0 had 93 failing files (89 for the missing records, 4 timeouts, as the builder reports). The browser suite has not run at 2.11.0. All system, access and browser evidence is from 2.10.0.
   - Fix: the product owner writes the two records. Then run `npm test` and `npm run test:e2e` once each on the committed tree.

3. **The top bar now cuts off the page name at 1280 px.**
   - Where: `evidence/after/register-stakeholder-list-light.png` and `-dark.png` read "Workspace / Stakeh…"; `register-organisation-list-light.png` reads "Organi…"; `framework-record-light.png` reads "Frame…". Cause: `.breadcrumb` in `shared/theme-components/theme-components.css:197` is the part that shrinks.
   - What is wrong: "Stakeholders" is the first screen the owner accepts, at a common laptop width. FR-064 and SC-022 require the breadcrumb of the target. The notes allow an ellipsis for a long page name only. I infer the new Ask button took the space. `side-by-side.md` marks the top bar "yes". The only breadcrumb test I found reads the text, which stays whole when cut.
   - Fix: let the search box shrink before the breadcrumb. Add a browser check at 1280 px that "Stakeholders" and "Organisations" are not cut. Retake the pictures.

## Worth fixing

**New in this round**
- `G5-pack.md` section 1 gives `tasks.md` as `6b0ce70e1a24`. The file now hashes to `1284b3c4cd4f`. Refresh it before anyone approves against it.
- `ask-pane-light.png` (1280 px, pane open): Home's right column is so narrow that "Upcoming engagement" wraps to one or two words a line. Consider one column on Home while the pane is open.

**Still open from pass 1**
- FR-064 (Reports and Settings) and FR-061 (full record read in the panel) are not yet worded in `spec.md`. Do this before re-approving G2, or it goes stale again.
- `gitleaks detect` was not run.
- `npm run probe` is `incomplete` for the record and assistant doors. The builder reports that 10 system tests cover them, at 2.10.0.
- I found no file for WVR-F051-01 or WVR-PERF-01 in this worktree, although `G4.yaml` and the G5 pack name them. T033 stays deferred on the strength of that waiver.

## Assumed defaults and decisions for the approver

| Item | Where |
|---|---|
| **An F-050 browser check was loosened:** "status chips share one line" is now checked at 1440 px, not 1280, so a long pair stacks at 1280 | `design-polish.spec.ts` |
| Dark and contrast pictures apply the Teams token values to the browser page; no user can reach that state today | `side-by-side.md` |
| No "Reports" or "Settings" at the sidebar foot until such a page exists | pr feedback 5.7 |
| 45 tasks, over the cap of 40 | pr feedback 4 |
| Greeting hours and first name (Q6); hero button only with its tile (Q7) | spec Clarifications |
| The count line reads "More than 25 stakeholders", not a total; no column sorting | notes, "Decisions taken by default" |
| Search box says "Search people, records and topics", but the palette finds only pages and records on screen | same |
| No period control on Home; bar rows replace donuts | same |
| Second-brand check skips the style-guide preview | same |
| D14, REG-004 and glossary items (OI-F051-04, -05, -07) | open items |

## Checked and found sound

- **Tests I ran, at 2.11.0:** 13 files (register, Home, answer key, Ask pane, screen list), 136 passed. Lint passes with token-use 0 findings. Type check passes. `check_traceability.py` passes. I did not run build, the full suite or the browser suite.
- **Identity seeds:** against the base, `sys-001.json` and `sys-001-changes.json` differ only in `packVersion` (2.10.0 to 2.11.0) and GEN-016 to GEN-017 or GEN-009-R6 to R7.
- **Ask pane:** the component changes against the base add class names and style imports only. No text, request or access change. The button is secondary and the send button is the one amber action.
- **Pictures:** 65 in `evidence/after/`, which matches the builder's count. I looked at a sample, including the Ask pane at 1440 and 390 px, Home, both lists, the person page, the framework record, and dark and contrast.
- **Review fixes:** the "Title" column word is back and is hidden for organisation-only lists. A risk grid with no trust facts is dropped. The role information control works and is absent when there are no roles. The framework record has a serif title and its two columns are cards.
- **Protected files:** the G5 pack says the staged approval and F-028 pack files come from the base merge. Against `chore/sdd-factory-setup`, the only `governance/` differences are this feature's approvals, packs and stop notes.

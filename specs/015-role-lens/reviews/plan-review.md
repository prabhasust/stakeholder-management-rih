# Independent review: plan gate

Blocking findings: 0

Pass: 2. **Ready for review.** Follows E02 and E03. Plan files read in the working tree; code read with the base merged (`9c46ed07`). DEC-F015-05 (profiling) is still the compliance owner's to decide at this gate.

## Blocking

None.

## Worth fixing

All five are in text that the pass 1 fixes added or changed. Each can be settled in the tasks stage.

- **W1. `CR-F015-03` A, `architecture.md` §16.4 S6, `plan.md` "Integration decisions", `connector-impact.md`: no route reaches the scope-change action.** S6 shows a web request moving a record, and `connector-impact.md` names "F-006's scope-change route" as the caller. `services/bff/src/api/scope-change-route.ts` refuses every caller with 403 and makes no store call: the scope change moved to F-049 (CR-F006-04). The store rule and TS-27 are still right, because they act on the store. But `review/impact.md` does not tell F-049 that it must keep RS-21, and TS-17 cannot fault-test this operation through a door.
  Fix: say in S6, the integration table and `connector-impact.md` that no route calls the action until F-049. Add F-049 to `review/impact.md`. Test the action at connector level.

- **W2. `research.md` R-06, `CR-F015-02` A, `nfr-verification-plan.md` budgets: reading the whole list costs more than the plan says.**
  - F-006's `searchRecords` reads each hit again, one `readRecord` per hit (`access-reads.ts`). A lens search over 5,000 matches is about 5,000 calls, not 50 pages, so the budget that TS-24 asserts is wrong.
  - The same function drops the store cursor when it drops a hit. The door then stops early, and nothing sets `lensComplete: false`.
  - F-006's reads log every row they return. As written, the access log records up to 5,000 rows as read, with any opinion field asked for, although 25 are shown. R-06 also does not say whether the request writes one log entry or one per page.

  Fix: match on ids and decision facts only, then read the asked fields for the shown page. Log the request as one read (`loggedAsOneRead`). Set `lensComplete: false` when search stops without a cursor. Correct the search budget.

- **W3. `CR-F015-01` F and "Compatibility", `research.md` R-11, `plan.md` and `nfr-verification-plan.md` "Dependency down": a draft with no suggestions.** R-11 fails closed only where the hub needs to know whether a suggestion is shown, and CR-F015-01 says such a draft "behaves exactly as before". The two failure tables now say that a save or confirm of **a draft** answers 503, and W-18 withholds Save on any draft edit.
  Fix: read the pending suggestions first and read the AI settings only when there are some. Say the same in all four places, and add the case to TS-10 or TS-17.

- **W4. `research.md` R-12 "Size", `role-lens-ui.md` W-21, contract `RoleSuggestionList.more`: a cap of 0.** On a draft with 38 or more links, suggestions are never shown, so the draft can be confirmed with them pending. R-12 says so. But if `more` is true there, W-21 tells the owner to "Save, then edit this draft again to see them", which never works. Each save of accepted suggestions raises `K`, so a large draft can reach this state.
  Fix: set `more` false when the cap is 0, or give that case its own words. Add it to TS-09.

- **W5. `checklists/open-items.md` P5, G3 pack §4: Spectral has not run.** Plan feedback 1 asked for the result in the pack. The parse and `$ref` check passed (as the pack reports; I did not re-run it). The lint did not run for lack of permission.
  Fix: a person runs the command in the pack before approving, or accepts that CI runs it on the pull request.

## Pass 1 findings

| Pass 1 | Result |
|---|---|
| B1 suggestion access after a scope change | Fixed: CR-F015-03 A, RS-21, T-17, TS-27, DEC-F015-03 (see W1) |
| B2 other timeline entry kinds | Fixed: `supportsLens`, `kindsFor`, cursor bound to the lens, TS-04 |
| B3 coverage check misses an unmarked list | Fixed: a marker on every served read door; self-test uses an unmarked door |
| B4 large captured draft cannot be saved | Fixed: cap of at most 19. The arithmetic fits 60 writes with 20 topic writes and `K + K0` link writes (see W4) |
| B5 impossible seed case | Fixed: Network `sensitive` person; reader `network-general` (cleared to general in `interaction-plan.json`) |
| Retry after a lost reply; three more refusals; RS-21 write refusals; backend sets `time` | Fixed |
| 30-id reads and `maxPages` 50; no W-08 before the last page | Fixed |
| Order and cursor of filtered lists | Fixed: no id chunks (see W2) |
| Chosen retired role stays | Fixed |
| FR-018 split; choice of existing items | Fixed. The eligible counts are the author's; I did not recount them |
| W-18 leads to "try again" | Fixed (see W3) |
| P5 contract unchecked | Partly fixed (W5) |

## Assumed defaults and decisions the approver confirms

| ID | Default |
|---|---|
| **DEC-F015-05** | **Open.** Not profiling (REG-003, REG-004): the compliance owner must say so |
| R-12 cap | New since pass 1: at most 19 suggestions shown at a time, fewer on a draft with links, 0 from 38 links. It adds a condition to the spec's "shown" without editing `spec.md` (coordinator decision, plan feedback 1) |
| ADR-F015-02 | Lens choice per browser tab, cleared at sign-out |
| R-06, R-11 | 5,000-link ceiling; fail closed when the AI settings cannot be read |
| P-12, data-model §5, W-08, DEC-F015-06 | Count tiles follow the lens; one more placeholder client role; empty words; product owner holds the cost-owner role |

All but the first were confirmed by the coordinator under DLG-001, except the exact cap formula, which the author derived.

## Checked and found sound

- `check_gate.py` passes for G2 and the baseline (run in this session). `spec.md` is unchanged.
- The G3 pack hashes match the files for `spec.md`, `plan.md`, `research.md`, `data-model.md`, both contract files other than the answer-key schema, the ADRs, the CRs, `threat-model.md`, `test-strategy.md`, `nfr-verification-plan.md`, `connector-impact.md`, `ring-fencing-residency.md`, `quickstart.md`, `open-items.md` and `architecture.md`.
- CR-F015-02 part C against the served contracts: I found no read door left out.
- The proving lists exist for `issue` and `commitment` only, so marking `listRecords` and `searchRecords` as `required` does not force the lens onto a list of another type.
- The shared list already returns to page 1 when a cursor is refused.
- Scope and sensitivity cannot change by an ordinary update (RS-13), so the scope-change action is the only path RS-21 has to follow.
- No new package, service, Graph scope, service identity or direct browser call. Mock results are labelled early warning, and the real-store rules wait for the security lead (DEC-F015-02, DEC-F015-03).

Not run: build, tests, lint, type check and scans (the pack reports them; this review is of the plan).

## Sources used

| Path | Version |
|---|---|
| `prompts/independent-review.md` | as in worktree |
| `governance/prompts/reviews/E02-…`, `E03-…` | 2.7.0 |
| `specs/015-role-lens/**`, `governance/packs/015-role-lens/G3-pack.md`, `docs/architecture/architecture.md` §16 | working tree, 8 Dec 2026 |
| `services/bff/`, `mocks/record-store/`, `apps/web/`, `data/synthetic/config/` | worktree at `4ba19787` |

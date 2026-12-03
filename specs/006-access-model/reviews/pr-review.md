# Independent review: pr gate

Pass: 2
Feature: 006-access-model. Reviewed: `sdd/F-006` at `48bece5`, plus the uncommitted working tree (G5/G6 packs, implementation notes, `tasks.md`). The base is `chore/sdd-factory-setup`; the run's merge of it is `b8c547b`, whose second parent is `1c718ac`. Followed `governance/prompts/reviews/E06-code-review.prompt.md` (v2.4.0), `review/pr-feedback-1.md`, and the rules for later passes in `prompts/independent-review.md`.

Blocking findings: 3

## Stale approvals and protected files (listed first)
- **Observed** `check_gate.py --feature 006 --gate G4`: G3 is STALE for these files:
  - `data-model.md`, `plan.md`, `threat-model.md`;
  - `contracts/access-answer-key.schema.json` (packVersion 2.4.0, T035);
  - `contracts/access-bff.openapi.yaml`, `contracts/access-model-port.md`, `contracts/record-store-access.openapi.yaml`.

  These are plan documents that the tasks or pr feedback 1 told the implementer to update. The approver re-approves them at this gate.
- G4 is STALE for `tasks.md`. **Observed** `git diff b8c547b --word-diff=porcelain`: since the merge, `tasks.md` changed only by 35 `[ ]` → `[X]`. Phase 10 was already listed in Pass 1. The approver re-approves G4 here.
- No human-owned file was changed by the run, other than these:
  - the approval records, written by a person;
  - G01 stop notes under `governance/stops/`;
  - one `OI-F006-IMPL-01` row in `governance/open-items.md`, from the earlier stop process.

  **Observed**: no change against both `1c718ac` and `chore/sdd-factory-setup` for `AGENTS.md`, `CLAUDE.md`, `.github/**`, `.claude/**`, `prompts/**`, `policy/**` or `.dependency-cruiser.cjs`.

## Earlier findings (Pass 1)
| # | Finding | Status |
|---|---|---|
| B1 | Build incomplete (48 of 124 open) | **Partly fixed.** 111 `[X]`, 13 `[ ]` (**Observed**, counted). See Blocking 1 |
| B2 | Test suite fails | **Fixed within the allowance.** **Observed** `npm test`: 4,389 tests, 5 failed, 4,369 passed, 11 skipped, 4 todo. The failing files are `records-seed-version`, `records-offline`, `local-start-simulation` and `local-start-f008`; the two failures I read both throw "The seed GEN-009 has no review record yet". pr feedback 1 item D allows exactly these five until a person writes the GEN-009 review record |
| B3 | Type check fails | **Fixed.** **Observed** `npm run type-check` clean |
| B4 | Search writes no log entry | **Fixed.** `access-reads.ts:102-107`: kept hits go through `logReturnedRows` before the reply, one entry per table. Covered by `tests/security/access-search-logging.test.ts` |
| B5 | Repair entry uses `repair=` | **Fixed.** `access-settings-routes.ts:161-166` writes `action=repair_map_group` or `action=repair_restore`. `tests/support/access-log-detail.ts` checks every entry's keys against the §8 list; `access-fail-closed-and-repair.test.ts:123` asserts there is no `repair=` |
| B6 | Failed settings save leaves only an `allowed` entry | **Fixed.** `access-settings-routes.ts:143-146` and `169-172` write a `failed` entry |
| B7 | Other features' contracts changed with no CR | **Partly fixed.** CR-F006-03 is raised and accepted on conditions, but one condition is undecided. See Blocking 2 |
| B8 | No security scan | **Settled by decision.** pr feedback 1 item 8 carries it to G7. T106 maps the threats without it (four rows partial) |
| B9 | No "How to read this change" note | **Fixed.** `implementation-notes.md:7-66` gives the reading order and a table of where each rule lives, and covers the decisions worth a second look |

Worth fixing from Pass 1:

| Item | Status |
|---|---|
| Search count | Fixed: visible hits of the page, labelled ASSUMPTION |
| N+1 search reads | Not fixed (`access-reads.ts:92-93`); ADVISORY |
| Mixed export | Fixed: `;refusal=` (item 9) |
| Create names no id | Fixed: second entry (decision 12) |
| Lost `failed` entry | Fixed: `log_unavailable` diagnostic |
| File and closure size | Fixed: largest access file is 211 lines |
| Background adapter imports BFF | Open, listed as decision 22 |
| P10 gaps | Listed in the notes |
| SC-003 canaries | Partly fixed: 19 of 40 pack canaries are swept, and 21 sit in other systems' seeds that no F-006 route serves |
| Per-task commits | Not fixed: only coordinator checkpoints exist |
| Pack hygiene | Fixed: one current pack |

## Blocking
1. **The build is still not complete. 13 tasks are open, each waiting on a decision only a person can make.** Source: `tasks.md` (T066, T067, T068, T074, T075, T076, T085, T088, T093, T098, T106, T111, T121); `G5-pack.md` section 3 and decisions 6–11. Requirements left only partly built:
   - FR-031 / AM-16: every restore is refused (fail closed) until CR-F006-01 picks a source;
   - FR-013 / FR-014: the Document `moveStatus` part has no contract;
   - FR-012 / FR-032: the impact totals are not in the answer key;
   - FR-026 / SIM-MCK-17: the mock description and version (T098), and the RS-14 id clash with F-008 (CR-F006-02, T121).

   Approving now would merge an FR-031 that the spec promises and the code always refuses, plus an RS-14 id that clashes with F-008's merged mock. These are open decisions, not defects in the code that exists.
   Fix: a person decides items 6, 7, 9, 10 and 11 of `G5-pack.md` section 5. Then one short implement round closes the 13 tasks, or the approver records any task deferred out of F-006 by change request.

2. **CR-F006-03 condition 2 is not met as written, and how to read it is undecided.** `change-requests.md:46` and `implementation-notes.md:791`. The condition reads: "every F-005 and F-048 test passes unchanged; if either condition fails, revert those schema edits".
   - **Observed** `git diff --stat 1c718ac`: eleven F-005 test files differ from the base. For example:
     - `tests/unit/records-seed.test.ts` now expects a hub user id where it expected `SEED-USER-###`;
     - `tests/unit/records-seed-counts.test.ts` rewrites the T-SEED-07 viewer assertion.
   - These edits were planned and approved at the tasks gate (T031 (d), "Planned change to F-005 tests").
   - The notes say correctly that reverting only the schema edits would break the regenerated seeds and FR-019.

   So the approver's own condition, read literally, requires a revert that cannot work. The implementer rightly did not choose (A4 rule 4).
   Fix: the F-005 and F-048 owner states which reading they meant, "unchanged since the tasks gate" or "since F-005 merged" (pack decision 8). The result is recorded in `change-requests.md`.

3. **`services/bff/src/api/access-report-export-route.ts:29-34` and `services/bff/src/server.ts:183-187`: an Idempotency-Key replay skips the access decision.**
   - A repeat within 24 hours gets the kept reply "before any decision". For the access-report export, the kept reply is the CSV page of who saw what.
   - Settings are read on every request so that a removed role takes effect on the next request (IA-12; `takesEffect: "next-request"`). Yet a reviewer whose group mapping or role is removed can replay their key for 24 hours and get the report again, with no decision, no refusal entry and no event.
   - The contract asks only that a repeat "returns the first reply and is not logged twice". It does not ask that the access rule be skipped.

   This weakens the one-rule-for-every-door control (constitution ring-fencing; FR-008, FR-015).
   Fix: before replaying, run the caller's role step against the current settings (for the export, `compliance_reviewer` holds the right to read the log). A refusal is refused and logged as usual. Add a failing test first: export, remove the role mapping, replay the same key, expect 403 and a `refused` entry.

## Worth fixing
- **`services/bff/src/api/idempotent-replies.ts:31-50`: the reply map has no size cap.** Expired replies are dropped only on `replayOf`, and the export map holds whole CSV pages for 24 hours. A busy process grows without bound. ADVISORY: cap the entries, or drop expired ones on `keep` as well.
- **Test isolation:** while `npm test` runs, a test writes `packages/access-model/__probe/probe.ts` and `scripts/access/__probe/probe.ts` into the source tree. **Observed**: `npm run lint` run at the same time failed on both files (`no-explicit-any`), and passed once the tests finished. Write the probe files to a temporary directory.
- **`access-reads.ts:104-107`: search writes one entry per table.** If the second table's entry fails, the first is already written for a reply that is never sent. This leans fail-closed, which is acceptable, but the compliance owner should know it when deciding item 13.
- **`access-scope-change.ts:56`:** after a timeout or a throttled reply, no `failed` entry is written. If the store really did not apply the change, the log lacks a change that was tried (SC-006). The reason is documented (the store may already hold the entry). Pack decision 15 should name this case too.
- **The N+1 search reads and the background adapter's import of BFF modules** are still open (pack decision 22). ADVISORY.
- **SC-003 canaries:** 21 of the 40 pack canaries sit in `sys-002` and `sys-021`, which no F-006 route serves. Whether SC-003's "52" holds for F-006 is for the approver to record. Neither is the result of a leak.
- **No commit per task** (RD-27). The history shows only coordinator checkpoints.

## Assumed defaults for the approver
Spec defaults Q1–Q9 are marked `(assumed - pending review)`. None contradicts an approved source in the code reviewed.

| Q | Default applied | Where the code applies it |
|---|---|---|
| Q1 | Log restricted reads, ring-fenced-scope reads and opened opinion fields | `logReturnedRows`, now including search |
| Q2 | Only an S&E lead changes scope or sensitivity | `decideScopeChange`, `access-scope-change.ts` |
| Q4 | Engager edits and exports only their own | `role-rights.ts`, `exportRows` row by row |
| Q6 | Fail closed on unusable settings | `access-request.ts`; settings routes |
| Q7 | Counts over visible records only | export, list, search (visible hits of the page) |
| Q8 | Log reads are logged | `access-log-query.ts` |
| Q9 | No administrator self-grant | `settings-change.ts` |

## Counts checked against the specification (Observed)
| Item | Specified | Produced |
|---|---|---|
| Pack version | 2.4.0 (FR-023, SC-010) | `"packVersion":"2.4.0"` in `generated/pack.json` |
| Pack canaries | 40 (SC-003) | 40 `canaryId` in `generated/plants.json`; 19 swept through routes |
| Tasks | 124 | 111 done, 13 open |
| Tests | zero failures except the five of item D | 5 failed, exactly those (4,389 run) |

## Checked and found sound
- **Checks (Observed this session):**
  - `npm run build` passes;
  - `npm run type-check` passes;
  - `npm run lint` passes, run after the tests;
  - `check_residency.py` passes (0 region problems);
  - `check_graph_scopes.py` passes;
  - `check_traceability.py --feature 006 --stage implement` fails only on BRU-003 and FS-ACC-06, which other features carry.
- **The Pass 1 fixes:**
  - The search, repair-detail and failed-settings-save fixes are correct.
  - The detail-key allow-list test would fail on a stray `repair=` or `count=`.
- **The partial export** keeps fail-closed behaviour and names `refusal=<receipt>`. A create's second entry is held if it cannot be written (`access-logging-steps.ts:130-139`).
- **The scope change** is decided by AM-07 before the store is called, made as the signed-in user, and its event is keyed on the store's `LogEntryId`. A child or a link gives `bad_data` (`access-scope-change.ts`).
- **The `access-controlled-records.ts` split** meets RD-03 and RD-04. The "How to read this change" note matches the files present.
- **Policy:** no secret, no browser change, no Graph scope, no live connector, and synthetic ids only in the code reviewed.

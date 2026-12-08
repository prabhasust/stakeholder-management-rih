# tasks gate feedback #1

Tasks gate decision for F-023, coordinator agent under DLG-001, 7 Dec 2026, 21:55. **Not approved yet.** Revise `tasks.md` (and `analysis.md` where needed) for the items below, then return to this gate. Each choice below is the least intrusive one; none changes another feature's files.

## Task count
- 91 tasks, against the cap of 40: **accepted**, the same as for F-051. `features.yml` is owner-edited, so no follow-up feature can be split out tonight. Keep the phases so a person can review them in order.

## Blocking findings: decisions
- **B1, Home card:**
  - **No CR-F023-06.** This feature changes no F-051 file: no 5 × 5 Home grid and no change to `home-card-registry.ts` or `design-system.md`.
  - F-051's "open-risks" row takes a 3 × 3 grid with trust facts. That does not fit a configurable matrix without inventing a mapping.
  - So F-023 **does not register a Home card in this feature**. F-051 drops an empty grid, as designed.
  - Remove T005's CR, T056 and T057, or turn them into a note. Record **OI-F023-10**: "Home 'Open risks' card: decide how a configurable matrix shows on F-051's 3 × 3 Home grid (owner, after F-051 merges)."
  - T085 then says five change requests.
- **B2, F-051 not merged:**
  - Settled by the owner's decision of 7 Dec, 21:50 ("Option A"). This feature builds on F-051's **finished branch**.
  - Before approving this gate, the coordinator merges `sdd/F-051` into this branch, once F-051's pr round ends. The base is merged again after F-051 reaches it.
  - Change the header and T002 to: "F-051's branch is merged in by the coordinator before G4. Build against the shared parts in this checkout. If a part differs from what a task names, use the part as it is and note it in implementation-notes.md."
  - Do not stop for "draft" wording in `design-system.md`: the owner accepted that design foundation on 7 Dec.
- **B3, type strip:**
  - Follow the design system the owner accepted (version 2 removed strips): an **icon tile and a "Risk" chip**.
  - Record this as DEC-F023-15: "FR-030, Story 6 scenario 5, UI-01 and TS-28 are met by the design system's type marker (icon tile plus the word Risk), per the owner's acceptance of F-051, 7 Dec 2026."
  - Word T044 and T053, and the TS-28 test, to that.
- **B4, answer key:**
  - Make `register`, `matrix`, `page`, `outcomes` and `events` required in every entry of `contracts/risk-answer-key.schema.json`, each with at least one item where that case uses it.
  - T014 asserts a minimum: every case has the parts its type needs, and none is empty.
  - Show T014 failing first, on a key with an empty part.
- **B5, duplicate fault:** use the project rule. Reads answer 200 with each record once; writes succeed once. Fix T027's expected result to that, as `tests/system/register-read-faults.test.ts` and `register-write-faults.test.ts` do.

## Worth fixing (all accepted; name each in the task text)
- T042 or T065: a browser test puts the form and a dialog under the five fault modes and checks that typed input is kept (TS-25).
- T060 or T064: the clearing note is masked on write replies too (TS-22, T-24).
- T060: others cannot clear. An S&E Lead who is not the owner can escalate and clear. Clearing a risk that is not escalated gives `not_escalated`.
- T033: rating and band are right after create, after changing only likelihood, and after changing only consequence.
- T047: "per matrix configuration", including that a colour-level change recolours that band's cells.
- T074: the grant case: an Engager owner adds and ends a link and a relation.
- T042 and T077: the form offers only active categories, and the picker only active roles.
- Move the link and relation archive cases from T068 to T074.
- T055 and later checks before T076: name the suites to run, not `npm test`.
- T044 and G4-4:
  - Compose what F-051's shared parts allow: `TitleRow` plus the shared sensitivity badge.
  - No trust strip, because the risk contract has no trust facts. No column sorting.
- G4-3: no new "Risk matrix" pattern in `design-system.md`. The matrix is built in this feature from shared parts. Note it as a proposal for the design-system owner.
- T084: list `record-store-f023-history.test.ts` (TS-23) for the sandbox run.
- `analysis.md` M3: add it to T061 only if a test can raise sensitivity. Otherwise note that no F-023 door does.
- WVR-PERF-01: cite as "owner decision 7 Dec 2026, record pending". The owner places it before G5.

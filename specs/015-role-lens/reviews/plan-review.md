# Independent review: plan gate

Blocking findings: 5

Pass: 1. **Not ready for approval as it stands.** Follows E02 and E03. Code was read at `b97e7df`, the base the plan names.

## Blocking

- **B1. `CR-F015-03` part A, `ADR-F015-04`, `data-model.md` §2: RS-21 does not survive a scope or sensitivity change.** RS-21 sets a suggestion's access when the row is created. The existing scope-change action (`mocks/record-store/scope-change.ts` `childrenOf`, `applyMove`; its real counterpart `srih_ChangeScopeAndSensitivity`) treats a suggestion as a child of its target only:
  - A change to the **interaction** overwrites the suggestion with the interaction's scope and level, dropping the person's stricter ones.
  - A change to the **person** does not touch the suggestion, because no suggestion targets a person. A person moved to Retail-facing or raised to restricted stays named in a row that more people can read.

  Either breaks FR-010, FR-014, SC-004 and constitution P7, for reports and AI sources too. No plan document, threat or test mentions scope change.
  Fix: add to CR-F015-03 A that the action (mock and real store) re-sets every suggestion by RS-21, whether its target or its `suggestedPerson` moves. Add a threat, and a test for both directions that creates rows through the store, not from the seed. Put the real action in DEC-F015-03.

- **B2. `CR-F015-01` part A, `research.md` R-03, `contracts/role-lens-ui.md` §4: other timeline entry kinds ignore the lens.** The change is made only inside the interaction kind. `services/bff/src/timeline/entry-kinds.ts` `kindsFor` leaves out a kind only when it cannot apply a chosen *filter*, and the lens travels as `lens`, not as a filter. So with a role chosen, any other registered kind still adds all its entries. That affects the test kind on LS-08 now, and any kind a later feature adds to LS-02 and LS-04. It breaks FR-001. The coverage check cannot catch it, because `getTimeline` is already marked `required`.
  Fix: make lens support part of the entry-kind contract (TB-01). With a lens set, `kindsFor` leaves out a kind that does not declare it. Add `entry-kinds.ts` to the CR and a case to TS-04.

- **B3. `ADR-F015-06`, `research.md` R-13, `role-lens-ui.md` §8, `CR-F015-02` part B: the coverage check cannot find an unmarked list.** It must fail a read door "whose reply holds records of the six types" that has no marker, but nothing says how the test knows what an unmarked reply holds. CR-F015-02 B also says other register reads need no marker. So a new F-021 list door with no marker looks the same as an exempt one. The screen part only looks at pages that call a door already marked `required`, so it misses it too. FR-005 and SC-005 would be met only by the fixtures.
  Fix: require a marker on **every** served read door (with a value such as `no-six-type-records`), and list the markers for all existing read doors, including those of features that no CR names. Any other mechanical rule will do if it is stated. The self-test must use a door with no marker.

- **B4. `research.md` R-12 "Size", `contracts/role-lens-bff.openapi.yaml` `RoleSuggestionList`: a large captured draft can never be saved.** Every shown suggestion must be decided in one save. Each kept one costs a link write and a suggestion write, plus one interaction write. So 30 accepted suggestions need 61 writes, over `MOST_WRITES` 60. The refusal says "Save some of them first", but a partial save is refused with `suggestion_not_decided`. The owner can only reject people they wanted. Nor does anything say what happens when more than 40 suggestions are pending, although the reply and `rejectedSuggestions` are capped at 40.
  Fix: choose one and state it. Either cap the shown suggestions so that a full save always fits in 60 (including kept links and topics), or allow a save to decide only some while confirm still blocks. The second changes FR-011 behaviour and needs a decision.

- **B5. `data-model.md` §5 `RL-CAPTURE-OUTCOME-HIDDEN` (the G2 condition): the seeded case is a state the hub cannot produce.** The owner `network-cleared` is recorded as having accepted a Retail-facing person G. `network-cleared` holds Network only, and the same section uses Retail-facing people as ones that owner may not open (`RL-DRAFT-HIDDEN-ROLELESS`, and person F in `RL-CAPTURE-LINKED-HIDDEN`). A suggestion the owner cannot open is never shown, so it can never be accepted (S2, I-SUG-1). The named reader `network-cleared-2` has exactly the owner's access (`config/interaction-plan.json` `testUserProfiles`), so the case does not show "one user may, another may not".
  Fix: make G a Network person at a level the owner is cleared for and the reader is not, with a reader such as `network-general` or `network-limited`. Update TS-16 and `plan.md` "G2 notes".

## Worth fixing

- `research.md` R-12 steps 1 to 3: **retry after a lost store reply.** If the change set applied but the reply was lost, the retry finds no shown suggestion and answers 400 `suggestion_not_shown` for a save that succeeded. F-016 answers `outcome_unknown` here (`interaction-write-doors.ts`, `sentBefore`). Say that the suggestion checks keep that behaviour, and test it.
- `research.md` R-12 step 3, `CR-F015-01` C: nothing refuses a row whose `suggestion` belongs to a **different person**, the same id on two rows, or an id both kept and rejected. The first would record "accepted" or "edited" for a person who got no link. Refuse all three as `suggestion_not_shown` and add them to T-09 and TS-10.
- `CR-F015-03` A: "required when `field` is `roles`" has no enforcing rule in the mock list, and an empty person falls back to `child-of`, the wider access. RS-21 should refuse such a create. It should also refuse a later change to `suggestedPerson` or `targetRecord`, and a change to an outcome already recorded ("final" in `data-model.md` §2 is enforced nowhere).
- `nfr-verification-plan.md` budgets, `architecture.md` §16.4 S1: links by `artefact` are read **30 ids a call**, not 100 (`register-reads.ts` `SHARED_VALUE_BATCH_SIZE`). The `listLinkedRecords` budgets are understated and TS-24 may fail. R-06 should also say that `listAll` needs `maxPages` 50, because its default stops at 1,000 rows.
- `role-lens-ui.md` §2 and §3: the role-filtered timeline reads at most 3 store pages, so a page can be **empty with more to come** (`interaction-entry-kind.ts` `readUpTo`). W-08 must show only when there is no next page.
- `research.md` R-06, `CR-F015-02` A: "paged by the list's own rules" over id chunks of 100 does not define the sort across chunks or what the cursor holds. State both for `listRecords` and `listRemovedInteractions`.
- `research.md` R-07, `role-lens-ui.md` §2 against spec Edge Cases: a chosen role that is retired and held by no visible link is not offered, so it is dropped. The spec says it stays chosen, marked "Retired", until the user clears it. Keep the chosen role, or record the exception.
- `data-model.md` §5, `research.md` R-14: FR-018 item 1 counts the stakeholder-role links on **all** records this step creates. A record added under DEC-F015-04 with one link in each role makes 24 links, and Owner becomes 16.7%, outside 14.25% to 15.75%. State the split so that it includes such records.
- `data-model.md` §5 "Links added to existing items": FR-018 forbids changing items that earlier tests rely on. Adding links to six confirmed meetings and others changes role counts and timelines. Say how the items are chosen so that earlier answer keys stay true.
- `role-lens-ui.md` §3 W-18 and §5: if suggestions fail to load because the AI settings cannot be read, "add people by hand" leads to a save that answers 503. If only the load failed, the save is refused naming people who have no row. The words and action should lead to "try again".
- `research.md` R-12 step 5, TS-10: `time` is called "the store's now", but it is a writable column that no store rule sets. Say the backend sets it, or add the rule.
- `plan.md` P5: the OpenAPI file has not been parsed and `setup-plan.sh` did not run (G3 pack §4). TS-01 covers the first. The approver is approving an unchecked contract.

## Assumed defaults and decisions the approver confirms

| ID | Default |
|---|---|
| ADR-F015-02 | Lens choice per browser tab, kept on reload, cleared at sign-out |
| R-06 | At most 5,000 visible links per chosen role, then "may not show every record" |
| R-11 | Fail closed (503) when the AI settings cannot be read |
| P-12 | Count tiles follow the lens |
| data-model §5 | One more placeholder client role, under WVR-002 |
| W-08 | Empty-state wording |
| DEC-F015-05 | Not profiling (REG-003, REG-004): the compliance owner must say so at this gate |
| DEC-F015-06 | Product owner holds the cost-owner role |

None of these contradicts an approved source. DEC-F015-01 (bring the base into `sdd/F-015` before tasks) is still to be done.

## Checked and found sound

- `check_gate.py` passes for G2 and the baseline. `spec.md` was not changed after G2. The G3 pack hashes for `plan.md`, `data-model.md`, `threat-model.md`, `test-strategy.md`, `connector-impact.md` and `architecture.md` match the files.
- FR-001 to FR-022, NFR-001 to NFR-003 and SC-001 to SC-009 each map to a design element and a test (subject to B2 to B5).
- Constitution check covers all 21 principles with a control or a stated "none in catalogue". Open items are not marked as passed.
- No new package, service, connector, Graph scope, service identity or direct browser call. Every store call runs as the signed-in user. Processing stays in the existing local components.
- Cost (zero new cash cost, with reasons), rollback and the text sequences with failure paths are present.
- The base behaviour the plan relies on is as it describes: the hidden-links refusal and its sentence, the role filter over visible links on the timeline, the 100 and 300 cuts, and "both scopes" needing clearance in both (so RS-21 as written hides a row correctly at creation).
- `WVR-PERF-01` is recorded on the base.
- Mock results are labelled early warning throughout, and the real-store rules are held for the security lead (DEC-F015-02, DEC-F015-03).

## Sources used

| Path | Version |
|---|---|
| `prompts/independent-review.md`, `prompts/author-self-check.md` | as in worktree |
| `governance/prompts/reviews/E02-…`, `E03-…` | 2.7.0 |
| `specs/015-role-lens/**` | working tree, 8 Dec 2026 |
| Base code and seed configuration | `b97e7df` |

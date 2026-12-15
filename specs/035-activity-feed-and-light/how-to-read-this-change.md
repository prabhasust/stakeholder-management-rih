# How to read this change — F-035 activity feed (code gate, round after the F-033 base merge)

**Ready for review.** Written by the agent for the pull request of branch `sdd/F-035` (readability standard RD-29). It covers the
commits after the earlier G5 round: the base merge and renumbering, the post card, the overdue-tie test fix and the close-out
tasks T083 and T085. The human on the pair ticks "I can explain this change" (RD-30); the agent does not.

## 1. Read in this order

### a. Base merge and renumbering (`7cde93874`, `b47f7d3ab`, `b1820ff39`, `9f1316a55`, `57fa039d2`)
F-033 merged into the base first and took pack 2.24.0, records rule RS-29 and architecture section 27. F-015 and F-034 stage
the next numbers. F-035 moved to the next free numbers. Each number is in one place:

| What | New number | Where it is decided |
|---|---|---|
| Pack version | **2.27.0** (base 2.26.0) | `data/synthetic/config/pack.json` (`packVersion`); `tests/helpers/pack-version.ts` (`BASE_PACK_VERSION`) |
| Records mock rules | **RS-36** (entries and mentions are create and read only), **RS-37** (party-only rows) | `mocks/record-store/SPEC.md` rows RS-36 and RS-37, each naming its earlier number |
| Architecture section | **30** | `docs/architecture/architecture.md`, "## 30. F-035 activity feed and light social features" |
| Hub record id codes | **0025 to 0028** (activity, follow, mention, noted mark) | `data/synthetic/hub-records.ts`, with a comment on the earlier codes |

Read `b47f7d3ab` (numbers only, 27 files), then `b1820ff39` (generated pack), then `9f1316a55` (expected counts that the merge
moves: navigation rows, seed fingerprints). `57fa039d2` adds the two seed review records under WVR-SEED-01 (written by the
coordinator, not by the agent).

### b. The post card (`68a759651`, `e6951b82a`; DEC-F035-COORD-04 option A)
1. `apps/web/src/shared/feed/FeedInteractionCard.test.tsx`: what the card must show. It failed 2 of 5 before the code.
2. `apps/web/src/shared/feed/FeedInteractionCard.tsx`: `isInteractionItem` picks a new confirmed interaction on a person or
   organisation; the card draws the author, the type icon (F-016's timeline display), the relative time, the title link, the
   type and date in words, the "On <record>" line, then the badge, trust strip, actions and "Noted by" as before.
3. `apps/web/src/shared/feed/FeedCard.tsx`: the one branch that hands such an item to the card; every other change keeps the
   change-line card.
4. `apps/web/src/shared/feed/feed.css` (`.feed-interaction-*`, theme v3 tokens only).
5. `tests/e2e/activity-feed.spec.ts` and `tests/e2e/activity-screenshots.spec.ts`; pictures in
   `evidence/feed-interaction-card-<light|dark|contrast>-<1440|390>.png`.

### c. Overdue-tie test fix (`f554250d1`)
`tests/system/activity-feed.test.ts`: `overdueTiesOf` and `withOverdueTiesSorted`. Only overdue items that share a time are put
in a fixed order before the key comparison. Test code only; the feed is unchanged.

### d. Close-out tasks
- T085 (`8d95ef4c8`): `tests/system/activity-no-digest.test.ts` (FS-DQ-05). The weekly digest is F-031's work.
- T083 (`d8a4d4211`): `evidence/threat-model-check.md`, which names a test or a residual for each threat and the gitleaks result.

## 2. Decisions worth a second look

1. **Post card built from what the `FeedItem` already carries.** No contract, BFF or store change. So it has no participant
   role chips and does not merge one card per interaction. Those parts need a `FeedItem` change and are the follow-up
   **CR-F035-07** (owner approved option A; recorded in `implementation-notes.md`, "Post cards ... as built"). The date shown is
   the date the interaction was confirmed, not the date of the interaction (ASSUMPTION, same section). In code the card is
   called the "interaction card", because TS-25 refuses the word "post" in web names.
2. **The overdue-tie fix makes the test less strict, not the hub.** The feed breaks a tie by item id. An overdue item's id is a
   hash of the commitment and its due date, and the mock moves due dates to the run day. So two commitments overdue at the same
   moment swap places from day to day. Only those tied items are compared as a set. Every other item is still compared in the
   order the hub returns.

## 3. Plan documents and the new numbers (checked in this run)

| Document | Names | Result |
|---|---|---|
| `quickstart.md` | pack 2.27.0 | correct |
| `threat-model.md` | RS-36, RS-37 (with "numbered RS-25, RS-26 in the plan") | correct |
| `uat.md` | pack 2.27.0 in its header; rows UAT-035-01 to 05 said 2.24.0 | **fixed** to 2.27.0 in this commit |
| `sandbox-handoff.md` | rows 2 and 3 said RS-26 and RS-25 | **fixed** to RS-37 and RS-36 in this commit (a person runs this guide) |
| `docs/architecture/architecture.md` section 30 | RS-36, RS-37; rollback §30.6 says "rebuild pack 2.17.0" | Section number and rules correct. The rollback pack number is not fixed: the file is not an F-035 spec file. **For the coordinator:** after this merge, reverting F-035 rebuilds the base pack (2.26.0 today). |

These files still give the plan-time numbers and were left as written (approved plan wording, DEC-F035-COORD-06 left to the
coordinator): `plan.md`, `data-model.md`, `research.md`, `test-strategy.md`, `connector-impact.md`, `checklists/open-items.md`,
`architecture/ADR-F035-02`, `ADR-F035-03`, `CR-F035-01`. How to map them: RS-25 is now RS-36, RS-26 is now RS-37, pack 2.18.0
is now 2.27.0, and architecture section 21 is now 30.

## 4. Items for the G5 pack (where each is)

| Item | Where |
|---|---|
| The screens | `specs/035-activity-feed-and-light/evidence/*.png` (44 pictures, 1440 and 390; the post card in light, dark and contrast); review notes in `evidence/defects.md` |
| E09 writing-audit check (OI-F035-05) | `data/synthetic/answer-key/writing-audit.json` (holds `activity-plan.json`); `tests/integration/activity-pack.test.ts` › "fr_032 each item is in the writing audit under WVR-002, and so is the plan file"; the E09 review itself is for a person |
| P8 and OI-F035-01 still open | `plan.md` constitution row P8 ("Open" for the compliance owner); `checklists/open-items.md` OI-F035-01; `privacy-assessment.md` (D12, draft) |
| DEC-F035-04 acceptance (CR-F035-06) | `checklists/open-items.md` DEC-F035-04; `architecture/CR-F035-06-design-system-feed-patterns.md` ("Decision: pending (product owner)") |
| Hand-overs (OI-F035-07) | `checklists/open-items.md` OI-F035-07 (F-022 calls `activityWriteOf` and shows the "Activity" tab; F-031 and F-032 reuse `feed-words.ts` and the registries) |
| Proposed glossary terms (OI-F035-09) | `checklists/open-items.md` OI-F035-09 (for the glossary owner; `governance/harness/glossary.yaml` is not edited) |
| Threat-model check and gitleaks | `evidence/threat-model-check.md` (gitleaks exit 0, 0 findings) |
| Post-card follow-up CR-F035-07 | `implementation-notes.md`, run 10 "Post cards" |
| Deferred speed run | T076 unticked, WVR-PERF-01 (DEC-F035-COORD-03) |

## 5. Final checks of T084 (this run)

| Check | Result |
|---|---|
| Traceability (`check_traceability.py --feature 035 --stage implement`) | **Observed** PASSED; "Requirements without tests: none" (FS-DQ-05 closed by T085). No gap. |
| Type check (root `tsc --noEmit -p tsconfig.json`) | **Observed** exit 0 |
| Lint (`npx eslint` on the new test file) | **Observed** exit 0 |
| Activity door inventory | **Observed** `tests/system/activity-door-inventory.test.ts` passed (with the new digest check: 2 files, 13 tests, exit 0) |
| Scan | **Observed** gitleaks 0 findings, residency and Graph-scope checks exit 0 (see the threat-model check) |
| Build, full `npm test`, `door-inventory.test.ts`, `access-probe-activity.test.ts` | **not run** in this session. The instruction was not to run the full suite on this laptop. These rely on the cloud gate suite at the code gate. |

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `governance/standards/code-readability-standard.md` | 2.7.0 | b82c4d37fab3 |
| `specs/035-activity-feed-and-light/implementation-notes.md` | branch `sdd/F-035` | 51a29ca42c89 |
| `specs/035-activity-feed-and-light/checklists/open-items.md` | branch `sdd/F-035` | 1201ddedc4e7 |
| `docs/architecture/architecture.md` (section 30) | branch `sdd/F-035` | 56d4c88cbc81 |

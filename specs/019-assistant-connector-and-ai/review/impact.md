# Impact of spec feedback — F-019

The written decisions, in order: spec feedback 1 (`review/spec-feedback-1.md`, 2026-12-04,
**Decision SF1**), spec feedback 3 (`review/spec-feedback-3.md`, 2026-12-05, **Decision SF2**, the
pass-2 decision) and spec feedback 4 (`review/spec-feedback-4.md`, 2026-12-05, **Decision SF3**, the
pass-3 decision). Spec feedback 2 (`review/spec-feedback-2.md`) is a duplicate of feedback 1,
re-issued after a usage-limit crash, and decides nothing. The four findings of review pass 2 were
first settled as assumptions A-09 (revised) to A-13. SF2 decides A-09 and A-10, and SF3 confirms
A-11 to A-13. This note lists what else the changes touch.

## Downstream feature artifacts

None exist yet. `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` and
`tasks.md` have not been written for F-019 (**Observed**: the feature folder holds only `spec.md`,
`clarifications-pending.md`, `checklists/requirements.md`, `review/` and `reviews/`). The plan must
start from the revised spec:

- No spend cap: no usage count, cap setting, 70% / 90% alert or "AI paused" state (FR-020
  withdrawn). Instead, the connector refuses sandbox and live mode while no AI spend cap is recorded
  as in force for CON-11 (FR-014, Story 7 scenario 10, SC-015, A-11). The plan names where that
  "cap in force" record is read from, alongside the processing location (FR-015).
- No hidden-field (`opinion`) content in the assistant seed, in anything sent to SYS-009 or in any
  answer (FR-005, FR-025, FR-028). The new pack version adds a CON-11 `FILTER-…` plant with
  `content: "opinion-field"` that holds a planted opinion marker (A-10). The seed-build check
  matches markers and free-text hidden-field values (`srih_notes`, `srih_comment`), never plain
  sentiment words (A-09).
- New reply "write refused" and AI query outcomes "refused" and "withheld – unapproved source"
  (FR-002, FR-004, FR-021). Deleted or archived sources fall under "withheld – unapproved source"
  with no permission alert (A-12).
- NFR-PERF-05 as "30 seconds for 90% of questions", measured as Proposal P-02; a total wait per
  question and the "throttled at once" rule are plan values (FR-008, FR-009).
- The CON-11 access plant is re-mapped to seeded hub users (A-08) in the new pack version. The four
  permission-test users are fixed by `hubUserId` (A-13); the plan re-confirms them against the new
  pack version.

## Other files (not edited at this gate)

| File | What it needs | Who, when |
|---|---|---|
| `docs/roadmap.md` | Add OI-09 (carrier for the AI spend cap, NFR-AI-09 and IT-76; F-034 recommended) and OI-10 (F-028 carries NFR-AI-13's 90-day text retention). Exact text is in `spec.md`, Assumptions and proposals. | Next replanning (R-F-019); product owner, cost owner |
| `features.yml` | F-019 `depends_on` could name F-002 to F-009, F-013 and F-043 (OI-06). | Product owner, at replanning |
| `governance/semantics/integration-catalogue.yaml` | No change. SYS-009 `data_classes` stays without `opinion` (Q7 / OI-03 decided B). Any later widening needs the catalogue owner and the compliance owner. | — |
| `data/synthetic/generated/plants.json` and the generator | New pack version: CON-11 opinion-field plant (A-10); ACCESS-019 re-mapped to seeded hub users (A-08). Built by script in F-019's implementation, not now. | F-019 implement (after G4) |
| `governance/packs/019-assistant-connector-and-ai/G2-pack.md` | Refreshed in revision 3 (feedback 2), revision 4 (feedback 3: hashes, counts, decisions) and revision 5 (feedback 4: SF3, decision order, hashes, counts). | Done by the agent |
| Other features | F-028 picks up NFR-AI-13 text retention and the real assistant's knowledge configuration that leaves hidden fields out. The carrier of the spend cap picks up NFR-AI-09 and IT-76, and must record the cap as in force for CON-11 to lift the block from A-11. | At their own spec gates |

## Spec feedback 3 (Decision SF2)

Spec feedback 3 (`review/spec-feedback-3.md`, 2026-12-05) decides the pass-2 blocking finding. It
turns A-09 and A-10 from assumptions into decisions (`clarifications-pending.md` Q8) and adds one
rule: the reply-side tests (FR-005, FR-033, Story 2 scenarios 3 and 8, SC-001, SC-014) fail on a
planted opinion marker **or a free-text hidden-field value** of the records seed (`srih_notes`,
`srih_comment`), and never on an ordinary word such as "positive". What this touches downstream:

- The plan, the generator and the test design take the marker list and the free-text hidden-field
  values from the records seed as the one match list, for both the seed-build check and the reply
  check. No sentiment word is in that list; `WRITE-005` must pass the seed build.
- The new pack version's CON-11 `opinion-field` plant (A-10) is now a decided requirement, not an
  assumption, for F-019's implementation.
- No other feature artifact exists yet, so nothing else needs re-checking.

## Spec feedback 4 (Decision SF3)

Spec feedback 4 (`review/spec-feedback-4.md`, 2026-12-05; it calls itself "spec feedback 3")
confirms A-11, A-12 and A-13 as written. It makes OI-05 a person's check before any sandbox use of
CON-11, and fixes the order in which the decisions are cited. No requirement, scenario or success
criterion changes. What this touches downstream:

- OI-09 gains an item for the product owner and the cost owner, due before F-019's convergence
  gate: because of A-11, the sandbox run of the 50-question permission pack (FR-033, NFR-AI-05,
  FS-ACC-06) cannot be produced until the cap's carrier is built. The convergence pack must show
  how this item was settled.
- The plan keeps the FR-014 block (A-11); nothing new is added.
- No other feature artifact exists yet, so nothing else needs re-checking.

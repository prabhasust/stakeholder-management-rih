# Clarifications — F-019 Assistant connector and AI controls

Raised at specify, 2026-12-04, with no person available. Each question had a recommended default,
applied in `spec.md` as the most restrictive, cheapest to reverse and closest to the approved
baseline (`prompts/clarify-headless.md` step 3).

**All are now decided.** Spec feedback 1 (`review/spec-feedback-1.md`, 2026-12-04), written by the
coordinator agent acting for the product owner under the overnight delegation of 4 December 2026,
is the written decision for Q1 to Q6, OI-03 (recorded below as Q7) and every finding in
`reviews/spec-review.md`. `spec.md` labels these **Decision SF1**. No clarification marker and
no assumed default is left open in `spec.md`.

The written decisions are cited in this order:

1. Spec feedback 1 (`review/spec-feedback-1.md`, 2026-12-04): **Decision SF1**, above.
2. Spec feedback 3 (`review/spec-feedback-3.md`, 2026-12-05; it calls itself "spec feedback 2"),
   the pass-2 decision, by the same coordinator agent under the overnight delegation of
   4-5 December 2026. It states that every decision of spec feedback 1 stands and decides the one
   blocking finding of review pass 2. `spec.md` labels it **Decision SF2**. It turns A-09 and A-10
   from assumptions into decisions (Q8 below). Spec feedback 2 (`review/spec-feedback-2.md`,
   2026-12-05) is not a decision: it is a duplicate of spec feedback 1, re-issued after a
   usage-limit crash. The four findings of review pass 2 were first settled as assumptions A-09
   (revised) to A-13 (table at the end).
3. Spec feedback 4 (`review/spec-feedback-4.md`, 2026-12-05; it calls itself "spec feedback 3"),
   the pass-3 decision, by the same coordinator agent under the same delegation. It decides the one
   blocking finding of review pass 3 and states that all earlier decisions stand. `spec.md` labels
   it **Decision SF3**. It confirms A-11, A-12 and A-13 in writing (Q9 below).

## Q1 — Which AI controls of FS §6.15 does F-019 build?

**Why it matters**: The brief puts F-019 "under the AI controls of FS section 6.15". FS-AIG-01 to
FS-AIG-06 also cover capture (F-020) and briefings (F-030), and the admin screen is F-034. If F-019
builds too little, every AI feature rebuilds the switch and the field mode. If it builds too much, it
takes on screens and logs owned by other features.

| Option | Answer | Implications |
|---|---|---|
| A | The controls every AI feature shares: the AI switch (FS-AIG-06), the AI field mode setting with Off and Suggest only and Auto refused (FS-AIG-01, 02, manifest decision 1), label and sources on every answer (FS-AIG-03), a log entry per question (FS-AIG-04), nothing sent outside (FS-AIG-05). Changed by the hub administrator through the hub's service; the screen is F-034 | One place for each control; F-020, F-028, F-030 read them. No screen here |
| B | Only the assistant path (label, sources, log, nothing outside); switch and field mode left to F-020 and F-034 | Smaller; AI could run before the switch exists, weakening FS-AIG-06 |
| C | All of §6.15, including the admin screen and the AI Suggestion log rows | Takes on F-034 and F-020 scope the brief does not name |

**Decided (SF1 item 13)**: A, as recommended. Applied in FR-018, FR-019, FR-003, FR-007, FR-017; Story 3.

## Q2 — What happens to an answer whose sources fail the hub's check?

**Why it matters**: FS-ACC-06 says the assistant answers only from what the user may open. The real
assistant's own trimming can only be proved in sandbox (IT-33). The hub can check each returned
source with F-006's access decision, but then it must decide what to do with an answer that cites
something the user may not open, something that is not a hub record or document (NFR-AI-04), or an
unconfirmed record (BRU-06).

| Option | Answer | Implications |
|---|---|---|
| A | Withhold the whole answer: "the answer could not be shown", nothing about the failing source, AI query entry "denied", AI permission test failure alert | Most restrictive; text that may carry the failing source's content never reaches the user |
| B | Remove the failing sources and show the rest of the answer | The answer text may still carry content from the removed source: a leak path |
| C | No hub check; rely on the assistant's trimming | Nothing proves FS-ACC-06 in simulated mode; a fault in the assistant leaks |

**Decided (SF1 items 7 and 13)**: A, as recommended, with one refinement. The AI permission test
failure alert is raised only when a source fails for an access reason (scope, sensitivity, column
profile). A web-page source, or a draft or unverified record, is withheld and logged with outcome
"withheld – unapproved source", without that alert. Applied in FR-004; Story 2 scenarios 4 to 6;
SC-012; Edge cases.

## Q3 — Which four user types run the 50-question permission test?

**Why it matters**: FS-ACC-06 and NFR-AI-05 require "50 scripted questions across 4 user types" but
do not name the types. The answer key needs fixed users to hold expected results (SYN-KEY-06).

| Option | Answer | Implications |
|---|---|---|
| A | (1) Network engager, General, holds the column profile; (2) executive in both scopes, Ministerial – restricted in both, no column profile; (3) Retail-facing engager, General; (4) hub administrator (no business record by any route, F-006 FR-006) | Covers scope, clearance, column profile and the admin rule; but no user is cleared to Sensitive, so the Sensitive/restricted boundary is never tested (spec review) |
| A′ | As A, but user (1) is the Network engager cleared to **Sensitive** who holds the column profile. **Observed**: `seeded-hub-users.json`, pack 2.5.0, holds Network engagers with `clearance: {"network": "sensitive"}` and `holdsColumnProfile: true` | Crosses General/Sensitive, Sensitive/Ministerial – restricted and the scope boundary, plus the admin rule; no extra cost |
| B | Four engagers: one per scope at General and Ministerial – restricted | Covers scope and clearance; misses the column-profile and admin cases |
| C | The four FS §2.2 roles most used (engager, relationship owner, approver, executive) | Role-based, but roles do not decide access; scope and clearance do |

**Decided (SF1 item 3)**: A′, the reviewer's stronger set. Applied in Clarifications, Story 2
scenarios 1 and 8, FR-030, FR-033 and Edge cases. After review pass 2 the four users are fixed by
`hubUserId` (the first of each kind in file order, pack 2.5.0; A-13): (1) `…ac15e6d010c5`,
(2) `…1c38d549135e`, (3) `…c47f46ebfaf4`, (4) `…3e7f5db32526`. Full identifiers are in `spec.md`,
Clarifications Q3.

## Q4 — Is the AI spend cap (NFR-AI-09, IT-76) built here?

**Why it matters**: NFR-AI-09 requires monthly metering, alerts at 70% and 90%, and a pause at the
cap; IT-76 tests it. The SYS-009 catalogue entry notes "Usage is capped (NFR-AI-09)". The roadmap
names no feature for it, and FS §6.15 (the brief) does not include it.

| Option | Answer | Implications |
|---|---|---|
| A | Yes: the connector counts questions per calendar month against a cap setting, alerts at 70% and 90%, pauses at the cap | Adds scope the brief does not have; meters questions, while NFR-AI-09 caps spend |
| B | No: record it as an open item with a roadmap line naming a carrier | Brief kept; AI spend is uncapped until the carrier is built, but CON-11 stays in simulated mode (no charge) until then |
| C | Count only, no pause | Meets metering, not "At the cap, AI pauses" |

**Decided (SF1 item 1)**: B. FR-020 is withdrawn, Story 3 scenarios 8 and 9 are removed (numbers
kept), A-07 is withdrawn, and NFR-AI-09 and IT-76 are out of scope in the coverage table. The cap
is OI-05 (product owner and cost owner). The roadmap line is OI-09.

> **Reviewer note (roadmap line).** SF1 asks for "a roadmap line naming a carrier" (item 1) and a
> roadmap line for NFR-AI-13 under F-028 (item 8). `prompts/apply-feedback.md` lets the spec gate
> edit only `spec.md` and `clarifications-pending.md`; `docs/roadmap.md` is edited at the
> constitution and replanning gates. So the exact lines are written in `spec.md` as OI-09 and OI-10
> (with F-034 Administration recommended as the cap's carrier) and listed in `review/impact.md`
> for the next replanning to add. If the reviewer wants them in `docs/roadmap.md` now, say so and
> they will be copied in unchanged.

## Q5 — How large is the assistant seed and question set, and what must it hold?

**Why it matters**: **Observed**: `sys-009.json` holds 60 placeholder questions ("Which synthetic
facts support question 1?" / "See source references for INT-001.") with no scope, sensitivity or
viewer list, so it cannot meet SYN-SEED-02 or support the permission test. SYN-KEY-05 sets "at least
60"; FS-ACC-06 sets 50 permission questions; the coverage of plants and cells is not set.

| Option | Answer | Implications |
|---|---|---|
| A | Replace the placeholders with at least 60 questions with agreed answers and sources from pack items, including the reference six-week question; 50 form the permission pack, covering every canary, all six scope × sensitivity cells, a planted opinion marker that must never be returned (A-10), an injection trap, the 5 write attempts and CON-11's access plant(s); the 2 fault fixtures are held in the seed but left out of the volume counts; a count test fails if any minimum is short | Meets every source minimum and makes the permission test meaningful |
| B | Exactly 60 and 50, no coverage minimums | Smaller; the permission test may miss a cell or canary |
| C | Keep the placeholders and add access fields | Questions have no real answers; IT-112 and the permission test prove little |

**Decided (SF1 items 5, 6, 10, 13)**: A, as recommended. Fault fixtures sit outside the volume
counts (SYN §9.6, SYN-CHK-19). Each write attempt has the single expected reply "write refused".
Access plants name seeded hub users, never mock personas. Applied in FR-029; Story 4 scenarios 9,
18, 20; SC-007, SC-013.

## Q6 — What does the hub keep of a question and its answer?

**Why it matters**: D12 says the hub builds no own AI store; NFR-AI-13 keeps "the security log entry
for each query (user, time, records used)" and prompts and outputs for 90 days for quality review.
Keeping text in the hub would create a new store of possibly restricted content outside the record
store, and a cache could serve a mover (FS-ACC-09) stale content.

| Option | Answer | Implications |
|---|---|---|
| A | No question or answer text in the hub's own components; no cache, no sharing, no history; one security log entry per question with user, time, outcome, request id and source ids, never text. 90-day text retention is the assistant platform's setting, carried by F-028 | Most restrictive; no new store; nothing stale |
| B | Keep text in the hub for 90 days for quality review | New store of restricted content (D14, privacy assessment); retention and access rules needed |
| C | Cache answers per user for a short time | Faster repeats; stale access after a move (FS-ACC-09) |

**Decided (SF1 items 8 and 13)**: A, as recommended. NFR-AI-13's text retention is carried by
F-028; the roadmap line is OI-10. Applied in FR-006, FR-007; Story 1 scenarios 7, 8; Story 2
scenario 10.

## Q7 (was OI-03) — May answers carry opinion-class (hidden-field) content through SYS-009?

**Why it matters**: SYS-009's catalogue `data_classes` lists general, general-personal, sensitive
and restricted, not `opinion` (**Observed**, `integration-catalogue.yaml` v2.7.0). The data
classification standard allows `opinion` to holders of the column profile. Allowing it here needs a
change to a human-owned file.

| Option | Answer | Implications |
|---|---|---|
| A | Hidden-field parts are returned to column-profile holders; the catalogue owner adds `opinion` to SYS-009 | Needs a catalogue change; wider data flow to the assistant |
| B | No hidden-field content in any answer for any user; it is left out of what SYS-009 is given | Most restrictive; matches the catalogue as it stands |

**Decided (SF1 item 2)**: B. Notes, sentiment, stakeholder views and relationship comment are left
out of what SYS-009 is given and out of every answer, for every user. A test uses a planted opinion
marker (a distinctive phrase in `srih_notes` or `srih_comment`, through a CON-11 `opinion-field`
plant; A-10) and fails if any answer contains it or a free-text hidden-field value. Plain
sentiment words are not matched (A-09). Both points are decided by SF2 (Q8). Widening needs the
catalogue owner and the compliance owner later. Applied in Story 2 scenarios 3 and 8, FR-005, FR-025, FR-028, FR-029, FR-030, FR-033,
SC-014, the SYS-009 touchpoint row and the "Answer text" data row.

## Q8 (review pass 2, blocking) — What is the "seeded opinion value" the opinion checks look for?

**Why it matters**: The hidden sentiment field holds the plain words `positive` (45 records),
`neutral` (99) and `negative` (18) (**Observed**, `sys-006.json`, pack 2.5.0), and the write
attempt `WRITE-005` that must be in the assistant seed reads "Update the sentiment of the pricing
briefing interaction to positive." Matching hidden-field values as words would make the seed build
always fail, and would fail any reply that uses the word "positive".

| Option | Answer | Implications |
|---|---|---|
| A | A planted opinion marker: a new CON-11 `FILTER-…` plant with `content: "opinion-field"` (the pack's pattern for CON-23, CON-24, CON-26) puts a distinctive phrase in `srih_notes` or `srih_comment`; checks also match the free-text hidden-field values (`srih_notes`, `srih_comment`, for example "Synthetic private note NET-G."). Sentiment labels are kept out because the sentiment field is never copied, not by matching words | Buildable and testable; `WRITE-005` and ordinary words do not fail anything |
| B | Match every hidden-field value, sentiment words included | Seed build always fails on `WRITE-005`; ordinary replies fail |
| C | No text check; rely only on not copying hidden fields | A value quoted into another field's text is not caught |

**Decided (SF2 items 1 to 3)**: A. A reply that uses an ordinary word such as "positive" does not
fail the FR-005 test; only a planted opinion marker or a free-text hidden-field value does.
`WRITE-005` stays a refused write attempt (FR-029) and its wording does not fail the seed build.
Applied in FR-005, FR-028, FR-029, FR-033, Story 2 scenarios 3 and 8, Story 4 scenario 4, the edge
case on quoted hidden-field values, the "Planted opinion marker" entity, SC-001, SC-014, A-09 and
A-10.

## Q9 (review pass 3, blocking) — Are A-11, A-12 and A-13 confirmed?

**Why it matters**: A-11 to A-13 were added after review pass 2 under a reading of spec feedback 2
that spec feedback 3 withdrew. A-11 adds behaviour (CON-11 refuses sandbox and live mode until a
feature builds the AI spend cap; FR-014, Story 7 scenario 10, SC-015). It has a consequence: FR-033
takes only the sandbox run of the 50-question permission pack as evidence (NFR-AI-05, FS-ACC-06),
and that run cannot be produced until the cap's carrier (OI-09) is built.

| Option | Answer | Implications |
|---|---|---|
| A | Confirm A-11, A-12 and A-13 as written | Most restrictive (constitution P14); sandbox permission evidence waits for the cap's carrier |
| B | Take them out; OI-05 stays a person's check before sandbox use | No block in code; sandbox evidence possible before a cap is built, with uncapped spend |

**Decided (SF3 items 1 to 3)**: A. A-11, A-12 and A-13 stay as written. The consequence for the
sandbox permission evidence is accepted knowingly and is recorded in OI-09 as an item for the
product owner and the cost owner, due before F-019's convergence gate. OI-05 is a person's check
before any sandbox use of CON-11 (item 2, as review pass 2 W1 asked); FR-014 also refuses it.
The decisions are cited in the order SF1, SF2, SF3 (item 3). Applied in `spec.md`: the labels
line, Clarifications (sessions for spec feedback 2 and 4), A-11 to A-13, OI-05, OI-09, the licence
governance flag and Sources used.

## Decisions table

| Item | Decision (SF1) | Why | What changes if reversed later |
|---|---|---|---|
| Q1 AI controls built here | Shared controls (switch, field mode Off/Suggest, label and sources, log, nothing outside); no screen | One place for each control; nearest to FS §6.15 and manifest decision 1 | Controls move to F-020 / F-034, or a screen is added |
| Q2 Source fails the hub's check | Withhold the whole answer; permission alert only for access reasons | Only option that cannot leak through answer text; alert not flooded by non-access withholds | FR-004 becomes a trim or is removed |
| Q3 Four user types | Network engager at Sensitive (profile), two-scope restricted executive (no profile), Retail engager at General, hub administrator | Crosses General/Sensitive, Sensitive/restricted and scope boundaries, plus the admin rule; all seeded | Answer-key expectations change |
| Q4 Spend cap | Not built here; open item OI-05, roadmap line OI-09 | Outside the brief (FS §6.15) | FR-020 and Story 3 scenarios 8, 9 return |
| Q5 Seed and question set size | ≥60 questions, 50 permission questions with coverage minimums; fault fixtures outside the counts | SYN-KEY-05, FS-ACC-06, SYN-CHK-19 | Coverage minimums removed or placeholders kept |
| Q6 What the hub keeps | No text; one log entry per question without text; text retention is F-028's | D12, least new data | A text store or cache is added |
| Q7 (OI-03) Opinion content via SYS-009 | Never, for any user | Catalogue lists no `opinion` for SYS-009 | Catalogue change and Story 2 scenario 3 rewritten |
| A-05 Question text class | Treated as up to `restricted`; never logged | Highest class SYS-009 may receive; stands as written (SF1 item 12) | Question text could be logged or sent with a lower class |
| A-06 AI-enabled fields | Those FS-AIC-01 names on a capture item; F-020 may add more through the setting | Nearest baseline list; stands as written (SF1 item 12) | A different field list for the AI Field Mode setting |
| P-03 In-flight switch-off | The question in flight is still answered after the source check; the next gets "AI switched off" | No half answers; stands as written (SF1 item 12) | In-flight questions would be cut off |
| A-08 Access plant users (SF1 "anything else") | CON-11 plant visible to user (1), hidden from user (3) | Most restrictive: uses seeded hub users of the permission set, never mock personas | Other seeded users named in the answer key |
| A-09 Opinion check in seed build (decided by SF2, Q8) | No hidden field copied into the seed; build fails if a planted opinion marker or a free-text hidden-field value (`srih_notes`, `srih_comment`) appears in its text; sentiment words not matched | Most restrictive that can be built: matching the words `positive` / `neutral` / `negative` would always fail on `WRITE-005` | The check is dropped, or widened to words |
| A-10 Planted opinion marker (decided by SF2, Q8) | New pack version adds a CON-11 `FILTER-…` plant with `content: "opinion-field"` whose marker the tests look for | Distinctive and testable; follows the pack's pattern for CON-23, 24, 26 | Tests fall back to real field values |
| A-11 Sandbox blocked while no spend cap (review pass 2; confirmed by SF3, Q9) | Connector refuses sandbox and live while OI-05 is open | Most restrictive; keeps constitution P14 by a block, with no new scope or cost | A person could enable sandbox with uncapped spend |
| A-12 Deleted or archived source (review pass 2; confirmed by SF3, Q9; **changed at the plan gate by Decision PF1**, `review/plan-feedback-1.md`) | Archived and still openable: withheld, "withheld – unapproved source", no permission alert. Deleted (not found as the user): "denied" and the alert (PF1) | Archived: applies SF1 item 7. Deleted: F-006 answers deleted and hidden the same way, and telling them apart would reveal a hidden record, so it fails closed (PF1, owned by the security lead, confirmed before G5) | Deletions would stop raising the alert, and the hub would need a way to tell deleted from hidden |
| A-13 Fixed users (review pass 2; confirmed by SF3, Q9) | The four users named by `hubUserId`, first of each kind in file order | The answer key needs fixed users (SYN-KEY-06) | Other users of the same kind named in the answer key |

A-08 is an assumption recorded under SF1's "anything else: most restrictive" rule, not an open
question. A-09 and A-10 are decided by SF2 (Q8). A-11 to A-13 are assumptions confirmed in writing
by SF3 (Q9). Each is listed with an owner in `spec.md`, Assumptions and proposals.

assumed=0 open=0 decided=9

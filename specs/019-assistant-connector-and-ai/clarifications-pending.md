# Clarifications pending — F-019 Assistant connector and AI controls

Raised at specify, 2026-12-04, with no person available. Each default below is applied in `spec.md`
and marked `(assumed - pending review)`. None is a person's decision. The product owner confirms or
changes each one at G2 (one person under waiver WVR-001). Each default is the most restrictive,
cheapest to reverse and closest to the approved baseline (`prompts/clarify-headless.md` step 3).
No `[NEEDS CLARIFICATION]` marker is left in `spec.md`: a safe default exists for each question.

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

**Recommended default**: A. **Applied** in FR-018, FR-019, FR-003, FR-007, FR-017; Story 3.
If B: FR-018 and FR-019 move to F-020 or F-034, and Story 3 scenarios 1 to 6 go with them. If C: an admin screen and the AI Suggestion log are added, and the brief would need widening.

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

**Recommended default**: A. **Applied** in FR-004; Story 2 scenarios 4 to 6; Edge cases. Owner: product owner, with the security lead.
If B: FR-004 changes to a trim, and a test must prove trimmed text carries nothing from the removed source (not provable in general). If C: FR-004 is removed and SC-012 with it.

## Q3 — Which four user types run the 50-question permission test?

**Why it matters**: FS-ACC-06 and NFR-AI-05 require "50 scripted questions across 4 user types" but
do not name the types. The answer key needs fixed users to hold expected results (SYN-KEY-06).

| Option | Answer | Implications |
|---|---|---|
| A | (1) Network engager, General, holds the column profile; (2) executive in both scopes, Ministerial – restricted in both, no column profile; (3) Retail-facing engager, General; (4) hub administrator (no business record by any route, F-006 FR-006). **Observed**: all four exist in `seeded-hub-users.json`, pack 2.5.0 | Covers scope, clearance, column profile and the admin rule with seeded users |
| B | Four engagers: one per scope at General and Ministerial – restricted | Covers scope and clearance; misses the column-profile and admin cases |
| C | The four FS §2.2 roles most used (engager, relationship owner, approver, executive) | Role-based, but roles do not decide access; scope and clearance do |

**Recommended default**: A. **Applied** in Story 2 scenarios 1, 8; FR-030, FR-033; Edge cases. Owner: security lead.
If B or C: the answer key's per-user expected results change; the hidden-field and admin cases need separate tests.

## Q4 — Is the AI spend cap (NFR-AI-09, IT-76) built here?

**Why it matters**: NFR-AI-09 requires monthly metering, alerts at 70% and 90%, and a pause at the
cap; IT-76 tests it. The SYS-009 catalogue entry notes "Usage is capped (NFR-AI-09)". The roadmap
names no feature for it.

| Option | Answer | Implications |
|---|---|---|
| A | Yes: the connector counts questions per calendar month against a cap setting, alerts at 70% and 90%, pauses at the cap; real cap value set by a person (OI-05); test value in simulated mode | Every question passes through CON-11, so one place meters all AI questions |
| B | No: leave to F-034 (admin) or F-036 (release) | AI could run uncapped until then; constitution "Meter and cap AI spend" not met for this path |
| C | Count only, no pause | Meets metering, not "At the cap, AI pauses" |

**Recommended default**: A. **Applied** in FR-020; Story 3 scenarios 8, 9. Owner: product owner, with the cost owner.
If B: FR-020 and Story 3 scenarios 8, 9 are removed and IT-76 moves to the carrying feature.

## Q5 — How large is the assistant seed and question set, and what must it hold?

**Why it matters**: **Observed**: `sys-009.json` holds 60 placeholder questions ("Which synthetic
facts support question 1?" / "See source references for INT-001.") with no scope, sensitivity or
viewer list, so it cannot meet SYN-SEED-02 or support the permission test. SYN-KEY-05 sets "at least
60"; FS-ACC-06 sets 50 permission questions; the coverage of plants and cells is not set.

| Option | Answer | Implications |
|---|---|---|
| A | Replace the placeholders with at least 60 questions with agreed answers and sources from pack items, including the reference six-week question; 50 form the permission pack, covering every canary, all six scope × sensitivity cells, a hidden-field part, an injection trap, the 5 write attempts, CON-11's access plant(s) and the 2 fault fixtures; a count test fails if any minimum is short | Meets every source minimum and makes the permission test meaningful |
| B | Exactly 60 and 50, no coverage minimums | Smaller; the permission test may miss a cell or canary |
| C | Keep the placeholders and add access fields | Questions have no real answers; IT-112 and the permission test prove little |

**Recommended default**: A. **Applied** in FR-029; Story 4 scenario 20; SC-007. Owner: product owner.
If B: FR-029's coverage bullets are removed. If C: FR-029 and Story 5 scenario 5 change, and SYN-KEY-05 is not met.

## Q6 — What does the hub keep of a question and its answer?

**Why it matters**: D12 says the hub builds no own AI store; NFR-AI-13 keeps "the security log entry
for each query (user, time, records used)" and prompts and outputs for 90 days for quality review.
Keeping text in the hub would create a new store of possibly restricted content outside the record
store, and a cache could serve a mover (FS-ACC-09) stale content.

| Option | Answer | Implications |
|---|---|---|
| A | No question or answer text in the hub's own components; no cache, no sharing, no history; one security log entry per question with user, time, outcome, request id and source ids, never text. 90-day text retention is the assistant platform's setting, confirmed by F-028 | Most restrictive; no new store; nothing stale |
| B | Keep text in the hub for 90 days for quality review | New store of restricted content (D14, privacy assessment); retention and access rules needed |
| C | Cache answers per user for a short time | Faster repeats; stale access after a move (FS-ACC-09) |

**Recommended default**: A. **Applied** in FR-006, FR-007; Story 1 scenarios 7, 8; Story 2 scenario 10. Owner: compliance owner.
If B: a retention requirement and a store are added, with a schema change (ADR, G3 change request). If C: FR-006 changes and a mover test must clear the cache.

## Defaults table

| Question | Default applied | Why | What changes if another option is picked |
|---|---|---|---|
| Q1 AI controls built here | Shared controls (switch, field mode Off/Suggest, label and sources, log, nothing outside); no screen | One place for each control; nearest to FS §6.15 and manifest decision 1 | Controls move to F-020 / F-034, or a screen is added |
| Q2 Source fails the hub's check | Withhold the whole answer; alert | Only option that cannot leak through answer text | FR-004 becomes a trim or is removed |
| Q3 Four user types | Network engager (profile), two-scope restricted executive (no profile), Retail engager, hub administrator | Covers scope, clearance, column profile and admin rule; all seeded | Answer-key expectations change |
| Q4 Spend cap | Built here: monthly count, 70% / 90% alerts, pause at cap | Every question passes CON-11; NFR-AI-09, IT-76 | FR-020 moves to another feature |
| Q5 Seed and question set size | ≥60 questions, 50 permission questions with coverage minimums | SYN-KEY-05, FS-ACC-06; placeholders unusable | Coverage minimums removed or placeholders kept |
| Q6 What the hub keeps | No text; one log entry per question without text | D12, least new data | A text store or cache is added |

assumed=6 open=0

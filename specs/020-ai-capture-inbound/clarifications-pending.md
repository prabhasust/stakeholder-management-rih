# Clarifications pending — F-020 AI capture (inbound)

Written at specify, 2026-12-09, under `prompts/clarify-headless.md`. Q1 and Q2 were decided by the product owner on 10 Dec 2026 (G2 feedback 1), and their markers are removed from `spec.md`. Q3 to Q5 carry a recommended default, applied in `spec.md` and marked "(assumed - pending review)"; nobody has decided them.

## Q1 — What may AI draw on when it proposes from a capture item? (decided: option A, product owner, 10 Dec 2026)

**Decision**: option A. P8, BRU-06 and NFR-AI-04 govern what AI draws on as knowledge (answers, briefs, insights). The capture item is the input the user chose to have structured. Every value AI proposes is checked against confirmed records the user may open (FR-005). FS-AIC-01 is built as written. The constitution is not edited; the product owner may add a note to P8.

**Question**: Do the rules that AI uses only approved, confirmed hub records apply to the email, meeting or note a user chose to have structured, or only to what AI draws on as knowledge (answers and briefs)?

**The texts that conflict**:

- P8 @ constitution 1.6.0: "AI uses approved hub records only, respects the signed-in user's access, labels outputs and links them to valid sources."
- BRU-06 @ FS v1.5: "AI uses only confirmed records and current approved positions."
- NFR-AI-04 @ NFR v1.5: "AI shall draw only on approved hub data sources: confirmed Dataverse records and the hub's SharePoint libraries. No web search."
- FS-AIC-01 @ FS v1.5: "For each capture item, AI shall propose summary, sentiment, topics, people, organisations, roles and any deadlines." Its acceptance reads: "Proposal present for email, meeting and pasted note sources."
- Also D7 and FS workflow 8.1 step 3 @ FS v1.5.

A capture item is unconfirmed, and its email or meeting is not a hub record, so a literal reading of P8, BRU-06 and NFR-AI-04 forbids what FS-AIC-01 requires.

**Why it matters**: every requirement in the "Proposals" group (FR-001 to FR-008) depends on it. The constitution ranks above the baseline (A4 rule 1), so an agent cannot read the conflict away.

**Options**:

| Option | Answer | What it means |
|---|---|---|
| A | P8, BRU-06 and NFR-AI-04 govern what AI draws on as **knowledge** (answers, briefs, insights). The capture source is the **input** the user chose to have structured. Every value the AI proposes is checked against confirmed records the user may open (FR-005). The product owner records this reading, for example as a note to P8 by the constitution owner. | FS-AIC-01 is built as written. There is no baseline change, and the reading is recorded where people will see it. |
| B | The constitution wins: no AI runs on unconfirmed content. AI capture is not built, and the product owner raises a baseline change request for FS-AIC-01 to FS-AIC-04 and FS-ROL-03. | F-020 shrinks to nothing that uses AI. The showcase loses step 3. |
| C | AI proposes only after the user confirms the interaction, so it draws on a confirmed record. | The user approves before seeing the suggestions, which reverses FS-AIC-02 and FS workflow 8.1. Not recommended. |

**Recommended default**: A. It is closest to the baseline and to the purpose of the grounding rules, and it adds a check (FR-005) rather than removing one. It is **not applied**: two approved sources conflict (A4 rule 4). Raise it as G02 to the product owner, with the constitution owner.

## Q2 — May pasted note text be sent to the assistant? (decided: option C for this build, product owner as compliance owner, 10 Dec 2026)

**Decision**: not now. No pasted note text is sent to SYS-009 (FR-004). Emails and meetings get proposals; pasted notes do not, and the screen says so in plain words. FS-AIC-01 (pasted note source) and the AI part of FS-CAP-07 stay Partial in the Scope coverage table. The integration catalogue and F-019 are not changed. **Baseline change request**: none is raised by F-020. Raising one for FS-AIC-01's pasted note source (and the AI part of FS-CAP-07) is the product owner's choice, to make later if wanted (plan stage, G2 note; `checklists/spec-changes.md` row 2).

**Question**: FS-AIC-01 asks for proposals from pasted notes. Who approves sending the note text to SYS-009, and on what terms?

**Facts**:

- F-005 classes the note text `opinion` and column-secures it (`capture-item.schema.json`, `noteText`, **Observed**).
- The data classification standard's handling table says `opinion` is "Sent to a connector target: No, unless the compliance owner approves the target".
- SYS-009's `data_classes` in the integration catalogue v2.7.0 are general, general-personal, sensitive and restricted, with no `opinion`.
- SIM-MCK-10 fails a test when a mock receives a field whose class that target is not approved for.
- F-019 FR-015 says the connector never sends an `opinion` field.

**Why it matters**: it decides whether FS-AIC-01's "pasted note" source and the AI half of FS-CAP-07 are met.

**Options**:

| Option | Answer | What it means |
|---|---|---|
| A | The compliance owner approves SYS-009 as a target for capture note text only. The catalogue owner adds the class to SYS-009 for that purpose, and F-019 FR-015 is changed by a change request. | Notes get proposals like emails. Needs a written approval and a catalogue change (human-owned). |
| B | The note text is classified differently (for example `sensitive`), with column security kept on the stored field. | Changes F-005 and F-018 classification, a data handling change for the compliance owner. |
| C | No AI on pasted notes. FS-AIC-01 and FS-CAP-07 stay Partial; a baseline change request may be raised by the product owner later (none is raised by F-020). | Smallest build. Storyline C2 ("AI capture on messy notes") is not shown. |

**Recommended default**: A. It is **not applied**, because it needs an approval and would change a control (a target's approved classes). Until it is decided, no note text is sent (FR-004). That is the rule today, not a default.

## Q3 — When is the AI asked for a proposal? (assumed - pending review)

**Question**: Is the proposal requested when the item is created, when its user first opens it, or only when the user asks?

**Why it matters**: it decides how much mailbox content reaches the AI, the cost per item (NFR-AI-09), and whether any work runs without the user present (D19, NFR-SEC-A11).

**Options**:

| Option | Answer | What it means |
|---|---|---|
| A | Once, when the user first opens the item in their signed-in session. The proposal is stored on the item. | Least data sent: items dismissed unopened never reach the AI. The proposal arrives while the user is reading. |
| B | When the item is created (on save, or on the matching request from the signed-in app). | Proposals are ready on first open. Every saved or matched item is sent, including ones the user will dismiss, at a higher cost. |
| C | Only when the user presses "Suggest". | Most control, one more step, and further from FS workflow 8.1 (proposal before the user checks). |

**Recommended default**: A. It is the most restrictive option that still meets FS workflow 8.1, cheapest to reverse, and needs no background work. Applied in FR-002.

## Q4 — How does FS-AIC-05 gate sentiment in this build? (assumed - pending review)

**Question**: FS-AIC-05 says sentiment "shall not be switched on in production until the privacy review has passed", gated by "a go-live checklist item, signed by Evoenergy privacy". F-019 FR-019 gives every capture field the default mode Suggest. What does this build do?

**Why it matters**: sentiment is an opinion about people (DC-09, REG-004). It must be testable on synthetic data without being switched on anywhere real by mistake.

**Options**:

| Option | Answer | What it means |
|---|---|---|
| A | Sentiment starts at Off in every environment. In a simulation environment the administrator may set Suggest. Elsewhere Suggest is refused unless a privacy sign-off (signer, date, reference) is recorded against the setting. | Testable now. It cannot be switched on outside simulation without the sign-off. Adds one recorded field (DC-02 at G3). |
| B | Sentiment is never proposed in this build, even in simulation. | Nothing to gate. FS-AIC-01's sentiment part and the §10.3 sentiment score are untested until a later feature. |
| C | Follow F-019's default (Suggest), and rely on the F-036 go-live checklist alone. | Sentiment would be on by default wherever AI is on, which is weaker than FS-AIC-05's intent. |

**Note (plan feedback 2, item 1)**: option A is narrowed in this build. Outside a simulation environment Suggest is refused whatever sign-off is entered, because no approved source defines a sign-off record yet (DEC-F020-16). In simulation the administrator records the sign-off, and an empty part is a 400. The sign-off no longer unlocks Suggest elsewhere.

**Recommended default**: A. It is the most restrictive option that still lets FS-AIC-01 and §10.3 be tested, and it is cheap to reverse. Applied in FR-023. Note for the plan: this overrides F-019 FR-019's default of Suggest for the sentiment field only.

## Q5 — What does a log row keep when its item is dismissed? (assumed - pending review)

**Question**: FS-CAP-04's acceptance reads: "Dismissed items are not stored beyond the capture item's status and reference." FS-AIC-03's acceptance reads: "Log row exists for every proposed field." Both apply to a dismissed item.

**Why it matters**: it decides whether proposed content (sentiment included) about people is kept after the user threw it away.

**Options**:

| Option | Answer | What it means |
|---|---|---|
| A | Keep each row with outcome Rejected, the field, the user, the time and the capture item reference. Remove the suggested value and source text at dismissal. | Both rules are met. The log still counts every proposal and rejection, but cannot show what a dismissed proposal said. |
| B | Keep the rows in full. | The log is richer, but content of a dismissed item is stored, against FS-CAP-04. |
| C | Delete the rows. | Meets FS-CAP-04 but breaks FS-AIC-03 and IT-11. |

**Recommended default**: A. It is the most restrictive option that meets both texts, and it is cheap to reverse. Applied in FR-016.

assumed=3 open=0 decided=2

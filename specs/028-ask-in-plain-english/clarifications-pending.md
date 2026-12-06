# Clarifications pending — F-028 Ask in plain English and Copilot assistant

Needs input

Written at the specify stage on 2026-12-06 with no person available (`prompts/clarify-headless.md`). Q1 to Q6 carry a default, applied in `spec.md` and marked **(assumed - pending review)**. These are not a person's decisions.

Spec feedback 1 (coordinator agent under DLG-001, 6 Dec 2026, `review/spec-feedback-1.md`): Q1 to Q5 defaults accepted as written (Q3's reader rule is interim, and the compliance owner confirms it). Q6 decided as an interim choice, option A. The marker on FR-027 is replaced. Q6 stays here because the conflict is not settled.

Each default follows step 3: the most restrictive, cheapest to reverse and closest to the approved baseline.

## Q1 — How is the assistant "available in Teams" (FS-ASK-05)?

**Why it matters**: FS §3 places the agent "in the web app's Ask pane, in Teams and in Microsoft 365 Copilot". A Teams chat published straight from the assistant platform would answer without passing through the hub's source check (F-019 FR-004), so a fault in the platform's own trimming could reach the user unchecked.

| Option | Answer | Implications |
|---|---|---|
| A | The Ask pane inside the hub's Teams tab only (the web app as a Teams tab, D10) | Same path, same source check, same tests; no new channel or permission |
| B | A and the assistant published as a Teams chat | Needs its own permission, placement method (FS O10) and evidence; bypasses the hub's check |
| C | Teams chat only | Loses the hub's check in Teams |

**Recommended default: A.** Most restrictive and reuses the F-019 path. B can be added later through F-029 or a follow-up.
**If another option is picked**: B adds a channel, a permission-register entry and a threat-model entry, and the plan needs an ADR.

## Q2 — What does the Ask pane keep of a conversation?

**Why it matters**: Questions and answers can carry restricted content. F-019 decided the hub keeps no question or answer text (Q6 there); the browser is the remaining place it could be kept.

| Option | Answer | Implications |
|---|---|---|
| A | On screen in the open window only; nothing in browser storage; cleared on reload, sign-out or close | No copy anywhere; a user loses the exchange on reload |
| B | Kept in the browser's session storage until sign-out | Survives reload; a copy sits on the device |
| C | A saved history per user | Contradicts F-019 Q6 and D12; needs a store |

**Recommended default: A.** Closest to D12 and F-019 Q6, and cheapest to widen later.
**If another option is picked**: B needs a privacy check of device storage; C needs a change to F-019's decision and a store.

## Q3 — Where is the 90-day question and answer text kept, and who may read it (NFR-AI-13)?

**Why it matters**: NFR-AI-13 **[Proposed]** keeps the text for 90 days for quality review. F-019 left it to F-028 as a platform setting (F-019 OI-10). The text can include restricted content, so who may read it is a privacy and ring-fencing question.

| Option | Answer | Implications |
|---|---|---|
| A | Assistant platform only, in the client environment; 90 days then deleted; only the SRIH Compliance Reviewer role may read it; each read logged | Meets NFR-AI-13; narrowest reader set; hub keeps none |
| B | As A, readable by the hub administrator as well | Hub administrator has no access to business records by default (FS §2.2); widens access |
| C | Keep nothing (0 days) | Most private but does not meet NFR-AI-13 |

**Recommended default: A.** Meets the baseline with the narrowest access. The compliance owner confirms.
**If another option is picked**: B conflicts with FS §2.2; C needs NFR-AI-13 to be changed by its owner.

## Q4 — How many scripted off-topic and opinion prompts prove FS-ASK-07?

**Why it matters**: FS-ASK-07's acceptance says "scripted off-topic and opinion prompts are declined" with no count. The pack has none (**Observed**: pack 2.8.0).

| Option | Answer | Implications |
|---|---|---|
| A | At least 5 of each | Matches the pack's write-attempt count (SYN §9.6); small, reviewable |
| B | At least 10 of each | More coverage; more invented content to review |
| C | At least 15 of each, matching the injection traps | Largest; more review |

**Recommended default: A.** Cheapest, follows an existing pack count, and a minimum can be raised later without breaking tests.
**If another option is picked**: only the generator counts and the count test change.

## Q5 — Where do the suggested questions come from (DR S16)?

**Why it matters**: The suggested questions include client wording (for example "ACT Government"), and BI-02 and D9 say client specifics are settings, not code.

| Option | Answer | Implications |
|---|---|---|
| A | A hub setting with three questions, seeded from the pack, one of them FS-ASK-01's reference question; changed only through the settings that already exist (F-005), nothing new built here (administration screen in F-034) | Client wording is a setting; one setting row |
| B | Fixed in the assistant configuration | Client wording becomes product configuration |
| C | No suggested questions | Does not meet DR S16 |

**Recommended default: A.**
**If another option is picked**: B moves the list into the versioned configuration; C drops part of S16.

## Q6 — NFR-DAT-10 "search by meaning" and global search (interim option A, assumed - pending review)

**Why it matters**: FS-ASK-01 traces to NFR-30 and NFR-34, which map to NFR-DAT-10: "Search shall work across interactions, commitments, issues, risks, stakeholders and positions, by keyword and by meaning." D7 says "MVP AI is Copilot Studio on Dataverse and SharePoint; no separate AI index". The roadmap also says F-013 handed "global and meaning search" to F-028, and asks for a G02 report before F-028's plan. The brief names only FS section 6.13.

Sources quoted:
- NFR-DAT-10 @ NFR v1.5: "Search shall work across interactions, commitments, issues, risks, stakeholders and positions, by keyword and by meaning."
- D7 @ FS v1.5: "MVP AI is Copilot Studio on Dataverse and SharePoint; no separate AI index."
- Roadmap: "G02 before F-028 plan (proposed): NFR-DAT-10 'search by meaning' against 'no separate AI index in MVP'."

| Option | Answer | Implications |
|---|---|---|
| A | F-028 meets "by meaning" through the Ask pane only (the assistant over Dataverse and SharePoint, no separate index). Keyword global search across the six record types goes to another carrier named at replanning | Stays inside FS §6.13; no new index; global search box still needs a carrier |
| B | F-028 also builds the header's global keyword search across the six record types | Adds scope beyond the brief; no conflict with D7 |
| C | F-028 builds a meaning-based search box with its own index | Conflicts with D7; needs a decision and an ADR |

**Decision (interim, spec feedback 1, 6 Dec 2026): option A.** It is the least intrusive option and conflicts with neither source. Nothing here builds an index, so it is cheap to reverse. Keyword global search across the six record types has a proposed carrier, F-051 (US6, the Ctrl-K command bar "for search and quick create"), labelled **Proposal** P-04 in the spec; the product owner confirms or names another carrier at replanning.
**Owner**: the product owner with the architect. **G02 report before G5**; the draft is `review/G02-NFR-DAT-10-vs-D7.md`. The spec decides nothing beyond the interim.
**If another option is picked**: B adds the global keyword search to F-028 (scope beyond the brief); C adds an index that D7 rules out and needs an ADR.

## Decisions table

| Q | Default applied | Why | What changes if another option is picked |
|---|---|---|---|
| Q1 | Ask pane in the Teams tab; no Teams chat | Keeps the hub's source check on every path | A new channel, permission and threat entries |
| Q2 | On screen only; nothing kept | D12 and F-019 Q6 | Device storage or a store to assess |
| Q3 | Platform keeps text 90 days; Compliance Reviewer only; reads logged | Meets NFR-AI-13 with narrowest access | Wider readers or a baseline change |
| Q4 | At least 5 off-topic and 5 opinion prompts | Follows the pack's write-attempt count | Counts in the generator and its test |
| Q5 | Suggested questions as a setting, three seeded | Client wording is a setting (BI-02, D9) | Moves the list or drops S16 suggestions |
| Q6 | Option A, interim (assumed - pending review) | Least intrusive; conflicts with neither source; F-051 proposed for keyword search | B adds scope; C conflicts with D7 and needs an ADR |

assumed=6 open=0

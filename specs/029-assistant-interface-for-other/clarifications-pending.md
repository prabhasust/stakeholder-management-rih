# Clarifications pending — F-029 Assistant interface for other assistants

Ready for review

Q1 to Q5 were decided at spec gate pass 1 on 2026-12-08 (`review/spec-feedback-1.md`, "Decision SF1": product owner, who is also security lead and, under the single-approver waiver, compliance owner). Q6 to Q8 arose while applying that decision. Q7 was decided at pass 2 (`review/spec-feedback-2.md`, "Decision SF2", with B2's fixed class list). Q6 and Q8 each carry a default, applied in `spec.md` and marked **(assumed - pending review)**. These two are not a person's decisions.

## Q1 — What may the interface return, given SYS-018's approved data classes? — DECIDED: A

Catalogue SYS-018 lists `data_classes: ["general", "sensitive"]` (NFR-INT-08), while FS-ASK-05 and IT-16 ask for the same answer in each place.

| Option | Answer | Status |
|---|---|---|
| A | A reply carrying any class not approved for SYS-018 is replaced by the fixed "ask in the hub" message | **Decided (SF1)**; architect consulted. IT-16 parity holds only for `general` and `sensitive` answers |
| B | The catalogue owner adds `general-personal` for SYS-018 | Open for a later decision by the catalogue owner |
| C | Send the same reply as the Ask pane, whatever its class | Open for a later decision by the catalogue owner |

## Q2 — Which assistants are approved in this build? — DECIDED

**Decided (SF1)**: the assistant client mock's identities only. Microsoft 365 Copilot is **not** listed; a person adds it later, once NFR-AI-11, NFR-AI-12 and an E09 review are recorded (MS-29). No local agent is listed. The list is not editable at run time; it changes only through a reviewed code or configuration change (FR-010).

## Q3 — How many questions does the CON-18 question set hold? — DECIDED: 20

**Decided (SF1)**: 20 in the Local pack too (SYN §8.3). SF1 B6 adds minimum counts (FR-017; values in Q8).

## Q4 — Does the AI query entry record which assistant asked? — DECIDED: yes

**Decided (SF1)** (FR-015; ADR and G3 change request, OI-05).

## Q5 — What about the reply text the other assistant keeps? — DECIDED

**Decided (SF1)**: the hub keeps nothing; the compliance owner decides what the other assistant may keep, and CON-18 stays simulated until then (FR-012, OI-04).

## Q6 — How do F-019's `restricted` field labels bear on the class rule? (assumed)

**Why it matters**: SF1 B2 says F-019's labels (`answerText`, titles and links `restricted`) are respected and "the rule may only raise a class, never lower one". If a reply takes its class from those field labels, every answer is `restricted` and blocked. That cannot be meant together with SF1 B1 (parity for `general` and `sensitive` answers) and B6 (a minimum of fully answered replies).

| Option | Answer | Implications |
|---|---|---|
| A | The labels stay unchanged, in F-019's contract and on the same fields of CON-18's, as what a field **may** hold. What a reply **does** hold is worked out by FR-007, whose steps only raise a class | Consistent with B1 and B6 |
| B | The labels are the floor of every reply's class | No answer is ever delivered; FR-017's "fully answered" counts, SC-002 and Story 1 scenarios 1 and 2 are removed |

**Recommended default: A.**
**Reviewer note**: A is less restrictive than the literal words of B2. Please confirm it, or pick B.

## Q7 — How is the incoming question's class judged? — DECIDED (SF2)

**Decided (SF2, B7)**: the question and the reply are both checked for a person's name against only the people the asking user may open, read as that user. No wider read and no service-identity read. A question naming such a person gets "ask in the hub" and never reaches the assistant. For a user who may not open a person, a question naming that person and one naming an invented person get identical replies. The match is a full name or a recorded alternative name, ignoring case; anything beyond is a stated limit under OI-08 (FR-007).

## Q8 — Minimum counts, and canaries that can be delivered (assumed)

**Why it matters**: SF1 B6 asks for minimum counts, including questions citing a canary in a `general` or `sensitive` item the user may open. SYN §9.6 places its 40 canaries only in restricted or ring-fenced items. **Observed**: pack 2.10.0 has one extra marker on a `sensitive` hub-wide risk and none on a `general` item outside the ring-fenced scope that the author found.

| Option | Answer | Implications |
|---|---|---|
| A | Extra "delivery markers", built by script, in `general` and `sensitive` items outside the ring-fenced scope; the 40 canaries unchanged. Counts: 5 write, 5 out-of-scope, and of the other 10 at least 6 fully answered (1 `general` and 1 `sensitive` marker), at least 3 "ask in the hub" (one per cause) and at least 4 spanning scopes and levels | Meets B6 without changing SYN §9.6 |
| B | Move some of the 40 canaries into `general` or `sensitive` items | Breaks SYN §9.6's placement rule |

**Recommended default: A.**
**If other counts are wanted**: only FR-017 and SC-009 change.

assumed=2 open=0

# Privacy and automated-decision assessment (D12): Assistant interface for other assistants (F-029)

**Needs input.** Drafted for the compliance owner, who decides (§8). Nothing here is a decision. The obligations `REG-003`, `REG-004` and `REG-006` are candidates only.

## 1. Feature and purpose

Lets an approved assistant (later Microsoft 365 Copilot or a local agent; in this build only the mock) ask the hub's assistant on a user's behalf, with that user's permissions, read-only (FS-ASK-05, FS-ASK-06, CON-18).

## 2. Information about people

| Data | Class | Handling |
|---|---|---|
| Question text | up to `restricted` (label) | Accepted only if it names no person the user may open (IFC-10). Never kept, logged or echoed |
| Reply naming a person, or citing interactions, people, links or relationship assignments | `general-personal` | **Not sent**: `ask_in_hub` (RCL-03, RCL-08) |
| Assessments (opinion) | `opinion` | Not sent (RCL-04) |
| Restricted or ring-fenced content | `restricted` | Not sent (RCL-01, RCL-02) |
| Person names used by the name check | `general-personal` | Read as the user, once per request, held only for the request. The names are never logged. The read is a list read through F-006, so F-006 writes its normal read entry for the person rows returned (their record ids, no names, and no AI query entry; NCK-07). Bounded at 50 pages or 5,000 ms (NCK-06); a read that does not finish is a failed read, never a partial match |
| AI query entry | `security` | User id, time, record ids, outcome, request id, asking assistant's client id; no text |

**The trade-off accepted at G2 (named here as the approval note requires).** The name check matches only people the **asking user may open** (Decision SF2 B7). A source title that names a person the user may **not** open is therefore not caught. If that source is one the user may open, for example an organisation record whose title holds a hidden person's name, the title is delivered to the other assistant. The hub's own access rule still applies, because the user may open that record in the hub. The added risk is that the name leaves the hub into a system that is not approved for `general-personal`. This is residual risk R-29-02.

**The stated limit (OI-08)**:
- only full names are matched;
- no alternative names are recorded in this build (DEC-F029-05);
- given or family names alone, misspellings and nicknames are not caught (R-29-01).

## 3. Who sees it, and where

The asking user, through the other assistant. The other assistant's operator (Microsoft, or a local agent's owner) processes the reply. In this build that is the mock only, with synthetic data.

## 4. Where it goes

- Out of the hub into SYS-018: `general` and `sensitive` content only.
- The catalogue records SYS-018's residency as `<must be Australia>`, and it is not recorded yet. Sandbox and live are refused until it is (FR-012, FR-026).
- The hub sends nothing on its own (FR-011).

## 5. Automated-decision relevance

None is new. The hub decides only whether to deliver a reply (a fixed rule, RCL), not anything about a person. The assistant's answers are labelled as AI-generated, with sources (FS-AIG-03). `REG-004` is a candidate because the reply reaches a second AI system that may reword it (R-29-03).

## 6. Individual rights and notice

- Unchanged from F-019 and F-028: the entries are kept as audit records.
- A person named in a hub record is not exposed through the interface beyond the residual risks above.
- The notice that answers in Copilot may be limited is the fixed `ask_in_hub` message.

## 7. Open questions for the compliance owner

| Id | Question | Default applied | Gate |
|---|---|---|---|
| OI-04 | What may Microsoft 365 Copilot or a local agent keep of a reply, and for how long? Does `REG-006` apply? | Sandbox refused until recorded (`CON18_KEEPING_DECISION`) | Before sandbox |
| OI-08 | Is the name-check limit (R-29-01) acceptable outside simulated mode? | Simulated only | Before sandbox |
| R-29-02 | Is delivering a title that names a person the user may not open acceptable, as accepted at G2? | As accepted | Confirm at G3 |
| PRV-29-01 | Is the client id of the asking assistant on the entry acceptable personal information about the user's tool use? | Recorded (Decision SF1 Q4) | G3 |

## 8. Decision (compliance owner only)

Not filled by the author.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/obligations-register.yaml` | 2.4.0 | `57fa401f20fb` |
| `specs/029-assistant-interface-for-other/review/spec-feedback-2.md` | 2026-12-08 | `f568bf71a300` |
| `governance/approvals/029-assistant-interface-for-other/G2.yaml` | 2026-12-20 | `97adbe359aad` |

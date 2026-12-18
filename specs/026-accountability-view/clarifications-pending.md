# Clarifications pending — F-026 Accountability view

**Needs input.** These questions were raised at specify on 10 Dec 2026, with no person available (`prompts/clarify-headless.md`). Each has a recommended default, which is applied in `spec.md` and marked `(assumed - pending review)`. Nobody has decided any of them. The reviewer confirms or changes each at G2.

## Q1 — How does the view hold issues before the issues feature is built?

**Question**: FS-ACV-01 puts issues, commitments and risks in one view. The issues feature (F-022) is not built yet: the baseline gives no issue statuses (FS 8 has lifecycles for commitments and risks only), and there is no issue page. F-026 depends only on F-021 in `features.yml`. How should the view treat issues now?

**Why it matters**: Issues are a third of what the view shows. Statuses drive the open and closed rule, the status filter and the board column. A card that links to a page that does not exist is a dead end.

**What the record store holds today (Observed)**: the F-005 issue table holds status as free text of at most 50 characters, and a responsible person. The records seed stores "open" in 256 issue rows and "closed" in 4.

| Option | Answer | Implications |
|---|---|---|
| A (default) | Show the issues already in the record store, with title, owner and status. An issue counts as closed when its stored status is "closed", and as open otherwise. When F-022 sets the issue statuses, the view follows its rule. An issue card links to the issue page once F-022 provides it, and until then is not a link | Meets FS-ACV-01 now. F-022 later plugs in its statuses and page, with no other change here. Closest to the baseline, and cheap to reverse |
| B | Show commitments and risks only. Issues join when F-022 is merged | FS-ACV-01 is only partly met. F-022 takes on work its brief does not name, and the roadmap owner must update `features.yml` |
| C | Wait: add F-022 as a dependency and do not build F-026 until it is merged | Delays the view. Changes the roadmap (`features.yml`, human-owned) |
| D | F-026 defines the issue statuses itself | Takes a decision that belongs to F-022 (FS 6.7). F-022 would have to follow it or change it |

**Recommended default**: A. It meets the baseline requirement now and decides nothing on F-022's behalf. It reads only what is already stored.

## Q2 — What are the board's columns, and can a card be moved?

**Question**: FS-ACV-02 asks for "a card board by status", but the three types have different statuses. Commitments are Open, In progress, Done or Cancelled, with Overdue worked out (F-021). Risks are Open or Closed (F-023). Issues follow Q1. What columns does the board have, and may a user change an item's status by moving its card here?

**Why it matters**: The columns decide where each card sits, and so what the answer key expects. A board that moves cards changes status for three types, each with its own rules: a closure note for Done (BRU-07), no closing while escalated (F-023 FR-006), and issue statuses not yet set.

| Option | Answer | Implications |
|---|---|---|
| A (default) | Columns Open, In progress, Overdue, Closed. Commitments follow F-021 FR-019, with Done in Closed and Cancelled in no column. Risks go in Open or Closed, and issues in Open or Closed (Q1). The board is read-only, and each card opens its record | One rule for every type, reusing F-021's commitment rule. No second place to change status, so the three features' rules are not copied. Cheapest to reverse |
| B | The same columns, with cards movable where the user may update. Each move applies that type's rules (closure note, escalation check) | Copies F-021's and F-023's change rules into a second screen, adds write routes, and needs issue rules that do not exist yet |
| C | One lane per type (issues, commitments, risks), each with that type's own statuses as columns | No shared status meaning across types. Three boards on one screen, which is harder to read and harder to use by keyboard |

**Recommended default**: A. FS-ACV-02 asks for a board "by status" and names what the cards show; it does not ask for moves. A read-only board is the most restrictive choice.

## Q3 — "By owner", "for a stakeholder", and counts per owner

**Question**: S12 says the view shows items "by owner", and FS-ACV-01's acceptance is to answer "who owns what" for a stakeholder. Three things need settling:

- Should the list be grouped by owner?
- Should a group show how many items that owner holds?
- Does "stakeholder" include an organisation?

**Why it matters**: A count of items per owner, or owners ordered by how much they hold, is a workload measure about a named hub user. The data classification standard (DC-09) says a feature that scores, ranks or profiles a person is flagged and needs a privacy and automated-decision assessment (D12, REG-004) before G3. The stakeholder rule decides which items the filter brings in.

| Option | Answer | Implications |
|---|---|---|
| A (default) | Group by owner, in owner-name order. Each heading names the owner and holds no count. The stakeholder filter takes one person or one organisation; an organisation brings in items linked to any of its people, each once, as F-014 lists them | Answers "who owns what" with no per-person measure, so no D12 is needed. The organisation rule matches the person and organisation pages (F-014 FR-003, FR-004) |
| B | Group by owner with a count per owner, with an option to sort owners by count | Gives a workload view. Triggers the D12 assessment and REG-004 before G3, and the security lead's review |
| C | No grouping. A flat list with an owner column and owner filter only, and the stakeholder filter for people only | Simpler, but "by owner" (S12) is weaker and organisations are not covered |

**Recommended default**: A. It is the most restrictive choice, and it meets S12 and FS-ACV-01 without measuring people.

## Q4 — Due date on issue and risk cards

**Question**: FS-ACV-02's cards show "type, title, owner, due date". FS 5.2 gives commitments a due date, but issues and risks have none. The design reference proposes a "Next review date" for issues and risks, but F-023 Q5 (accepted) did not add one for risks. What should an issue or risk card show?

**Why it matters**: Adding a date field is a schema change, which needs an ADR, DC-02 classification and a G3 change request, and touches F-022 and F-023. Showing another date (for example "escalated on") under the label "due date" would mislead.

| Option | Answer | Implications |
|---|---|---|
| A (default) | A commitment card shows its due date. An issue or risk card shows "No due date" in words. No field is added, and only commitments can be overdue or due soon | Meets the card's content with honest wording. No schema change. Consistent with F-023 Q5 |
| B | Add a due date (or next review date) to issues and risks | Schema change across F-005, F-022 and F-023 (ADR, DC-02). Reopens F-023 Q5 |
| C | Leave the due date off issue and risk cards entirely | Cards of different types have different shapes; FS-ACV-02's list is not met for those types |

**Recommended default**: A. It adds nothing, is cheap to reverse, and keeps to the decision already made in F-023.

---

assumed=4 open=0

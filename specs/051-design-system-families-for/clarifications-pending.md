# Clarifications pending — F-051 Design system families for work items and the feed

**Needs input.** Raised at specify, 7 Dec 2026, with no person available (`prompts/clarify-headless.md`). Each
default below is applied in `spec.md`, marked `(assumed - pending review)`. None is a person's decision. The product
owner confirms or changes each one at G2.

## Q1 — Which four highlight facts does a position show?

**Why it matters**: F-050 analysis C4. Design reference §5 sets header facts for issue, commitment and risk, none for a
position, so FR-001 cannot be tested for positions (S10, F-022).

| Option | Answer | Implications |
|---|---|---|
| A (default) | Status, Owner, Issue it belongs to, Next review date | All four are position fields in FS 5.2 and are on the S10 card; the review date carries FS-POS-07 |
| B | Status, Owner, Approver, Next review date | Puts approval in view; the issue link moves to the body |
| C | Leave positions without a highlights panel until F-022 | FR-001 untestable for positions; F-022 designs its own header |

**Recommended default**: A. Closest to the baseline (FS 5.2, S10, FS-POS-07), cheapest to change (one row).

## Q2 — May the word "rating" appear?

**Why it matters**: F-050 analysis C5. F-050 FR-063 bans a score, grade or rating of a person or relationship, and its
word scan flags "rating". FS-RSK-01 and design reference §5 give a risk a rating.

| Option | Answer | Implications |
|---|---|---|
| A (default) | Only as a risk's rating (risk header fact, matrix, risk table), never beside a person, organisation or relationship | The word scan gets an allow-list limited to risk patterns |
| B | Never; call it "Risk level" | Departs from FS-RSK-01 and design reference §5 wording |

**Recommended default**: A. Keeps the baseline words and the F-050 ban both intact.

## Q3 — How deep do threaded notes go?

**Why it matters**: FR-009 asks for "threaded notes under an entry" with no depth; deep threads are harder to read,
navigate by keyboard and mask.

| Option | Answer | Implications |
|---|---|---|
| A (default) | One level: notes under an entry, oldest first, with their count; no reply to a note | Simplest, flat for screen readers; F-035 can ask for more later |
| B | Two levels | More structure; more keyboard and announcement rules |
| C | Unlimited | Not recommended for accessibility |

**Recommended default**: A. Most restrictive and cheapest to widen later.

## Q4 — Where does the BRU-14 reminder show, and in what words?

**Why it matters**: BRU-14 says "the form shows this reminder". The coordinator moved it to F-051's composer
(`moved-to-F-051.md`, 7 Dec 2026). The baseline gives the rule, not the words.

| Option | Answer | Implications |
|---|---|---|
| A (default) | In the composer, in words, every time it is open for "Log an interaction" or "Add a note": "Keep what you write about people professional and factual." F-025's sentiment form is F-025's | Covers every place F-051 lets a person write about people |
| B | Only when the entry holds a sentiment or stakeholder-views field | Depends on the owning feature's fields; less consistent |
| C | Out of F-051; F-016 and F-025 show it | The composer ships without the reminder |

**Recommended default**: A. Most protective, presentation only.

## Q5 — What does a board column show when it holds more cards than fit?

**Why it matters**: FE-12 forbids loading an unbounded set; F-050's edge case said "paged or links to the matching
table" without choosing.

| Option | Answer | Implications |
|---|---|---|
| A (default) | The first page of cards (F-013 page size), then "Show all <n> in the table", opening the table twin filtered to that column | One paging rule shared with lists; nothing unbounded |
| B | Paging controls inside each column | More controls per column; harder by keyboard |
| C | Load more on scroll | Not allowed without a bound (FE-12) |

**Recommended default**: A.

## Proposal carried, not a question

P-01 (F-050 FR-049 Proposal): under 768 CSS pixels a board or matrix opens in its table twin. Applied in FR-018; the
product owner confirms at G2.

assumed=5 open=0

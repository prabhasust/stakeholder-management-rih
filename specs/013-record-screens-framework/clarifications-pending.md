# Clarifications pending — F-013 Record screens framework

Raised at specify, 2026-12-04, with no person available. Each default below is applied in `spec.md`
and marked `(assumed - pending review)`. None is a person's decision. The product owner confirms or
changes each one at G2. Defaults were chosen as the most restrictive, cheapest to reverse and closest
to the approved baseline (`prompts/clarify-headless.md` step 3). No `[NEEDS CLARIFICATION]` marker
is left in `spec.md`: a safe default exists for each question.

## Q1 — Does F-013 add backend doors that read records, or only the conventions?

**Why it matters**: The brief asks for "the matching conventions for the backend's record
interfaces" so that each MVP feature "adds content rather than plumbing". Merged features already
hand the HTTP read routes to F-013: F-005's plan says its records gateway has "no HTTP route; F-013
adds routes", and F-006's ring-fencing assessment lists "Read by id ... HTTP routes F-013". Without
read doors, the list, record page and search building blocks cannot be proved over pack records
through the start path (constitution 1.4.0 P10).

| Option | Answer | Implications |
|---|---|---|
| A | Three generic read doors for the tables the record store holds: paged list, one record by identifier, keyword search; each request decided by F-006 | Matches the hand-offs in F-005 and F-006; adds three record surfaces (D14, access probe); every MVP feature reuses them |
| B | No doors; conventions only; each MVP feature adds its own read doors | Each feature rebuilds paging and search plumbing (against the brief); the building blocks cannot be proved end to end here |
| C | Read doors per table, added only when a module feature names the table | Brings record types into this feature; out of scope by the brief |

**Recommended default**: A. **Applied** in FR-032, Story 2, Story 3, Story 6. Owner: product owner, with the security lead (new record surfaces).
If B: FR-032 is removed, Stories 2 and 3 are proved in component tests only, and the first start-path proof moves to F-014. If C: the brief's out-of-scope line would need changing.

## Q2 — Does F-013 add generic doors that write records (create, change, archive)?

**Why it matters**: The brief names "idempotent writes" as a convention, and F-005 told F-013 to
prevent a double submit and handle several single-record calls. But a generic write door over every
table would let a record be changed before the feature that owns its business rules exists (for
example locked approved positions, BRU-04, or a closure note, BRU-07), weakening NFR-SEC-D06.

| Option | Answer | Implications |
|---|---|---|
| A | No generic write door. F-013 delivers the write conventions and the form, proved end to end through the start path against a write door a merged feature already serves (for example F-006's), with the records mock in each fault mode | Most restrictive; no control weakened; no new surface; each MVP feature adds its own write doors with its rules |
| B | Generic write doors for every table, access decided by action through F-006 | Least plumbing later, but a table can be changed with none of its business rules until its feature lands |
| C | Generic write doors, each table refused until its owning feature switches it on | Safe, but adds a switch-on setting and leaves the doors unproved here unless one table is switched on for proving |

**Recommended default**: A. **Applied** in FR-028 and Story 4. Owner: product owner, with the security lead.
If B or C: FR-028 changes, a D14 row is added for each write door, and the access probe must run them.

## Q3 — How many records does one list page show?

**Why it matters**: No baseline document sets a page size. The record store port (F-005) accepts 1
to 100; API-07 requires a stated maximum. The answer key's page split depends on the number.

| Option | Answer | Implications |
|---|---|---|
| A | 25 by default, held as a setting; a caller may ask for 1 to 100 | Short pages load fast (NFR-PERF-02); reuses F-005's limit; the client may change the default without code |
| B | 50 by default | Fewer page turns; heavier pages |
| C | 100 (the maximum) | Fewest page turns; slowest pages and most request use (NFR-PERF-10) |

**Recommended default**: A. **Applied** in FR-009, Story 2 scenario 1, FR-040. If B or C: the answer key's page split changes; nothing else.

## Q4 — What does "search" mean in this feature?

**Why it matters**: FS §9.3 puts a global search in the Header, and F-005 left search by meaning to
F-028. The brief names "filter and search components".

| Option | Answer | Implications |
|---|---|---|
| A | Keyword search inside one list, over the fields the list marks searchable, keyword 1 to 100 characters (F-005 port limit) | Stays inside the brief; reuses F-005's search; global and meaning search stay with F-028 |
| B | Also the global Header search across all tables | Overlaps F-028; a new cross-table surface |

**Recommended default**: A. **Applied** in FR-012, Story 2 scenarios 5 and 6. If B: a Header search surface moves here from F-028 and needs its own D14 row.

## Q5 — Is a list's filter, sort, search and page kept in the browser's address?

**Why it matters**: Keeping them in the address lets a person share or bookmark a view, but FE-17
says no record data or personal data in the URL, and a filter or search term can hold a person's name.

| Option | Answer | Implications |
|---|---|---|
| A | Not in the address; kept for the session so returning to the list restores the view | Meets FE-17; no shareable views |
| B | In the address | Shareable views; a name typed into search could end up in browser history and logs |
| C | Only non-personal values (sort, page) in the address | Partly shareable; two places hold view state |

**Recommended default**: A. **Applied** in FR-015, Story 2 scenario 9. If C: sort and page move to the address.

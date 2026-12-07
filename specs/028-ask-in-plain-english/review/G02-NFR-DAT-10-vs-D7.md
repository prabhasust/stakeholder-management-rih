Needs input

# G02 conflict report (draft) — NFR-DAT-10 against D7 — F-028

Draft written by the agent on 2026-12-06 after spec feedback 1. Owner: the product owner with the architect. Due: before G5. The spec does not decide this conflict beyond the interim below.

## 1. The two texts

| ID | Source | Text |
|---|---|---|
| NFR-DAT-10 | NFR v1.5 | "Search shall work across interactions, commitments, issues, risks, stakeholders and positions, by keyword and by meaning." (MVP; traced from NFR-30 and NFR-34) |
| D7 | FS v1.5 | "MVP AI is Copilot Studio on Dataverse and SharePoint; no separate AI index" |

Related: the roadmap says F-013 handed "global and meaning search" to F-028 and asks for a G02 report before F-028's plan. The F-028 brief names only FS section 6.13.

## 2. Why they pull apart

"By meaning" search usually needs an index of meaning (embeddings) held apart from Dataverse and SharePoint. D7 rules out a separate AI index in the MVP. Keyword search needs no such index.

## 3. Interim choice (spec feedback 1): option A

- F-028 meets "by meaning" through the Ask pane only: the assistant over Dataverse and SharePoint, no separate index (spec FR-027).
- Nothing in F-028 builds an index, so the choice is cheap to reverse.
- Keyword global search across the six record types is not built in F-028. **Proposal** P-04: F-051 (US6, the Ctrl-K command bar "for search and quick create") carries it. The product owner confirms or names another carrier at replanning.

## 4. What the other options would add

| Option | What it adds | Cost of choosing it |
|---|---|---|
| B: F-028 also builds the header's global keyword search across the six record types | A search box and query path over six record types, with the access rule applied to every result; its tests and synthetic data | Scope beyond the brief; pushes F-028 toward the task cap; overlaps F-051's command bar. No conflict with D7 |
| C: F-028 builds a meaning-based search box with its own index | An index of record and document content, kept in step with the records, with the access rule and sensitivity carried into it; a cost model; a threat model; residency checks | Conflicts with D7; needs a recorded decision, an ADR and a G3 change request; widens the data held outside the system of record |

## 5. Decisions needed

1. Product owner with architect: confirm A as final, or choose B or C. Name the carrier of keyword global search (F-051 proposed).
2. If D7 is to change, the owner of D7 records that decision; the spec follows it.

## 6. Status

Open. Interim option A applied in `spec.md` (FR-027, OI-01, P-04) and marked "(assumed - pending review)".

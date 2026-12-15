# ADR-F024-03 — Document links: a record-link table, person links as today, topics as an association

**Status**: Proposed (G3). **Owner**: architect. **Source**: spec A-04; FR-007, FR-009 to FR-012; G2 carried item
(one rule for a person link); research R-03. **Schema change**: yes (CR-F024-01 parts B and C).

## Context
FS-DOC-02: a document links to several records and to people. `srih_link` joins a person to an artefact with one role.
Only interaction-to-document exists for records (`srih_interaction_document`).

## Decision
- New child table `srih_documentlink` (`document`, `linkedTable`, `linkedRecord`; `child-of:srih_document`; ended by
  archive), for organisation, interaction, commitment, risk, issue and position. Same scope and same sensitivity as the
  document (backend rule; store copy RS-26).
- A person is a parent kind but is linked afterwards **only** through `srih_link` with a role, never through
  `srih_documentlink`; the same scope-and-sensitivity rule applies to the person (FR-009, FR-010; SCH-01).
- Topics: relationship `documentTopics` (`srih_document_topic` → `srih_topics`), the F-016 association pattern.
- F-016 and F-018 keep writing `srih_interaction_document` for their own readers; F-024's readers use the parent column
  and `srih_documentlink` only (one definition of "linked to a record" for F-024).

## Consequences
Documents tab reads: parent query, link query, documents by `whereIn`, person links for people and the role filter.

## Alternatives
One generic link table (forks `srih_link`'s role rule); topic ids in text (no integrity); reusing
`srih_interaction_document` for every kind (six many-to-many relationships and their port changes).

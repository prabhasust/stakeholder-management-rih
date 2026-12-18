# ADR-F033-05 — OneNote pages stay in OneNote until their owner confirms

**Status**: Proposed (architect decides at G3; privacy and compliance owner consulted). **Source**: FR-017 to
FR-021, FR-042; FS-MIG-05; FS-CAP-04; Q1; A-03, A-04; D12; constitution P8, P20.

## Context
Personal meeting notes may hold opinions about named people. Q1 keeps content only on confirm. The connector may hold
no copy (CF-04). "Imported once" must hold whoever runs the import (A-03).

## Options considered
1. **Copy page text onto the capture item at import** — keeps personal notes before anyone looks; dismissed items
   would need emptying.
2. **Reference only; read the page as its owner when needed (chosen)**.

## Decision
Option 2. The capture item holds `sourceType: onenote-page`, the page id, title and changed time (CR-F033-03). The
text is read through CON-06 as the owner when the item is opened and again on confirm, then stored once as a document
linked to the interaction (CON-05, `hubDocumentId` from the capture item id). Because only the owner can reach a page
(owned notebooks only), "imported once" is checked over the owner's own capture items, read as the owner — no
cross-user lookup, no service identity.

## Consequences
- A page changed after import is not re-imported (A-03); a page deleted in OneNote before confirm cannot be confirmed
  (`not_found`, the user is told).
- The page is read twice (open, confirm); CON-06 calls are per user action only.

## Reversal
Adding a copy later needs the Q1 option B decision.

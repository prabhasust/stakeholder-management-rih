# ADR-F016-09 — The store answers whether a link is hidden; the hub then refuses

**Status**: Proposed. Built in simulated mode only. The PR gate (pass 2, 8 Dec 2026) left it Proposed: it is an
elevated read inside the store, a security control that DLG-001 does not delegate, so the architect and security lead
decide it (OI-F016-21). **Source**: FR-019, FR-021; PR gate decision 4, 8 Dec 2026; CR-F016-09.

## Context
A link takes the stricter level of its person and its interaction, so an editor may not be able to read it. As the
signed-in user the hub then cannot count that person for the confirm rule or move the link's date. The PR gate refused a
service identity and decided: refuse such a confirm or date change. To refuse it, the hub must know the link is there.

## Decision
The store answers one yes or no question, as the signed-in user: does this interaction have a link in use that you may
not read? On yes the hub refuses with one fixed sentence.

## Options considered
1. **The yes or no question (chosen)**: no new identity; the answer reveals no more than the refusal itself.
2. A rule inside the store that refuses the write: the hub's own confirm check would run first and could answer with a
   different message.
3. A service identity that reads all links: refused at the PR gate (a new privileged identity).
4. A link count kept on the interaction: a schema change, and wrong as soon as a count and the links drift apart.

## Consequences
The real store would need a rule that can see every link while answering only yes or no (OI-F016-21). Until the decision
the connector does not ask in sandbox or live mode, and a confirm or date change there is refused as unavailable.

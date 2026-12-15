# ADR-F016-09 — The store answers whether a link is hidden; the hub then refuses

**Status**: Accepted, with conditions (DEC-F016-CR09, 8 Dec 2026: the product owner, who is also the security lead under
WVR-001). Built in simulated mode only. **Source**: FR-019, FR-021; PR gate decision 4, 8 Dec 2026; CR-F016-09.

Conditions: (1) yes or no only, never names, counts or ids; (2) every call is written to the access log; (3) the security
lead reviews the Dataverse rule before it is built; (4) a person tests it in sandbox before any live use; (5) simulated
mode stays as built. Conditions 3 and 4 are open.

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
The real store needs a rule that can see every link while answering only yes or no. Until conditions 3 and 4 are met
the connector does not ask in sandbox or live mode, and a confirm or date change there is refused as unavailable. Each
question the hub asks adds one access-log entry (condition 2).

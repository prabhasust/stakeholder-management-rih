# ADR-F015-03 — The store also answers whether a hidden link has no role

**Status**: Built in the mock at the implement stage (11 Dec 2026); was Proposed at plan stage. **Not proved on the real store** (DEC-F015-02: see `evidence/sandbox-handoff.md`). Approval stays with its approvers at G5. **Decides OI-F015-04.** Approvers: architect and security lead at G3 (the product
owner holds the security lead role under WVR-001). **Source**: FR-012, Story 4 sc. 3, SC-003; ADR-F016-09; research R-09.

## Context
FR-012 case (b): a draft holding a stored link with no role to a person its owner can no longer open must be refused
with the missing-role sentence, naming and counting nobody. F-016 already asks the store, as the signed-in user, one
yes-or-no question (`srih_HasHiddenLinks`, ADR-F016-09) and on "yes" refuses with its hidden-people sentence. So the
confirm is already refused; the sentence is wrong for case (b), and the hub cannot tell case (b) from any other hidden
link.

## Decision
`srih_HasHiddenLinks` returns a second boolean, `HasHiddenLinksWithoutRole`: true when at least one active link of the
interaction is one the caller may not read **and** has no role. The confirm checks, in order (data-model §6): C1 missing
role (visible link with no role, shown pending suggestion, or `HasHiddenLinksWithoutRole`) → "Each person needs a role
before you can confirm. Add the missing roles."; C2 any other hidden link → F-016's sentence; C3, C4 F-016's person
rules. The record-store contract change is CR-F015-03 part B.

**ADR-F016-09's conditions apply unchanged**: yes or no only (no names, counts or ids); every call written to the
access log; the security lead reviews the Dataverse rule before it is built; a person tests it in sandbox before any live
use; simulated mode as built. Until conditions 3 and 4 are met the connector does not ask outside simulated mode and the
confirm is refused there as unavailable (503).

## Options considered
1. **A second yes or no on the existing question (chosen)**: no new identity, no new call, reveals only what the
   required sentence says.
2. A service identity that reads every link: refused at F-016's PR gate.
3. Drop case (b): the hub never creates such a link (FR-011), but G2 kept the case so the confirm fails closed.
4. Answer F-016's hidden-people sentence for case (b): breaks FR-012's "one same sentence" for missing roles.

## Consequences
The real store's rule must see every link and answer two booleans. Each confirm still writes one access-log entry for
the question (no extra call). Recorded for the security lead as DEC-F015-02.

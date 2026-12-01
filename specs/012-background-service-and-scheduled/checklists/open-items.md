# Open items (F-012 plan gate)

Items that stay open after plan feedback 1. None is marked as satisfied.

| ID | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| DEC-F012-02 | Durable home for run history, item progress and held-aside items (affects P11 durable evidence, P20, NFR-AVL-12) | a) Service Bus queue and dead-letter queue, run history to the Azure Monitor workspace; b) new operational store (radar hold); c) Dataverse through a service-identity connector (catalogue change) | a) | Architect with the compliance owner | G3 of F-011 |
| OI-01 | SYS-011 lists `general` in this branch (on the base branch in `bdacbb6`) | Rebase on `chore/sdd-factory-setup` | Rebase before tasks; then run `npm run generate` and `npm run validate` again (other features also extend the generator) | Product owner, architect | Before G4 |
| OI-02 | Confirm the copied Power Automate interface (addresses, fields, paging, error body, client tracking identifier, no change notifications, least permission) against the vendor's documentation | A person checks before sandbox mode | Check against current Microsoft documentation | Architect (product owner under WVR-001) | Before sandbox mode; carried to F-036 |
| DEC-F012-01 (real values) | Real SYS-007 request limit and CON-09 time limit | Catalogue owner supplies from vendor documentation | Supply before sandbox mode; SC-005 proved in sandbox by a person | Catalogue owner | Before sandbox mode |
| T-19 (advisory) | `/health/ready` reachable only from the private network in a client environment | Network rule in F-011 hosting | Confirm at F-011 | Security lead | F-011 G3 |

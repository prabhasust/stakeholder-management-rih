# F-025 sandbox hand-off for a person (T089)

**Needs input.** The agent ran none of this. A person runs it in sandbox mode (the UST tenant or the vendor test system), never in a client tenant, and records the result. Nothing here is recorded as confirmed (OI-F025-02, OI-F025-03).

| # | Check | Command or action | Expected result |
|---|---|---|---|
| 1 | Record-store contract, assessments | `npm test -- tests/contract/record-store-f025.contract.test.ts` with the profile set to sandbox mode | All tests pass; the connector creates and reads `srih_assessment` rows only. |
| 2 | Record-store history | `npm test -- tests/contract/record-store-f025-history.test.ts` in sandbox mode | All tests pass; each assessment and each settings change appears in the store's change history. |
| 3 | Store role | Inspect the store role the hub's service identity holds on `srih_assessment` | Create and read only. No update, no delete. |
| 4 | Create only for owners | As a user who is not a current relationship owner of a stakeholder, call `recordAssessment` through the sandbox hub | 403 `assessment_not_allowed`; no row appears in the store. As a current owner who holds the column profile: 201 and one row. |
| 5 | Column security on the eight opinion columns | In the store, read `srih_assessment` as a user without the column profile | The eight opinion columns (status, sentiment, power, proximity, interest, urgency, comment and the weighted score inputs named in `data-model.md`) are not returned. |
| 6 | D14 confirmation (OI-F025-03) | Compliance owner and security lead read `privacy-assessment.md` | Confirm or require changes; interim as F-023's. Needed before G7. |

If a command's file name differs in your checkout, use `ls tests/contract | grep record-store-f025` and note it.

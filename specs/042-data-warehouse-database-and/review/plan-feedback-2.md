# plan gate feedback #2

Plan gate decision for F-042, pass 1 review, product owner (security lead and, under the single-approver waiver, compliance owner), 8 Dec 2026. **Not approved.** Revise the plan for every item below, then return to this gate. Each choice is the more restrictive one.

## Product owner and compliance decisions
- **B2, loads and pushes are exports.** They go through F-006's access path: `decideAction(…, "export", …)` and the logged read, as `exportRows` does. An engager's "own" export right limits what they can load. Restricted reads are logged. Fail closed if the log cannot be written. The bulk alert fires above 500 rows (DS-19). Add the threats and tests.
- **Ring-fenced rows (classification standard against Q4 and FR-026): the standard wins.** The data classification standard (higher authority than the spec) treats any record in a ring-fenced scope as `restricted`, not sent to a connector target. Retail-facing rows are **not** loaded or pushed. Raise the spec change to Q4 and FR-026 with this plan, for the product owner at G2.
- **B6, opinion plants: whole row excluded**, as US1-3 says ("none of them is received"). A row whose record holds an opinion value is never sent; a restricted plant's row is never sent. Write the rule into the connector, the data model, the mock rules and the tests. No plant-specific logic.
- **B7, report pushes: always a full snapshot.** Remove `changePoint` from the push. A requester who may see the audience but finds no rows sends an empty snapshot that empties the dataset. A requester who may see nothing is refused and no call is made (US3-7).
- **OI-01 stays due before G3** (as for F-041): this gate will not pass until it is recorded. The connectors stay fail-closed meanwhile.

## Other blocking findings
- **B1, second read:** design it (paged `listRecords` with named fields, or one `readRecord` per id). State what happens to removed and archived entries (version `""`) and to a record that fails to read. Update S1 and S3.
- **B3, routing rule ids:** use unused ids; R10 and R11 stay as they are. Add the rule-shape change (scope filter, several sensitivity values) to CR-F042-01.
- **B4, types:** copy types, nullability and limits from the canonical schemas (`likelihood`, `consequence`, `rating` integers, `rating` nullable; `escalatedOn` date-time). T-MAP-01 compares types, not only classes.
- **B5, checksum:** add an answer-key checksum over values that do not change between runs (ids, scope, sensitivity, and the content fields with dates normalised to pack offsets). DS-14 reconciliation must still detect changed content; say how.
- **B8, duplicate mode:** deliver the same item twice and keep one row per `(loadId, sourceRecordId)`. Force the T-WH-04 reconciliation failure with a separate test-only setting.

## Worth fixing (all accepted)
- Each target has its own token audience; the hub sign-in token is refused. Say where the started system gets each token.
- State the rate limit each test and the started system use; correct T-DB-04's estimate.
- Give the port a per-call attempt and time limit; give the gateway a way to see the breaker open (T-FLT-03).
- Allow a "nothing to send" path; split loads above 5,000 records or refuse them with a clear message.
- Name the reconciliation log entry, where it is written and how long it is kept.
- Correct DEC-F042-23 (`madeBy` is `client` or `stakeholder`) and `privacy-assessment.md` §2 (`responsiblePerson` and `escalatedTo` are mapped) before the compliance owner decides DEC-F042-23.
- `sourceRecordId` is the record store id in seeds and the answer key.
- Add the two residual risks to `ring-fencing-residency.md` (earlier loads keep a record later archived or restricted; `sourceInteraction` can point to a record the audience may not see).
- Declare 403 in the database and reporting contracts; drop `/_srih/status` from `health` or add it to the contracts; fix `research.md:168`.
- Say which catalogue `residency` strings count as Australia.
- P3 says "condition: E06 at G5", not PASS.
- Run contract parse and lint before returning.

## Defaults
- A-02, A-03, P-01 to P-06 and DEC-F042-02 to -22: accepted, as changed above.
- Pack bump: take the next free pack version at merge time; the product owner writes the seed review records then.
- WVR-PERF-01: owner decision of 7 Dec 2026, record pending.

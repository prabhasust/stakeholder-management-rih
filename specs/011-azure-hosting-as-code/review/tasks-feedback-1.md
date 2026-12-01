# tasks gate feedback #1

Decisions by the product owner, who also holds the tech lead and architect roles under WVR-001.

ADR status: ADR-001 to ADR-006 were accepted when the plan was approved at G3. T070 records them as Accepted, citing this decision.

Registry size for the private posture: no new rule. State in T065 and in implementation-notes.md that only the deployment preview (sandbox step S-01) catches a registry size that cannot take a private route.

Task fixes:
1. T010 builds the full keyword subset ADR-004 names: list every keyword, including properties, items, oneOf, $ref to local $defs, minLength, maxLength, maxProperties, propertyNames and additionalProperties as a schema. Add T006 cases for each of them.
2. Region fields: the schema step reports nothing for a region field; the region rule alone gives region-not-australian and region-missing. Say so in T010 and T020, and T013 asserts exactly one reason for each bad region field.
3. T005 adds the SharedAccessSignature= and Pwd= shapes of research R-10.
4. Remove the parallel marker from every task that writes implementation-notes.md, and correct the parallel examples.
5. T067 says S-01 confirms the tag exemption list; T077 lists certificate-expiry alerting for the deployment feature.
6. T063 is reworded as a guard test. Add retentionDays 29 and 731 and a client profile with no retention to T006 or T016. Note the split of hosting-parameters.test.ts for the implementer.

Apply every other item under Worth fixing in reviews/tasks-review.md and the findings of analysis.md.

Regenerate analysis.md and the G4 pack so hashes and counts match the current files.

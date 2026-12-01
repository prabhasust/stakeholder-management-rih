# F-003 Data Model

**Source:** SYN-PRN-01 to SYN-PRN-10, SYN-SEED-01 to SYN-SEED-06, SYN-KEY-01 to SYN-KEY-06.

| Entity | Fields | Relationships | Scope and sensitivity |
|---|---|---|---|
| SyntheticDataPack | packId, packVersion, fixedSeed, simulationTimeline, itemCount, writingAuditTrail, rebasingRules | Contains PackItems, WorldFacts and SyntheticPersons | Security metadata; items keep their own classes |
| PackItem | itemId, kind, realInterfaceForm, mockSeedForm, sentiment, rebasingRuleId, simulatedMarking, answerKeyRecord | Belongs to one pack | General or approved higher class |
| WorldFact | fact, organisationId, source, checkedDate, status | Supports PackItems | public |
| SyntheticPerson | personId, inventedName, position, scope, sensitivity, actingRole, voiceProfile | May author or receive PackItems | general-personal |
| OrganisationReference | organisationId, officialName, shortName, type, parent, stakeholderGroup, lastCheck | Supports PackItems | public |
| MockSeed | seedName, packVersion, targetSysId, targetConId, items | Derived from one pack | Synthetic; item classes inherited |
| SeedAccessMetadata | scope, sensitivity, responsiblePersonId, permittedViewers | Required on each seed item | security plus item class |
| AnswerKeyRecord | extractedPeople, organisations, roles, interactionType, topics, sentiment, decisions, commitments, issues, risks, sensitivity, scope, seededBackends, expectedConnectorResults | One per item | test-only; opinion only for invented people |
| QuestionAnswer | questionId, question, agreedAnswer, sourceReferences | Belongs to assistant answer key | test-only |
| PackReviewRecord | tier, reviewer, outcome, organisationNamesConfirmed, storylineConfirmed, checkedDate, tier1SourceFactsAccepted, tier1NameChangesAccepted | Reviews a pack version | security |
| RebasingRule | rebasingRuleId, timelineAnchor, relativeOffset, localTimeRule | Applies to seed dates | general |
| WritingAuditRecord | writingRunId, promptText, modelSetting, sourceFactIds, safetyDecisionIds, generatedOutput, handEdit, actorId, approvedBy, approvedAt | Records FR-023 build-time writing evidence | test-only |

**State:** `draft -> safety-validated -> pack-reviewed -> seed-derived -> reconciled -> showcase-blocked-or-approved`.

**Exclusions:** No real person, real email domain, real phone range unless officially fictional, street address, prohibited identifier, production extract or second mock-loader state.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| F-003 spec | Revised draft | `694a649f2e71` |
| F-002 data model | F-002 draft | `9a238cc8e872` |
| Synthetic Data Specification | v1.3 | `dcb73641ab2f` |

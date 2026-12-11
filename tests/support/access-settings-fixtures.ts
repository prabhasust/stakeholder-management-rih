// Seven valid access setting rows for the pure access-model unit tests (data-model section 5). Synthetic group ids
// only. The generator-built rows of the pack (T030) replace these in integration tests; a unit test of a pure rule
// needs a small set it can change one row of, which this file gives.
export const GROUP = {
  engagers: "00000000-0000-4000-8000-00000000a001",
  leads: "00000000-0000-4000-8000-00000000a002",
  administrators: "00000000-0000-4000-8000-00000000a003",
  reviewers: "00000000-0000-4000-8000-00000000a004",
  boardReaders: "00000000-0000-4000-8000-00000000a005",
  networkTeam: "00000000-0000-4000-8000-00000000b001",
  retailTeam: "00000000-0000-4000-8000-00000000b002",
  networkGeneral: "00000000-0000-4000-8000-00000000c001",
  networkSensitive: "00000000-0000-4000-8000-00000000c002",
  networkRestricted: "00000000-0000-4000-8000-00000000c003",
  retailGeneral: "00000000-0000-4000-8000-00000000c004",
  retailSensitive: "00000000-0000-4000-8000-00000000c005",
  retailRestricted: "00000000-0000-4000-8000-00000000c006",
} as const;

/** Every field whose data class is `opinion` in packages/canonical-model (FR-010), written out so the test is independent. */
export const OPINION_FIELDS = [
  "interaction.notes", "interaction.stakeholderViews", "interaction.sentiment",
  "assessment.statusRating", "assessment.sentiment", "assessment.power", "assessment.proximity", "assessment.interest",
  "assessment.urgency", "assessment.priorityScore", "assessment.comment",
  "captureItem.noteText",
  // F-033 CR-F033-01 part D: what the AI proposes from a session transcript is an opinion field.
  "sessionProposal.proposedValues",
];

/** The seven rows, keyed by setting key, each value already parsed from its JSON text. */
export function validSettingRows(): Record<string, unknown> {
  return {
    "identity.hubGroupRoles": [
      { groupId: GROUP.engagers, roles: ["engager"] },
      { groupId: GROUP.leads, roles: ["se_lead"] },
      { groupId: GROUP.administrators, roles: ["hub_administrator"] },
      { groupId: GROUP.reviewers, roles: ["compliance_reviewer"] },
      { groupId: GROUP.boardReaders, roles: [] },
    ],
    "identity.hubGroupScopes": [
      { groupId: GROUP.networkTeam, scope: "network" },
      { groupId: GROUP.retailTeam, scope: "retail-facing" },
    ],
    "identity.hubGroupClearances": [
      { groupId: GROUP.networkGeneral, scope: "network", level: "general" },
      { groupId: GROUP.networkSensitive, scope: "network", level: "sensitive" },
      { groupId: GROUP.networkRestricted, scope: "network", level: "restricted" },
      { groupId: GROUP.retailGeneral, scope: "retail-facing", level: "general" },
      { groupId: GROUP.retailSensitive, scope: "retail-facing", level: "sensitive" },
      { groupId: GROUP.retailRestricted, scope: "retail-facing", level: "restricted" },
    ],
    "access.ringFencedScopes": ["retail-facing"],
    "access.hiddenFields": [...OPINION_FIELDS],
    "access.columnProfileRoles": ["engager", "relationship_owner", "se_lead"],
    "access.sensitivityLevels": ["general", "sensitive", "restricted"],
  };
}

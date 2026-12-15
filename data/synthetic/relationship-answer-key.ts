// F-025 T024 (FR-026; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the relationship answer key. For each FR-025 case and each
// seeded user who tests it: the relationship status and history, the priority order and map points under each weights
// configuration, the heat-map cells, the needs-attention list under each threshold configuration, what a holder and a
// non-holder of the column profile receive, and the outcome of each save. Worked out from the plan (relationship-layout.ts)
// and the earlier rows, under the key's own reading of F-006's rule (access-answer-key.ts), never from the hub's code.
// Written before the items. Test-only: never loaded by the hub or a mock.
import { userMayAct, userSeesRecord } from "./access-answer-key";
import { hubRowId } from "./hub-records";
import type { AssessedStatus, LaidAssessment, RelationshipLayout, SeedRow, Stakeholder } from "./relationship-layout";
import { NEW_ASSESSMENT_COUNT, PLACEHOLDER_ASSESSMENT_COUNT, stakeholdersOf } from "./relationship-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

type Weights = Record<"power" | "proximity" | "interest" | "urgency", number>;
type Column = AssessedStatus | "not-assessed";
interface Filter { owner?: string; role?: string; organisation?: string; relationshipStatus?: AssessedStatus }
interface Entry { caseId: string; seededUser: string; backend: "SYS-006"; connectorTest: string; expected: Record<string, unknown> }

export interface RelationshipAnswerKey {
  packVersion: string;
  assessmentCount: { total: 600; placeholders: 6; new: 594 };
  weightConfigurations: Array<{ configurationId: string; weights: Weights; accepted: boolean; reversedPair?: [string, string] }>;
  thresholdConfigurations: Array<{ configurationId: string; statuses: AssessedStatus[]; days: number; accepted: boolean }>;
  cooling: { stakeholderId: string; trend: Array<{ dateOffsetDays: number; relationshipStatus: AssessedStatus }> };
  entries: Entry[];
}

export interface RelationshipAnswerKeyInputs {
  packVersion: string;
  layout: RelationshipLayout;
  users: readonly SeededHubUserEntry[];
  /** The records seed's rows without any of F-025's. */
  earlierRows: readonly SeedRow[];
}

const COLUMNS: readonly Column[] = ["strong", "steady", "cooling", "at-risk", "not-assessed"];
const COLOUR: Record<Column, string> = {
  strong: "color.status.good", steady: "color.status.steady", cooling: "color.status.cooling", "at-risk": "color.status.risk", "not-assessed": "component.card.background",
};
const HOLDER_ONLY_SURFACES = ["relationship-priority", "relationship-map", "relationship-heat-map", "relationship-heat-cell"];
const HIDDEN_SURFACES = ["relationship-assessments", ...HOLDER_ONLY_SURFACES, "relationship-needs-attention"];
const ARCHIVED_SURFACES = ["relationship-priority", "relationship-map", "relationship-heat-map", "relationship-needs-attention"];
const DAY = 86_400_000;
const TODAY = "2026-12-01";
const ATTENTION_CASES = ["ASM-ATRISK", "ASM-STALE-60", "ASM-STALE-61", "ASM-STALE-74", "ASM-DRAFT-ONLY", "ASM-NEVER", "ASM-COOLING"];
const PRIORITY_CASES = ["ASM-TIE-A", "ASM-TIE-B", "ASM-SHARED-A", "ASM-SHARED-B"];
const HEAT_CASES = ["ASM-HEAT-ALL", "ASM-HEAT-ONE", "ASM-HEAT-OVERFLOW", "ASM-ORG-HIDDEN"];
const OWN_CASES = ["ASM-OWN-PRIMARY", "ASM-OWN-SECONDARY", "ASM-OWN-STEWARD", "ASM-OWN-NONE", "ASM-OWN-NOPROFILE", "ASM-OWN-LOST"];

/** The Canberra calendar date of an instant, as a day count. */
const canberraDay = (iso: string): number =>
  Date.parse(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Canberra" }).format(new Date(iso))}T00:00:00Z`) / DAY;
const TODAY_DAY = Date.parse(`${TODAY}T00:00:00Z`) / DAY;

interface Contact { days: number; linkScope: string; linkSensitivity: Sensitivity; interactionScope: string; interactionSensitivity: Sensitivity }
interface Assignment { stakeholderId: string; userId: string; type: string; start: string; end: string | null }

const entitySetOf = (row: SeedRow) => String(row.mockSeedForm["@srih.entitySet"] ?? "");

export function createRelationshipAnswerKey(inputs: RelationshipAnswerKeyInputs): RelationshipAnswerKey {
  const { layout, earlierRows } = inputs;
  const { plan } = layout;
  const users = new Map(inputs.users.map((user) => [user.hubUserId, user]));
  const userOf = (name: string) => users.get(layout.userIds[name])!;

  // -------------------------------------------------------------------------------------------
  // The world the key reasons about: the earlier rows with F-025's added

  const stakeholders = stakeholdersOf(earlierRows);
  const byId = new Map(stakeholders.map((stakeholder) => [stakeholder.id, stakeholder]));

  const assessments = new Map<string, Array<{ id: string; on: string; status: AssessedStatus; power: number; proximity: number; interest: number; urgency: number }>>();
  const pushAssessment = (stakeholderId: string, row: { id: string; on: string; status: AssessedStatus; power: number; proximity: number; interest: number; urgency: number }) =>
    assessments.set(stakeholderId, [...(assessments.get(stakeholderId) ?? []), row]);
  for (const row of earlierRows.filter((candidate) => entitySetOf(candidate) === "srih_assessments")) {
    const form = row.mockSeedForm;
    pushAssessment(String(form._srih_stakeholder_value), {
      id: String(form.srih_assessmentid), on: String(form.srih_assessedon), status: form.srih_statusrating as AssessedStatus,
      power: Number(form.srih_power), proximity: Number(form.srih_proximity), interest: Number(form.srih_interest), urgency: Number(form.srih_urgency),
    });
  }
  const fromLayout = (assessment: LaidAssessment) => pushAssessment(assessment.stakeholderId, {
    id: assessment.id, on: assessment.assessedOn, status: assessment.status, power: assessment.power, proximity: assessment.proximity, interest: assessment.interest, urgency: assessment.urgency,
  });
  layout.assessments.forEach(fromLayout);
  /** Newest first: assessed time, then id (research R-03; the seed holds no separate saved time). */
  const historyOf = (stakeholderId: string) => [...(assessments.get(stakeholderId) ?? [])].sort((first, second) => second.on.localeCompare(first.on) || second.id.localeCompare(first.id));
  const latestOf = (stakeholderId: string) => historyOf(stakeholderId)[0];

  // Confirmed contact of each person, and the roles on each person's links.
  const interactionsById = new Map<string, { status: string; at: string; archived: boolean; scope: string; sensitivity: Sensitivity }>();
  for (const row of earlierRows.filter((candidate) => entitySetOf(candidate) === "srih_interactions")) {
    interactionsById.set(String(row.mockSeedForm.srih_interactionid), {
      status: String(row.mockSeedForm.srih_status), at: String(row.mockSeedForm.srih_occurredat), archived: row.mockSeedForm.statecode === 1, scope: row.scope, sensitivity: row.sensitivity,
    });
  }
  for (const interaction of layout.interactions) {
    interactionsById.set(interaction.id, { status: interaction.status, at: interaction.occurredAt, archived: false, scope: interaction.scope, sensitivity: interaction.sensitivity });
  }
  const contacts = new Map<string, Contact[]>();
  const roles = new Map<string, Array<{ roleId: string; scope: string; sensitivity: Sensitivity; interactionScope: string; interactionSensitivity: Sensitivity }>>();
  const addLink = (personId: string, artefactId: string, roleId: string, scope: string, sensitivity: Sensitivity) => {
    const interaction = interactionsById.get(artefactId);
    if (!interaction || interaction.archived) return;
    // A role is seen only on a link to a confirmed interaction the user may also open (F-014 roles seen).
    if (interaction.status !== "confirmed") return;
    roles.set(personId, [...(roles.get(personId) ?? []), { roleId, scope, sensitivity, interactionScope: interaction.scope, interactionSensitivity: interaction.sensitivity }]);
    contacts.set(personId, [...(contacts.get(personId) ?? []), {
      days: TODAY_DAY - canberraDay(interaction.at), linkScope: scope, linkSensitivity: sensitivity, interactionScope: interaction.scope, interactionSensitivity: interaction.sensitivity,
    }]);
  };
  for (const row of earlierRows.filter((candidate) => entitySetOf(candidate) === "srih_links" && candidate.mockSeedForm.statecode === 0)) {
    addLink(String(row.mockSeedForm._srih_person_value), String(row.mockSeedForm._srih_artefact_value), String(row.mockSeedForm._srih_role_value), row.scope, row.sensitivity);
  }
  for (const interaction of layout.interactions) addLink(interaction.personId, interaction.id, interaction.roleId, interaction.scope, interaction.sensitivity);

  // Owner assignments.
  const dayOf = (daysBeforeT: number) => new Date(Date.UTC(2026, 11, 1 - daysBeforeT)).toISOString().slice(0, 10);
  const assignments: Assignment[] = [
    ...earlierRows.filter((row) => entitySetOf(row) === "srih_relationshipassignments").map((row): Assignment => ({
      stakeholderId: String(row.mockSeedForm._srih_stakeholder_value), userId: String(row.mockSeedForm._srih_internaluser_value), type: String(row.mockSeedForm.srih_assignmenttype),
      start: String(row.mockSeedForm.srih_start), end: row.mockSeedForm.srih_end ? String(row.mockSeedForm.srih_end) : null,
    })),
    ...layout.assignments.map((assignment): Assignment => ({
      stakeholderId: assignment.stakeholderId, userId: assignment.userId, type: assignment.type, start: dayOf(assignment.startDaysBeforeT),
      end: assignment.endDaysBeforeT === null ? null : dayOf(assignment.endDaysBeforeT),
    })),
  ];
  /** Current: it has started and has no end, or an end still to come (data-model.md section 2). */
  const current = (assignment: Assignment) => assignment.start <= TODAY && (assignment.end === null || assignment.end > TODAY);
  const ownedBy = (userId: string, stakeholderId: string) => assignments.some((assignment) => current(assignment) && assignment.stakeholderId === stakeholderId
    && assignment.userId === userId && ["primary-owner", "secondary"].includes(assignment.type));

  // -------------------------------------------------------------------------------------------
  // What a user may open and receive

  const kindOf = (stakeholder: Stakeholder) => (stakeholder.kind === "person" ? "contacts" : "accounts");
  const mayOpen = (user: SeededHubUserEntry, stakeholder: Stakeholder) => userSeesRecord(user, kindOf(stakeholder), stakeholder.scope, stakeholder.sensitivity);
  const holds = (user: SeededHubUserEntry) => user.holdsColumnProfile && user.roles.length > 0;
  const statusOf = (stakeholderId: string): Column => latestOf(stakeholderId)?.status ?? "not-assessed";
  const rolesSeenBy = (user: SeededHubUserEntry, personId: string) => new Set((roles.get(personId) ?? [])
    .filter((link) => userSeesRecord(user, "srih_links", link.scope, link.sensitivity) && userSeesRecord(user, "srih_interactions", link.interactionScope, link.interactionSensitivity))
    .map((link) => link.roleId));

  /** Days since the last confirmed contact the user may see; undefined when never contacted. An organisation takes the latest of its people the user may open. */
  const lastContactDays = (user: SeededHubUserEntry, stakeholder: Stakeholder): number | undefined => {
    const personDays = (personId: string) => (contacts.get(personId) ?? [])
      .filter((contact) => userSeesRecord(user, "srih_links", contact.linkScope, contact.linkSensitivity)
        && userSeesRecord(user, "srih_interactions", contact.interactionScope, contact.interactionSensitivity)).map((contact) => contact.days);
    const days = stakeholder.kind === "person"
      ? personDays(stakeholder.id)
      : stakeholders.filter((person) => person.kind === "person" && person.organisationId === stakeholder.id && !person.archived && mayOpen(user, person)).flatMap((person) => personDays(person.id));
    return days.length === 0 ? undefined : Math.min(...days);
  };

  /** The role filter: a person seen in the role on a link the user may open; an organisation when one of its people is (contract RoleFilter). */
  const seenInRole = (user: SeededHubUserEntry, stakeholder: Stakeholder, role: string): boolean => stakeholder.kind === "person"
    ? rolesSeenBy(user, stakeholder.id).has(role)
    : stakeholders.some((person) => person.kind === "person" && person.organisationId === stakeholder.id && !person.archived && mayOpen(user, person) && rolesSeenBy(user, person.id).has(role));

  // The owner filter keeps stakeholders the user currently owns as primary or secondary owner (contract OwnerFilter).
  const matches = (user: SeededHubUserEntry, stakeholder: Stakeholder, filter: Filter): boolean =>
    (filter.owner === undefined || ownedBy(filter.owner, stakeholder.id))
    && (filter.role === undefined || seenInRole(user, stakeholder, filter.role))
    && (filter.organisation === undefined || stakeholder.organisationId === filter.organisation)
    && (filter.relationshipStatus === undefined || statusOf(stakeholder.id) === filter.relationshipStatus);

  const sumOf = (stakeholderId: string, weights: Weights) => {
    const latest = latestOf(stakeholderId)!;
    return weights.power * latest.power + weights.proximity * latest.proximity + weights.interest * latest.interest + weights.urgency * latest.urgency;
  };

  /** The priority list for a user: assessed stakeholders they may open, by weighted sum, then name (en-AU), then id. Holders only. */
  const listedFor = (user: SeededHubUserEntry, weights: Weights, filter: Filter): Stakeholder[] => {
    if (!holds(user)) return [];
    return stakeholders.filter((stakeholder) => !stakeholder.archived && mayOpen(user, stakeholder) && assessments.has(stakeholder.id) && matches(user, stakeholder, filter))
      .sort((first, second) => sumOf(second.id, weights) - sumOf(first.id, weights) || first.name.localeCompare(second.name, "en-AU") || first.id.localeCompare(second.id));
  };
  const defaultWeights = plan.weightConfigurations.find((configuration) => configuration.configurationId === "default")!.weights;
  const mapPointsOf = (listed: readonly Stakeholder[]) => {
    const counts = new Map<string, { power: number; interest: number; urgencyStep: number; count: number }>();
    for (const stakeholder of listed) {
      const latest = latestOf(stakeholder.id)!;
      // Stakeholders at the same power and interest share one point; its size step is the highest urgency among them (FR-012).
      const point = `${latest.power}|${latest.interest}`;
      const found = counts.get(point);
      if (found) { found.count += 1; found.urgencyStep = Math.max(found.urgencyStep, latest.urgency); }
      else counts.set(point, { power: latest.power, interest: latest.interest, urgencyStep: latest.urgency, count: 1 });
    }
    return [...counts.values()].sort((first, second) => first.power - second.power || first.interest - second.interest || first.urgencyStep - second.urgencyStep);
  };

  /** The heat-map cells of one organisation for a user: five columns, or none when the organisation is not shown to them. */
  const heatCellsOf = (user: SeededHubUserEntry, organisationId: string, filter: Filter) => {
    const organisation = byId.get(organisationId)!;
    if (!holds(user) || organisation.archived || !mayOpen(user, organisation)) return [];
    const people = stakeholders.filter((person) => person.kind === "person" && person.organisationId === organisationId && !person.archived && mayOpen(user, person)
      && matches(user, person, { owner: filter.owner, role: filter.role }));
    if (people.length === 0) return [];
    return COLUMNS.map((column) => ({ filter, organisationId, column, count: people.filter((person) => statusOf(person.id) === column).length, colour: COLOUR[column] }));
  };

  /** The needs-attention list for a user under a threshold configuration: owned first, then name, then id. */
  const attentionFor = (user: SeededHubUserEntry, statuses: readonly AssessedStatus[], staleDays: number) => stakeholders
    .filter((stakeholder) => !stakeholder.archived && mayOpen(user, stakeholder))
    .flatMap((stakeholder) => {
      const days = lastContactDays(user, stakeholder);
      const reasons: string[] = [];
      const status = statusOf(stakeholder.id);
      if (holds(user) && status !== "not-assessed" && statuses.includes(status)) reasons.push("status");
      if (days !== undefined && days > staleDays) reasons.push("no-contact");
      return reasons.length === 0 ? [] : [{ stakeholder, owned: ownedBy(user.hubUserId, stakeholder.id), reasons, ...(reasons.includes("no-contact") ? { days } : {}) }];
    })
    .sort((first, second) => Number(second.owned) - Number(first.owned) || first.stakeholder.name.localeCompare(second.stakeholder.name, "en-AU") || first.stakeholder.id.localeCompare(second.stakeholder.id))
    .map(({ stakeholder, owned, reasons, days }) => ({ stakeholderId: stakeholder.id, owned, reasons, ...(days === undefined ? {} : { days }) }));

  const acceptedWeights = plan.weightConfigurations.filter((configuration) => configuration.accepted);
  const acceptedThresholds = plan.thresholdConfigurations.filter((configuration) => configuration.accepted);
  const caseStakeholder = (caseId: string) => byId.get(layout.cases.find((laid) => laid.caseId === caseId)!.stakeholderId)!;

  // -------------------------------------------------------------------------------------------
  // Entries

  const entries: Entry[] = [];
  const connectorTestOf = (user: SeededHubUserEntry, stakeholder: Stakeholder | undefined) =>
    `CON-08 reads the case's rows as the seeded user: ${stakeholder === undefined || mayOpen(user, stakeholder) ? "returns them" : "returns none of them"}`;
  const push = (caseId: string, user: SeededHubUserEntry, stakeholder: Stakeholder | undefined, expected: Record<string, unknown>) =>
    entries.push({ caseId, seededUser: user.hubUserId, backend: "SYS-006", connectorTest: connectorTestOf(user, stakeholder), expected });

  const surfacesEmptyOf = (user: SeededHubUserEntry, stakeholder: Stakeholder): string[] => {
    const surfaces = new Set<string>();
    if (!holds(user)) HOLDER_ONLY_SURFACES.forEach((surface) => surfaces.add(surface));
    if (!mayOpen(user, stakeholder)) HIDDEN_SURFACES.forEach((surface) => surfaces.add(surface));
    if (stakeholder.archived) ARCHIVED_SURFACES.forEach((surface) => surfaces.add(surface));
    return [...surfaces];
  };
  /** The status and history parts every case entry carries. A user without the profile, or who may not open the stakeholder, receives nothing. */
  const readOf = (user: SeededHubUserEntry, stakeholder: Stakeholder): Record<string, unknown> => {
    const sees = holds(user) && mayOpen(user, stakeholder);
    return {
      assessmentAccess: holds(user),
      relationshipStatus: sees ? statusOf(stakeholder.id) : null,
      latestAssessmentId: sees ? latestOf(stakeholder.id)?.id ?? null : null,
      historyIds: sees ? historyOf(stakeholder.id).slice(0, 200).map((assessment) => assessment.id) : [],
      surfacesEmpty: surfacesEmptyOf(user, stakeholder),
    };
  };
  const saveOf = (user: SeededHubUserEntry, stakeholder: Stakeholder, times = 1): Record<string, unknown> => {
    const before = historyOf(stakeholder.id).length;
    const allowed = !stakeholder.archived && mayOpen(user, stakeholder) && holds(user) && ownedBy(user.hubUserId, stakeholder.id) && userMayAct(user, "create", "srih_assessments", true);
    return allowed ? { outcome: "saved", assessmentsAfter: before + times } : { outcome: "refused", refusal: "assessment_not_allowed", assessmentsAfter: before };
  };

  const keyUsers = plan.keyUsers.map(userOf);
  for (const laid of layout.cases) {
    const stakeholder = byId.get(laid.stakeholderId)!;
    const readers = [...keyUsers];
    const testUsers = [laid.testUserId, laid.secondUserId].filter((id): id is string => id !== null).map((id) => users.get(id)!);
    for (const user of [...readers, ...testUsers.filter((candidate) => !readers.includes(candidate))]) {
      const expected: Record<string, unknown> = readOf(user, stakeholder);

      if (ATTENTION_CASES.includes(laid.caseId)) {
        expected.needsAttention = acceptedThresholds.map((configuration) => ({
          configurationId: configuration.configurationId, items: attentionFor(user, configuration.statuses, configuration.days).filter((item) => item.stakeholderId === stakeholder.id),
        }));
      }
      if (PRIORITY_CASES.includes(laid.caseId)) {
        const pair = laid.caseId.startsWith("ASM-TIE") ? ["ASM-TIE-A", "ASM-TIE-B"] : ["ASM-SHARED-A", "ASM-SHARED-B"];
        const pairIds = pair.map((caseId) => caseStakeholder(caseId).id);
        expected.priorityOrder = acceptedWeights.map((configuration) => ({
          configurationId: configuration.configurationId, filter: {}, stakeholderIds: listedFor(user, configuration.weights, {}).map((listed) => listed.id).filter((id) => pairIds.includes(id)),
        }));
        const point = latestOf(stakeholder.id)!;
        expected.mapPoints = mapPointsOf(listedFor(user, defaultWeights, {})).filter((candidate) => candidate.power === point.power && candidate.interest === point.interest);
      }
      if (HEAT_CASES.includes(laid.caseId)) {
        const filters: Filter[] = [{}, { role: hubRowId("role", 2) }, { owner: layout.userIds.owner }];
        expected.heatCells = filters.flatMap((filter) => heatCellsOf(user, stakeholder.id, filter));
      }
      if (laid.caseId === "ASM-ROLES") {
        const roleIds = [...new Set((roles.get(stakeholder.id) ?? []).map((link) => link.roleId))].sort();
        expected.priorityOrder = roleIds.map((role) => ({ configurationId: "default", filter: { role }, stakeholderIds: listedFor(user, defaultWeights, { role }).map((listed) => listed.id) }));
      }
      if (laid.caseId === "ASM-CANARY") expected.canaryVisible = holds(user) && mayOpen(user, stakeholder);
      if (laid.caseId === "ASM-RESTRICTED") expected.canaryVisible = false;
      if (OWN_CASES.includes(laid.caseId) || ["ASM-RETRY", "ASM-CONCURRENT"].includes(laid.caseId)) {
        const times = laid.caseId === "ASM-CONCURRENT" ? 2 : 1;
        const isTester = testUsers.includes(user);
        const isLead = user.hubUserId === layout.userIds.lead;
        if (!isTester && !isLead) continue;
        expected.save = saveOf(user, stakeholder, times);
        // The retry sends one request twice; the second answer repeats the first and stores nothing.
        if (laid.caseId === "ASM-RETRY" || laid.caseId === "ASM-CONCURRENT") expected.latestAssessmentId = latestOf(stakeholder.id)?.id ?? null;
      }
      push(laid.caseId, user, stakeholder, expected);
    }
    // The owner who later took over a lost relationship records where the earlier owner may not.
    if (laid.caseId === "ASM-OWN-LOST") {
      const current = userOf("ownerTwo");
      push(laid.caseId, current, stakeholder, { ...readOf(current, stakeholder), save: saveOf(current, stakeholder) });
    }
  }

  // The whole-pack lists: the priority order, the map and the needs-attention list over every stakeholder, per holder and non-holder.
  const volumeFilters: Array<[string, Filter]> = [
    ["ASM-VOLUME-OWNER", { owner: layout.userIds.owner }],
    ["ASM-VOLUME-ROLE", { role: hubRowId("role", 2) }],
    ["ASM-VOLUME-ORG", { organisation: caseStakeholder("ASM-HEAT-ALL").id }],
    ["ASM-VOLUME-STATUS", { relationshipStatus: "cooling" }],
  ];
  for (const user of keyUsers) {
    push("ASM-VOLUME", user, undefined, {
      assessmentAccess: holds(user),
      priorityOrder: acceptedWeights.map((configuration) => ({ configurationId: configuration.configurationId, filter: {}, stakeholderIds: listedFor(user, configuration.weights, {}).map((listed) => listed.id) })),
      mapPoints: mapPointsOf(listedFor(user, defaultWeights, {})),
      needsAttention: acceptedThresholds.map((configuration) => ({ configurationId: configuration.configurationId, items: attentionFor(user, configuration.statuses, configuration.days) })),
    });
    for (const [caseId, filter] of volumeFilters) {
      push(caseId, user, undefined, {
        assessmentAccess: holds(user),
        priorityOrder: [{ configurationId: "default", filter, stakeholderIds: listedFor(user, defaultWeights, filter).map((listed) => listed.id) }],
        mapPoints: mapPointsOf(listedFor(user, defaultWeights, filter)),
      });
    }
  }

  // Validation inputs: each is refused and nothing is stored (the owner records against a stakeholder they own).
  const tester = userOf("owner");
  const own = caseStakeholder("ASM-OWN-PRIMARY");
  for (const input of plan.validationInputs) {
    push(input.caseId, tester, own, {
      assessmentAccess: holds(tester), save: { outcome: "refused", refusal: input.refusal, field: input.field, assessmentsAfter: historyOf(own.id).length },
    });
  }
  // Refused settings, changed by the hub administrator.
  const admin = userOf("admin");
  for (const refused of plan.refusedSettings) {
    push(refused.caseId, admin, undefined, { assessmentAccess: holds(admin), save: { outcome: "refused", refusal: refused.refusal, field: refused.field } });
  }

  const coolingCase = caseStakeholder("ASM-COOLING");
  return {
    packVersion: inputs.packVersion,
    assessmentCount: { total: 600, placeholders: 6, new: 594 },
    weightConfigurations: plan.weightConfigurations.map(({ configurationId, weights, accepted, reversedPair }) => ({ configurationId, weights, accepted, ...(reversedPair ? { reversedPair } : {}) })),
    thresholdConfigurations: plan.thresholdConfigurations.map(({ configurationId, statuses, days, accepted }) => ({ configurationId, statuses, days, accepted })),
    cooling: {
      stakeholderId: coolingCase.id,
      trend: layout.assessments.filter((assessment) => assessment.stakeholderId === coolingCase.id).sort((first, second) => second.daysBeforeT - first.daysBeforeT)
        .map((assessment) => ({ dateOffsetDays: -assessment.daysBeforeT, relationshipStatus: assessment.status })),
    },
    entries,
  };
}

// The counts the schema fixes, so a change to either side of the layout is caught when the key is built.
export const ASSESSMENT_TOTAL = PLACEHOLDER_ASSESSMENT_COUNT + NEW_ASSESSMENT_COUNT;

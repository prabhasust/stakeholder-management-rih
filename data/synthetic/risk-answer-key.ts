// F-023 T016 (FR-027; SYN-PRN-04, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the risk answer key. For each FR-026 case and
// each seeded user who tests it, what the register, the matrix, the risk page, each save and each escalation event must
// give. Worked out from the risk plan (risk-layout.ts) under the key's own reading of F-006's rule
// (access-answer-key.ts), never from the hub's code. Written before the risk items. Test-only: never loaded by the hub
// or a mock.
import { userSeesRecord } from "./access-answer-key";
import { hubRowId } from "./hub-records";
import type { ConfigurationId, LaidRisk, Level, Matrix, RiskLayout } from "./risk-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PackItem, Sensitivity } from "./types";

type Filter = Partial<{
  owner: string; status: "open" | "closed" | "all"; escalated: boolean; level: Level; category: string; band: string; role: string;
  q: string; likelihood: number; consequence: number; includeArchived: boolean;
}>;
interface Outcome { attempt: string; input?: Record<string, unknown>; allowed: boolean; refusal?: string; field?: string }
interface Event { riskId: string; level: Level; recipients: string[]; notNotifiedCount: number; noContactsSet: boolean }
interface Entry {
  caseId: string; seededUser: string; backend: "SYS-006";
  register: Array<{ filter: Filter; ids: string[]; total: number }>;
  matrix: Array<{ filter: Filter; configurationId: ConfigurationId; counts: number[] }>;
  page: Record<string, unknown>;
  outcomes: Outcome[];
  events: Event[];
  ratings?: Array<{ riskId: string; rating: number; bandId: string | null }>;
  connectorTests?: Array<{ test: string; expected: string }>;
}
export interface RiskAnswerKey {
  packVersion: string;
  matrixConfigurations: Array<{ configurationId: ConfigurationId; accepted: boolean; cells: Array<{ likelihood: number; consequence: number; bandId: string | null; colourLevel: string | null }> }>;
  entries: Entry[];
}

export interface RiskAnswerKeyInputs {
  packVersion: string;
  layout: RiskLayout;
  users: readonly SeededHubUserEntry[];
  /** The risks earlier features seeded: the register lists them too (FR-026 item 4). */
  earlierRiskItems: readonly PackItem[];
  /** The link rows that point at those risks (F-026's links, for one). */
  earlierLinkItems?: readonly PackItem[];
  hiddenFields: readonly string[];
}

/** What the register and the matrix read of any risk, new or earlier. */
type Listed = Pick<LaidRisk, "id" | "title" | "likelihood" | "consequence" | "rating" | "status" | "archived" | "ownerId" | "categoryId" | "scope" | "sensitivity" | "escalation" | "links">;

const CONFIGURATIONS: readonly ConfigurationId[] = ["synthetic", "cell-moved", "colour-changed", "band-without-level", "cell-unset"];
const REFUSED_CONFIGURATION: ConfigurationId = "band-without-level";
const EDIT_ANY_ROLES = ["se_lead", "data_steward"];
const CLEAR_NOTE = "The matter was resolved.";

/** A risk another feature seeded, as the register reads it: its escalation and the links that point at it come from the items given. */
const listedOfItem = (item: PackItem, linkItems: readonly PackItem[] = []): Listed => {
  const row = item.mockSeedForm;
  const escalated = row.srih_escalated === true;
  const links = linkItems.filter((link) => link.mockSeedForm._srih_artefact_value === row.srih_riskid).map((link) => ({
    id: String(link.mockSeedForm.srih_linkid), number: 0, linkCaseId: "", personId: String(link.mockSeedForm._srih_person_value),
    roleId: String(link.mockSeedForm._srih_role_value), scope: link.scope, sensitivity: link.sensitivity, daysBeforeT: 0,
  }));
  return {
    id: String(row.srih_riskid), title: String(row.srih_title), likelihood: Number(row.srih_likelihood), consequence: Number(row.srih_consequence),
    rating: Number(row.srih_rating), status: row.srih_status === "closed" ? "closed" : "open", archived: row.statecode === 1,
    ownerId: String(row._srih_responsibleperson_value), categoryId: null, scope: item.scope, sensitivity: item.sensitivity, links,
    escalation: escalated ? { level: String(row.srih_escalatedto) as Level, byId: String(row._srih_escalatedby_value), on: String(row.srih_escalatedon) } : null,
  };
};

const bandIdOf = (matrix: Matrix, risk: { likelihood: number; consequence: number }) =>
  matrix.cells.find((cell) => cell.likelihood === risk.likelihood && cell.consequence === risk.consequence)!.band;

export function createRiskAnswerKey(inputs: RiskAnswerKeyInputs): RiskAnswerKey {
  const { layout } = inputs;
  const { userIds, matrices, contacts } = layout;
  const users = new Map(inputs.users.map((user) => [user.hubUserId, user]));
  const listed: Listed[] = [...layout.risks, ...inputs.earlierRiskItems.map((item) => listedOfItem(item, inputs.earlierLinkItems))];
  const riskOf = (caseId: string) => layout.risks.find((risk) => risk.caseId === caseId)!;

  const sees = (userId: string, entitySet: string, scope: string, sensitivity: Sensitivity) => userSeesRecord(users.get(userId)!, entitySet, scope, sensitivity);
  const seesRisk = (userId: string, risk: Pick<LaidRisk, "scope" | "sensitivity">) => sees(userId, "srih_risks", risk.scope, risk.sensitivity);
  const holds = (userId: string, role: string) => users.get(userId)!.roles.includes(role);

  // -------------------------------------------------------------------------------------------
  // Register and matrix

  const matches = (userId: string, risk: Listed, filter: Filter, matrix: Matrix): boolean => {
    const status = filter.status ?? "open";
    return seesRisk(userId, risk)
      && (filter.includeArchived === true || !risk.archived)
      && (status === "all" || risk.status === status)
      && (filter.owner === undefined || risk.ownerId === filter.owner)
      && (filter.escalated === undefined || (risk.escalation !== null) === filter.escalated)
      && (filter.level === undefined || risk.escalation?.level === filter.level)
      && (filter.category === undefined || risk.categoryId === filter.category)
      && (filter.band === undefined || (bandIdOf(matrix, risk) ?? "none") === filter.band)
      && (filter.role === undefined || risk.links.some((link) => link.roleId === filter.role && sees(userId, "srih_links", link.scope, link.sensitivity)))
      && (filter.q === undefined || risk.title.toLowerCase().includes(filter.q.toLowerCase()))
      && (filter.likelihood === undefined || risk.likelihood === filter.likelihood)
      && (filter.consequence === undefined || risk.consequence === filter.consequence);
  };

  /** Escalated first, newest escalation first; then rating high to low; then title; then id. */
  const registerOrder = (first: Listed, second: Listed) =>
    (second.escalation?.on ?? "").localeCompare(first.escalation?.on ?? "")
    || second.rating - first.rating
    || first.title.localeCompare(second.title)
    || first.id.localeCompare(second.id);

  const register = (userId: string, filter: Filter, matrix = matrices.synthetic) => {
    const ids = listed.filter((risk) => matches(userId, risk, filter, matrix)).sort(registerOrder).map((risk) => risk.id);
    return { filter, ids, total: ids.length };
  };

  const counts = (userId: string, filter: Filter, configurationId: ConfigurationId) => {
    const found = listed.filter((risk) => matches(userId, risk, filter, matrices[configurationId]));
    const cellCounts = matrices.synthetic.cells.map((cell) => found.filter((risk) => risk.likelihood === cell.likelihood && risk.consequence === cell.consequence).length);
    return { filter, configurationId, counts: cellCounts };
  };

  // -------------------------------------------------------------------------------------------
  // The risk page, the saves and the events

  const page = (userId: string, risk: LaidRisk): Record<string, unknown> => {
    if (!seesRisk(userId, risk)) return { riskId: risk.id, found: false };
    const hides = (field: string) => !users.get(userId)!.holdsColumnProfile && inputs.hiddenFields.includes(`risk.${field}`);
    // A clearing note says what the description says, so it is hidden with it (data-model section 1.3).
    const maskedFields = [...(["description", "actions"] as const).filter(hides), ...(hides("description") ? ["note"] : [])];
    return {
      riskId: risk.id, found: true,
      header: {
        title: risk.title, rating: risk.rating, bandId: bandIdOf(matrices.synthetic, risk), status: risk.status, ownerId: risk.ownerId,
        escalationLevel: risk.escalation?.level ?? null, escalatedBy: risk.escalation?.byId ?? null, escalatedOn: risk.escalation?.on ?? null,
        sensitivity: risk.sensitivity, archived: risk.archived,
      },
      peopleIds: risk.links.filter((link) => sees(userId, "srih_links", link.scope, link.sensitivity)).map((link) => link.personId).sort(),
      relatedIds: risk.relations.filter((relation) => sees(userId, `srih_${relation.table}s`, relation.recordScope, relation.recordSensitivity)).map((relation) => relation.recordId).sort(),
      history: [...risk.history].reverse().map((entry) => ({
        entryType: entry.entryType, level: entry.level, by: entry.byId, on: entry.on, note: maskedFields.includes("note") ? null : entry.note,
      })),
      maskedFields,
    };
  };

  /** The first rule that refuses a save, or undefined when it is allowed. */
  const refusalOf = (...rules: Array<[boolean, string, string?]>) => rules.find(([applies]) => applies);
  const outcome = (attempt: string, input: Record<string, unknown>, refused?: [boolean, string, string?]): Outcome =>
    (refused ? { attempt, input, allowed: false, refusal: refused[1], ...(refused[2] ? { field: refused[2] } : {}) } : { attempt, input, allowed: true });

  /** Who may change a risk: the S&E lead and the data steward by scope, an engager on their own (F-006). */
  const mayEdit = (userId: string, risk: LaidRisk) => EDIT_ANY_ROLES.some((role) => holds(userId, role)) || (holds(userId, "engager") && risk.ownerId === userId);
  const notFound = (userId: string, risk: LaidRisk): [boolean, string] => [!seesRisk(userId, risk), "not_found"];
  const notEditor = (userId: string, risk: LaidRisk): [boolean, string] => [!mayEdit(userId, risk), "not_allowed"];

  const stateOutcomes = (userId: string, risk: LaidRisk): Outcome[] => {
    const input = { riskId: risk.id };
    const gate = [notFound(userId, risk), notEditor(userId, risk)];
    // FR-010, FR-011: the owner, or a holder of the escalation approval right (the S&E lead).
    const escalationGate: Array<[boolean, string]> = [...gate, [risk.ownerId !== userId && !holds(userId, "se_lead"), "escalation_not_allowed"]];
    const escalated = risk.escalation !== null;
    const outcomes = [
      outcome("update", input, refusalOf(...gate, [risk.archived, "risk_archived", "state"])),
      outcome("escalate", { ...input, level: "elt" }, refusalOf(...escalationGate, [risk.status === "closed" || risk.archived, "closed_cannot_escalate", "level"])),
      outcome("clear", { ...input, note: CLEAR_NOTE }, refusalOf(...escalationGate, [!escalated, "not_escalated", "escalated"])),
    ];
    if (risk.status === "open" && !risk.archived) outcomes.push(outcome("close", input, refusalOf(...gate, [escalated, "escalated_cannot_close", "status"])));
    if (!risk.archived) {
      const mayArchive = EDIT_ANY_ROLES.some((role) => holds(userId, role));
      outcomes.push(outcome("archive", input, refusalOf(notFound(userId, risk), [!mayArchive, "not_allowed"], [escalated, "escalated_cannot_archive", "state"])));
    }
    if (escalated) outcomes.push(outcome("clear", input, refusalOf(...escalationGate, [true, "note_required", "note"])));
    return outcomes;
  };

  const eventFor = (risk: LaidRisk, level: Level, list: readonly string[]): Event => {
    const recipients = list.filter((userId) => seesRisk(userId, risk));
    return { riskId: risk.id, level, recipients, notNotifiedCount: list.length - recipients.length, noContactsSet: list.length === 0 };
  };

  const ratingOf = (risk: LaidRisk) => ({ riskId: risk.id, rating: risk.rating, bandId: bandIdOf(matrices.synthetic, risk) });
  const entry = (caseId: string, userId: string, parts: Partial<Entry>): Entry =>
    ({ caseId, seededUser: userId, backend: "SYS-006", register: [], matrix: [], page: {}, outcomes: [], events: [], ...parts });

  /** The users who test the register: one who sees both scopes, one cleared low in Network, one in Retail-facing. */
  const viewers = [userIds.lead, userIds.engagerGeneral, userIds.retailEngager];

  // -------------------------------------------------------------------------------------------
  // The cases of FR-026, by item

  const matrixCases = CONFIGURATIONS.flatMap((configurationId, index) => {
    const caseId = `RSK-1-${index + 1}`;
    const inForce = configurationId === REFUSED_CONFIGURATION ? "synthetic" : configurationId;
    const bandFilters = ["low", "medium", "high", ...(configurationId === "cell-unset" ? ["none"] : [])];
    const readers = viewers.map((userId) => entry(caseId, userId, {
      register: [register(userId, {}), ...bandFilters.map((band) => register(userId, { band }, matrices[inForce]))],
      matrix: [counts(userId, {}, inForce)],
    }));
    const refused = configurationId === REFUSED_CONFIGURATION;
    const change = outcome("change-matrix", { configurationId }, refused ? [true, "matrix_invalid", "bands"] : undefined);
    return [...readers, entry(`RSK-ADMIN-${index + 1}`, userIds.admin, { outcomes: [change] })];
  });

  const cellCases = layout.risks.filter((risk) => risk.caseId.startsWith("RSK-2-")).flatMap((risk) => viewers.map((userId) => entry(risk.caseId, userId, {
    register: [register(userId, { likelihood: risk.likelihood, consequence: risk.consequence })],
    matrix: [counts(userId, { category: risk.categoryId! }, "synthetic")],
    page: page(userId, risk),
    outcomes: stateOutcomes(userId, risk),
    ratings: [ratingOf(risk)],
  })));

  const namedFilters = (risk: LaidRisk): Filter[] => [
    {},
    { owner: risk.ownerId },
    { category: risk.categoryId! },
    { q: risk.title.slice(0, 20) },
    ...(risk.status === "closed" ? [{ status: "closed" as const }] : []),
    ...(risk.archived ? [{ status: "all" as const, includeArchived: true }] : []),
    ...(risk.escalation ? [{ escalated: true }, { level: risk.escalation.level }] : []),
  ];

  const namedCases = layout.plan.namedRisks.flatMap((planned) => {
    const risk = riskOf(planned.caseId);
    const testers = [...new Set([...viewers, risk.ownerId, ...(risk.archivedById ? [risk.archivedById] : [])])];
    // A seeded event is expected as stored; a risk ready to escalate is expected to make the ELT one.
    const events = risk.events.length > 0
      ? risk.events.map((event) => ({ riskId: risk.id, level: event.level, recipients: event.recipients, notNotifiedCount: event.notNotifiedCount, noContactsSet: false }))
      : planned.caseId === "RSK-READY" ? [eventFor(risk, "elt", contacts.elt)] : [];
    const ownerChange = (userId: string) => (planned.earlierOwner
      ? [outcome("owner-change", { riskId: risk.id, owner: userIds[planned.earlierOwner] }, refusalOf(notFound(userId, risk), notEditor(userId, risk)))]
      : []);
    return testers.map((userId) => {
      const found = seesRisk(userId, risk);
      return entry(planned.caseId, userId, {
        register: namedFilters(risk).map((filter) => register(userId, filter)),
        matrix: [counts(userId, risk.escalation ? { escalated: true } : {}, "synthetic")],
        page: page(userId, risk),
        outcomes: [...stateOutcomes(userId, risk), ...ownerChange(userId)],
        events,
        ratings: [ratingOf(risk)],
        connectorTests: [{ test: "read the risk through CON-08 as the seeded user", expected: found ? "returned" : "not returned" }],
      });
    });
  });

  const ready = riskOf("RSK-READY");
  const unknownId = hubRowId("person", 7999);
  const contactCases = ([
    ["RSK-5-1", "elt", contacts.elt],
    ["RSK-5-2", "board", contacts.board],
    ["RSK-5-3", layout.plan.emptyContactListLevel, []],
  ] as Array<[string, Level, string[]]>).flatMap(([caseId, level, list]) => [
    entry(caseId, userIds.admin, {
      outcomes: [
        outcome("change-contacts", { level, contacts: list }),
        outcome("change-contacts", { level, contacts: [unknownId] }, [true, "contact_not_hub_user", "contacts"]),
      ],
      events: [eventFor(ready, level, list)],
    }),
    entry(caseId, userIds.lead, {
      outcomes: [outcome("change-contacts", { level, contacts: list }, [true, "not_allowed"])],
      events: [eventFor(ready, level, list)],
    }),
  ]);

  const person = (row: number) => hubRowId("person", row);
  const linkCase = (caseId: string, risk: LaidRisk, role: string, testers: string[], attempts: (userId: string) => Outcome[]) => testers.map((userId) => entry(caseId, userId, {
    register: [register(userId, { role: layout.roleIds[role] })], page: page(userId, risk), outcomes: attempts(userId),
  }));
  const gated = (userId: string, risk: LaidRisk, attempt: string, input: Record<string, unknown>, rule?: [boolean, string, string?]) =>
    outcome(attempt, { riskId: risk.id, ...input }, refusalOf(notFound(userId, risk), notEditor(userId, risk), ...(rule ? [rule] : [])));
  const leads = [userIds.lead, userIds.leadSensitive];
  const hiddenFromSensitive = (userId: string, field: string): [boolean, string, string] => [userId === userIds.leadSensitive, "record_not_found", field];
  const cellRisk = riskOf("RSK-2-1");
  const escalatedRisk = riskOf("RSK-ESC-ELT");
  const linkCases = [
    ...linkCase("RSK-6-1", ready, "Regulator", [userIds.lead, userIds.engagerGeneral], (userId) => [
      gated(userId, ready, "link-person", { person: person(2), role: layout.roleIds.Regulator }),
      gated(userId, ready, "end-link", { linkId: ready.links[0].id }),
    ]),
    ...linkCase("RSK-6-2", ready, "Distributor", [userIds.lead, userIds.engagerGeneral], (userId) => [
      gated(userId, ready, "link-person", { person: person(1), role: layout.roleIds.Distributor }, [true, "wrong_side_role", "role"]),
    ]),
    ...linkCase("RSK-6-3", riskOf("RSK-CLEARED"), "retired", [userIds.lead, userIds.engagerGeneral], (userId) => [
      gated(userId, ready, "link-person", { person: person(2), role: layout.roleIds.retired }, [true, "retired_value", "role"]),
    ]),
    ...linkCase("RSK-6-4", cellRisk, "Owner", leads, (userId) => [
      gated(userId, cellRisk, "link-person", { person: person(3), role: layout.roleIds.Regulator }, hiddenFromSensitive(userId, "person")),
    ]),
    ...linkCase("RSK-6-5", escalatedRisk, "Policy setter", leads, (userId) => [
      gated(userId, ready, "relate", { table: "issue", record: hubRowId("issue", 3) }, hiddenFromSensitive(userId, "record")),
      gated(userId, ready, "relate", { table: "issue", record: hubRowId("issue", 1) }, [true, "already_related"]),
      gated(userId, ready, "end-relation", { relationId: ready.relations[0].id }),
    ]),
  ];

  const newRisk = {
    title: "A new synthetic risk", category: ready.categoryId!, description: "A synthetic description.", actions: "A synthetic action.",
    likelihood: 3, consequence: 3, owner: userIds.lead, scope: "network", sensitivity: "general",
  };
  const ownerCases = ["execFull", "approver", "relOwnerOnly", "retailEngager"].map((profile, index) => entry(`RSK-7-${index + 1}`, userIds.lead, {
    outcomes: [
      outcome("create", { ...newRisk, owner: userIds[profile] }, [true, "owner_cannot_own", "owner"]),
      outcome("owner-change", { riskId: ready.id, owner: userIds[profile] }, [true, "owner_cannot_own", "owner"]),
    ],
  }));

  const bad = (change: Record<string, unknown>, field: string, refusal = "bad_request") => outcome("create", { ...newRisk, ...change }, [true, refusal, field]);
  const retiredCategory = layout.categories.find((category) => !category.active)!.id;
  const validationCases = [
    [bad({ likelihood: 0 }, "likelihood")],
    [bad({ likelihood: 6 }, "likelihood")],
    [bad({ consequence: 0 }, "consequence")],
    [bad({ consequence: 6 }, "consequence")],
    [bad({ title: "" }, "title")],
    [bad({ category: hubRowId("category", 7999) }, "category"), bad({ category: retiredCategory }, "category", "retired_value")],
    [outcome("create", { ...newRisk, description: "", actions: "" })],
  ].map((outcomes, index) => entry(`RSK-8-${index + 1}`, userIds.lead, { outcomes }));

  // Home's "Open risks" card (FR-031, SC-011): the 25 counts of the open risks each seeded user may open.
  const homeCases = inputs.users.map((user) => entry("RSK-HOME", user.hubUserId, { matrix: [counts(user.hubUserId, { status: "open" }, "synthetic")] }));

  return {
    packVersion: inputs.packVersion,
    matrixConfigurations: CONFIGURATIONS.map((configurationId) => ({
      configurationId,
      accepted: configurationId !== REFUSED_CONFIGURATION,
      cells: matrices[configurationId].cells.map(({ likelihood, consequence, band }) => ({
        likelihood, consequence, bandId: band,
        colourLevel: matrices[configurationId].bands.find((candidate) => candidate.id === band)?.colourLevel ?? null,
      })),
    })),
    entries: [...matrixCases, ...cellCases, ...namedCases, ...contactCases, ...linkCases, ...ownerCases, ...validationCases, ...homeCases],
  };
}

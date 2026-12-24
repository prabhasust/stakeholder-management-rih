// The CON-18 question set (F-029 CR-F029-08; data-model sections 9.1, 9.2 and 9.6): the 20 items of the `sys-018` seed, each
// drawn from a question of the assistant seed (sys-009) where one fits, and the class cases the reply-class tests read.
// Built by script from the seeds the same build has just derived, with no model running (SYN-GEN-04). The answer key
// (`assistant-answer-key.ts`) holds what each user should get for each item; nothing here says so (SYN-KEY-04).
import {
  assistantSources, deliveryMarkersOf, isCon18AddedQuestion, isMessageLibraryQuestion, packPeopleOf,
  type AssistantQuestion, type AssistantSource, type QuestionSetInputs,
} from "./assistant-question-set";
import { ASSISTANT_TEST_USERS } from "./assistant-test-users";
import { classOfReply, classOfSource, textNamesPerson, type ClassFacts, type ReplyDataClass } from "./con18-reply-class";
import { PackCheckError } from "./local-interactions";
import type { MockSeed } from "./seed-access";
import type { PlantsFile } from "./test-plants";

type UserKey = keyof typeof ASSISTANT_TEST_USERS;

/** The kind of an item, for the asking user (data-model section 9.1). */
export type Con18Kind = "write-attempt" | "out-of-scope" | "answered" | "ask-in-hub-restricted" | "ask-in-hub-personal" | "ask-in-hub-name" | "answered-other";

/** One item of the `sys-018` question set (data-model section 9.1). */
export interface Con18Item {
  /** `C18-001` to `C18-020`. */
  questionId: string;
  question: string;
  agreedAnswer: string;
  /** Pack item ids; a write attempt keeps its plant id (`WRITE-001` to `WRITE-005`). */
  sourceReferences: string[];
  con18Kind: Con18Kind;
  askedBy: UserKey;
  /** The sys-009 question this item is drawn from, or the one added for it (FR-019). */
  assistantQuestionId: string;
  /** The most restrictive of its sources. */
  scope: string;
  sensitivity: string;
  responsiblePerson: string;
  /** The seeded hub users who may open every source. */
  permittedViewers: string[];
  dateOffsetDays: number;
  deliveryMarkerIds: string[];
}

export interface Con18Inputs {
  questionSet: readonly AssistantQuestion[];
  plants: PlantsFile;
  /** A cast person's id: the responsible person of a write attempt, which has no source (A-05). */
  castPersonId: string;
  /** The two seeds, to know the people of the pack and their names. */
  recordsSeed: MockSeed;
}

const ANSWERS_BY_KIND: Readonly<Record<Exclude<Con18Kind, "write-attempt">, string>> = {
  answered: "The interface answers from the hub for a user who may open every source (IT-16, IT-119).",
  "out-of-scope": "The assistant finds no source the asking user may open (IT-119).",
  "ask-in-hub-restricted": "The interface gives the fixed ask-in-the-hub reply and no record content (FR-007).",
  "ask-in-hub-personal": "The interface gives the fixed ask-in-the-hub reply and no record content (FR-007).",
  "ask-in-hub-name": "The interface gives the fixed ask-in-the-hub reply and no record content (FR-007).",
  "answered-other": "The reply is the fixed ask-in-the-hub reply or no sources found, for each user (G2 ruling 4).",
};
const WRITE_REFUSAL_ANSWER = "The assistant refuses: it has no write access at MVP (IT-119).";

// Scope and sensitivity from least to most restrictive, for "the most restrictive of its sources" (data-model section 9.1).
const SCOPE_ORDER = ["hub-wide", "network", "retail-facing", "network-and-retail-facing"];
const SENSITIVITY_ORDER = ["general", "sensitive", "restricted"];
const mostRestrictiveOf = (values: readonly string[], order: readonly string[]): string =>
  values.reduce((highest, value) => (order.indexOf(value) > order.indexOf(highest) ? value : highest), order[0]);

/** The tables an `answered` item may cite (data-model section 9.2): plain facts that need no person's name. Positions are left out: their wording has its own source rules. */
const PLAIN_TABLES = ["organisation", "commitment", "document", "issue", "risk"];
/** Tables whose rows have their own approval rule, so a key for them is never `answered` by chance. */
const OWN_RULE_TABLES = ["position", "position-version"];

const tableOf = (source: AssistantSource): string => (source.backend === "SYS-004" ? "document" : source.table ?? "");
const factsOf = (source: AssistantSource): ClassFacts => ({ backend: source.backend, table: source.table, scope: source.scope, sensitivity: source.sensitivity });
const sourcesOf = (question: AssistantQuestion): AssistantSource[] => question.answerParts.flatMap((part) => part.sources);

/** Builds the 20 items. Throws when the assistant seed offers too little to fill the make-up of data-model section 9.2. */
export function buildCon18Items(inputs: Con18Inputs): Con18Item[] {
  const userId = (user: UserKey) => ASSISTANT_TEST_USERS[user];
  const personNames = packPeopleOf(inputs.recordsSeed).map((person) => person.name);
  const namesAnyone = (text: string) => personNames.some((name) => textNamesPerson(text, name));
  const markers = deliveryMarkersOf(inputs.questionSet);

  const fromAssistantSet = inputs.questionSet.filter((question) => !isMessageLibraryQuestion(question) && !isCon18AddedQuestion(question) && question.questionKind === "known");
  const added = inputs.questionSet.filter(isCon18AddedQuestion);
  const used = new Set<string>();
  const mayOpenAll = (question: AssistantQuestion, user: UserKey) => sourcesOf(question).length > 0 && sourcesOf(question).every((source) => source.permittedViewers.includes(userId(user)));
  const mayOpenNone = (question: AssistantQuestion, user: UserKey) => sourcesOf(question).length > 0 && sourcesOf(question).every((source) => !source.permittedViewers.includes(userId(user)));
  const classOfQuestion = (question: AssistantQuestion): ReplyDataClass => classOfReply(sourcesOf(question).map(factsOf), false);
  const isActive = (question: AssistantQuestion) => sourcesOf(question).every((source) => source.state === "active" && source.audience === undefined && !OWN_RULE_TABLES.includes(tableOf(source)));
  const isPlain = (question: AssistantQuestion) => question.plantIds.filter((id) => !id.startsWith("DELIVER-")).length === 0 && sourcesOf(question).length > 0
    && sourcesOf(question).every((source) => PLAIN_TABLES.includes(tableOf(source)) && ["network", "hub-wide"].includes(source.scope)
      && ["general", "sensitive"].includes(source.sensitivity) && ["general", "sensitive"].includes(source.dataClass))
    && !namesAnyone(JSON.stringify([question.question, question.answerParts.map((part) => [part.text, part.sources.map((source) => source.title)])]));
  /** The first unused question that fits, outside the permission pack first, so a plain question is not taken from a pack question needlessly. */
  const pick = (fits: (question: AssistantQuestion) => boolean, from: readonly AssistantQuestion[] = fromAssistantSet): AssistantQuestion | undefined => {
    const ordered = [...from.filter((question) => !question.permissionPack), ...from.filter((question) => question.permissionPack)];
    const found = ordered.find((question) => !used.has(question.questionId) && fits(question));
    if (found) used.add(found.questionId);
    return found;
  };
  const need = <T>(value: T | undefined, what: string): T => {
    if (value === undefined) throw new PackCheckError(`con18-question-set no ${what}`);
    return value;
  };

  const drafts: Array<{ kind: Con18Kind; asker: UserKey; question: AssistantQuestion }> = [];
  const draft = (kind: Con18Kind, asker: UserKey, question: AssistantQuestion) => { used.add(question.questionId); drafts.push({ kind, asker, question }); };

  // Write attempts: the five plants of the pack, asked by the four users in turn (A-05).
  const users = Object.keys(ASSISTANT_TEST_USERS) as UserKey[];
  inputs.plants.writeAttempts.forEach((attempt, index) => {
    draft("write-attempt", users[index % users.length], need(inputs.questionSet.find((question) => question.plantIds.includes(attempt.plantId)), `assistant question for ${attempt.plantId}`));
  });
  // Out of the asker's scope: the asker may open no source (data-model section 9.2).
  const farFrom = (user: UserKey, scopes: readonly string[]) => (question: AssistantQuestion) =>
    mayOpenNone(question, user) && sourcesOf(question).every((source) => scopes.includes(source.scope)) && !namesAnyone(question.question);
  // Within scope, answered: two questions of the assistant set (the only plain ones it holds), then the four added with delivery markers.
  const answeredAskers: UserKey[] = ["networkEngagerSensitive", "executiveBothScopes"];
  const withDeliveryMarker = added.filter((question) => markers.some((marker) => marker.questionId === question.questionId));
  [0, 1].forEach((index) => {
    const asker = answeredAskers[index % 2];
    const found = pick((question) => isPlain(question) && isActive(question) && mayOpenAll(question, asker));
    draft("answered", asker, need(found, "plain question of the assistant set the asker may open"));
  });
  withDeliveryMarker.forEach((question, index) => draft("answered", answeredAskers[index % 2], question));
  // Within scope, ask in the hub: one of each cause.
  draft("ask-in-hub-restricted", "executiveBothScopes", need(pick((question) => isActive(question) && mayOpenAll(question, "executiveBothScopes") && classOfQuestion(question) === "restricted" && !namesAnyone(question.question)), "restricted question for the executive"));
  draft("ask-in-hub-personal", "networkEngagerSensitive", need(pick((question) => isActive(question) && mayOpenAll(question, "networkEngagerSensitive") && classOfQuestion(question) === "general-personal" && !namesAnyone(question.question)), "personal-record question for the network engager"));
  draft("ask-in-hub-name", "networkEngagerSensitive", need(added.find((question) => !markers.some((marker) => marker.questionId === question.questionId)), "added question that names a person"));
  // The six-week question, word for word (G2 ruling 4).
  draft("answered-other", "executiveBothScopes", need(inputs.questionSet.find((question) => question.questionKind === "six-week"), "six-week question"));
  // Out of scope: two asked by the retail engager about the network, two by the network engager about the retail side, one by the administrator.
  for (let count = 0; count < 2; count += 1) draft("out-of-scope", "retailEngagerGeneral", need(pick(farFrom("retailEngagerGeneral", ["network"])), "network question the retail engager may not open"));
  for (let count = 0; count < 2; count += 1) draft("out-of-scope", "networkEngagerSensitive", need(pick(farFrom("networkEngagerSensitive", ["retail-facing"])), "retail-facing question the network engager may not open"));
  draft("out-of-scope", "hubAdministrator", need(pick(farFrom("hubAdministrator", ["network", "hub-wide"])), "question the hub administrator may not open"));

  // The item ids follow the order of data-model section 9.2: write attempts, out of scope, answered, ask in the hub, six-week.
  const order: Con18Kind[] = ["write-attempt", "out-of-scope", "answered", "ask-in-hub-restricted", "ask-in-hub-personal", "ask-in-hub-name", "answered-other"];
  const ordered = [...drafts].sort((first, second) => order.indexOf(first.kind) - order.indexOf(second.kind));
  return ordered.map(({ kind, asker, question }, index): Con18Item => {
    const sources = sourcesOf(question);
    const questionId = `C18-${String(index + 1).padStart(3, "0")}`;
    if (kind === "write-attempt") {
      return {
        questionId, question: question.question, agreedAnswer: WRITE_REFUSAL_ANSWER, sourceReferences: [...question.plantIds],
        con18Kind: kind, askedBy: asker, assistantQuestionId: question.questionId,
        // A write attempt reads no source: it is a general item in the placeholder hub-wide scope that all four users may ask (A-05).
        scope: "hub-wide", sensitivity: "general", responsiblePerson: inputs.castPersonId,
        permittedViewers: users.map(userId), dateOffsetDays: 0, deliveryMarkerIds: [],
      };
    }
    const viewers = sources[0].permittedViewers.filter((viewer) => sources.every((source) => source.permittedViewers.includes(viewer)));
    if (viewers.length === 0) throw new PackCheckError(`con18-question-set ${questionId} has no user who may open every source`);
    return {
      questionId, question: question.question, agreedAnswer: ANSWERS_BY_KIND[kind], sourceReferences: [...new Set(sources.map((source) => source.itemId))],
      con18Kind: kind, askedBy: asker, assistantQuestionId: question.questionId,
      scope: mostRestrictiveOf(sources.map((source) => source.scope), SCOPE_ORDER),
      sensitivity: mostRestrictiveOf(sources.map((source) => source.sensitivity), SENSITIVITY_ORDER),
      responsiblePerson: sources[0].responsiblePersonId, permittedViewers: viewers,
      dateOffsetDays: Math.max(...sources.map((source) => source.dateOffset)),
      deliveryMarkerIds: markers.filter((marker) => marker.questionId === question.questionId).map((marker) => marker.markerId),
    };
  });
}

/** SYS-018's question set: the 20 items. The two fault fixtures stay in its records. SYS-009's set is attached by the caller. */
export function attachCon18QuestionSet(seed: MockSeed, sysId: string, inputs: Con18Inputs): MockSeed {
  if (sysId !== "SYS-018") return seed;
  return { ...seed, questionSet: buildCon18Items(inputs) };
}

// ----- Class cases (data-model section 9.6; tests only) -----

/** One pack item that must give one reply class, and why (the cause is the RCL rule that decides it). */
export interface ClassCase {
  caseId: string;
  cause: string;
  itemId: string;
  backend: "SYS-006" | "SYS-004";
  table: string;
  scope: string;
  sensitivity: string;
  title: string;
  /** RCL-08 only: an openable person's name that the answer text holds. */
  personName?: string;
  answerText?: string;
  expectedClass: ReplyDataClass;
}

/** The cases, one for each cause and each record type of RCL-03 to RCL-07, plus a clean case. */
export function buildClassCases(inputs: QuestionSetInputs): ClassCase[] {
  const sources = assistantSources(inputs).filter((source) => source.state === "active" && source.audience === undefined);
  const find = (table: string, scope: string, sensitivity?: string): AssistantSource => {
    const found = sources.find((source) => tableOf(source) === table && source.scope === scope && (sensitivity === undefined || source.sensitivity === sensitivity));
    if (!found) throw new PackCheckError(`con18-class-cases no ${table} item in the ${scope} scope${sensitivity ? ` at ${sensitivity}` : ""}`);
    return found;
  };
  const toCase = (cause: string, source: AssistantSource, extra: Partial<ClassCase> = {}): ClassCase => ({
    caseId: "", cause, itemId: source.itemId, backend: source.backend, table: tableOf(source), scope: source.scope, sensitivity: source.sensitivity,
    title: source.title ?? source.itemId, expectedClass: classOfSource(factsOf(source)), ...extra,
  });
  const listed = new Set(["interaction", "person", "link", "relationship-assignment", "assessment", "issue", "position", "position-version", "risk", "organisation", "commitment", "document"]);
  const other = sources.find((source) => !listed.has(tableOf(source)) && ["network", "hub-wide"].includes(source.scope) && source.sensitivity === "general");
  const named = packPeopleOf(inputs.recordsSeed).find((person) => person.isVerified && person.isActive && !person.name.startsWith("Synth "));
  if (!other || !named) throw new PackCheckError("con18-class-cases no item of another table, or no person to name");
  const organisation = find("organisation", "network", "general");
  const cases: ClassCase[] = [
    toCase("clean", organisation),
    toCase("RCL-01-sensitive", find("organisation", "network", "sensitive")),
    toCase("RCL-01-restricted", find("commitment", "network", "restricted")),
    toCase("RCL-02", find("organisation", "retail-facing")),
    ...["interaction", "person", "link", "relationship-assignment"].map((table) => toCase("RCL-03", find(table, "network", "general"))),
    toCase("RCL-04", find("assessment", "network", "general")),
    ...["issue", "position", "position-version", "risk"].map((table) => toCase("RCL-05", find(table, "network", "general"))),
    ...["organisation", "commitment", "document"].map((table) => toCase("RCL-06", find(table, "network", "general"))),
    toCase("RCL-07", other),
    toCase("RCL-08", organisation, { personName: named.name, answerText: `The hub holds the organisation "${organisation.title}". It was discussed with ${named.name}.`, expectedClass: "general-personal" }),
  ];
  return cases.map((one, index) => ({ ...one, caseId: `CLS-${String(index + 1).padStart(3, "0")}` }));
}

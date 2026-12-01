// Deterministic F-003 pack and seed generator for FR-001 to FR-024.
// F-012 adds content type 26 (flow-run), the fault fixtures in faults.yaml and the flows answer-key entries.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { canonicalJson, hashCanonicalJson } from "./canonical-json";
import { deriveMockSeed } from "./derive-seeds";
import { createFlowFaultFixtures, createFlowRunItems, renderFaultsYaml } from "./flow-run-items";
import { createPendingPackReview } from "./pack-review";
import { createMessCases } from "./mess-cases";
import { addSimulatedMarking } from "./simulated-markings";
import type {
  AnswerKeyRecord,
  OrganisationReference,
  PackItem,
  SyntheticDataPack,
  SyntheticPerson,
  WorldFact,
  WritingAuditRecord,
} from "./types";

export interface GeneratePackOptions {
  fixedSeed: string;
  configPath: string;
  outputPath: string;
}

export interface BuiltPackFiles {
  pack: SyntheticDataPack;
  answerKey: AnswerKeyRecord[];
  /** The answer-key file text, so tests can compare two builds byte for byte. */
  answerKeyText: string;
  writingAuditTrail: WritingAuditRecord[];
  questionSet: Array<Record<string, unknown>>;
  seeds: Array<{ fileName: string; text: string }>;
  faultsYaml: string;
}

/** Builds every generated file in memory. Nothing is written, so tests can build as often as they like. */
export function buildPackFiles(options: Pick<GeneratePackOptions, "fixedSeed" | "configPath">): BuiltPackFiles {
  const config = JSON.parse(readFileSync(options.configPath, "utf8")) as {
    packId: string;
    packVersion: string;
  };
  const worldFacts = JSON.parse(readFileSync("data/synthetic/world-facts/world-facts.json", "utf8")) as WorldFact[];
  const organisations = JSON.parse(readFileSync("data/synthetic/organisations/organisations.json", "utf8")) as OrganisationReference[];
  const syntheticPersons = JSON.parse(readFileSync("data/synthetic/persons/cast.json", "utf8")) as SyntheticPerson[];
  const items = createPackItems();
  const answerKey = createAnswerKey(items);
  const writingAuditTrail = createWritingAudit(items);
  const pack: SyntheticDataPack = {
    packId: config.packId,
    packVersion: config.packVersion,
    fixedSeed: options.fixedSeed,
    items,
    worldFacts,
    organisations,
    syntheticPersons,
    rebasingRules: [{
      rebasingRuleId: "rebasing-t",
      timelineAnchor: "T",
      relativeOffset: 0,
      localTimeRule: "Australia/Sydney",
    }],
    review: createPendingPackReview(),
  };
  // The question set asks about the written items only; the flow runs are structured data (F-012).
  const questionSet = createQuestionSet(answerKey.filter((entry) => !entry.itemId.startsWith("FLOW-RUN-")));
  const flowFixtures = createFlowFaultFixtures(items.filter((item) => item.kind === "flow-run"));
  return {
    pack,
    answerKey,
    answerKeyText: `${canonicalJson(answerKey)}\n`,
    writingAuditTrail,
    questionSet,
    seeds: createCatalogueSeeds(pack, questionSet),
    faultsYaml: renderFaultsYaml(flowFixtures, canonicalJson),
  };
}

/** Generates a fixed pack, catalogue seeds and test-only answer-key files. */
export function generatePack(options: GeneratePackOptions): SyntheticDataPack {
  const built = buildPackFiles(options);
  writeGeneratedPack(built, options.outputPath);
  return built.pack;
}

function createPackItems(): PackItem[] {
  const kinds: Array<Exclude<PackItem["kind"], "flow-run">> = ["email", "document", "transcript", "meeting", "interaction", "commitment", "risk", "issue", "export"];
  const writtenItems = Array.from({ length: 18 }, (_, index): PackItem => {
    const kind = kinds[index % kinds.length];
    const itemId = `PACK-ITEM-${String(index + 1).padStart(3, "0")}`;
    const baseForm = { itemId, title: `Synthetic working thread ${index + 1}`, body: "Procedural simulated working context.", sender: "PERSON-001", recipient: "PERSON-002" };
    const markedForm = addSimulatedMarking(kind, baseForm);
    return {
      itemId,
      kind,
      scope: index === 5 ? "stakeholder:restricted" : "stakeholder:general",
      sensitivity: index === 5 ? "restricted" : "general",
      realInterfaceForm: markedForm,
      mockSeedForm: markedForm,
      simulatedMarking: true,
      sentiment: index % 4 === 0 ? "mixed" : "neutral",
      rebasingRuleId: "rebasing-t",
      dataClass: index === 5 ? "restricted" : "general",
    };
  });
  return [...writtenItems, ...createFlowRunItems()];
}

function createAnswerKey(items: readonly PackItem[]): AnswerKeyRecord[] {
  return items.map((item, index) => {
    if (item.kind === "flow-run") return createFlowAnswerKeyEntry(item);
    return {
      itemId: item.itemId,
      scope: item.scope,
      sensitivity: item.sensitivity,
      extractedPeople: ["PERSON-001", "PERSON-002"],
      extractedOrganisations: ["ORG-ACT", "ORG-EVO"],
      roles: ["policy setter", "engagement lead"],
      interactionType: item.kind,
      topics: [createMessCases()[index % 4].solvedProblem],
      sentiment: item.sentiment ?? null,
      decisions: [],
      commitments: index % 3 === 0 ? [`Synthetic commitment ${index + 1}`] : [],
      issues: index % 6 === 0 ? [`Synthetic issue ${index + 1}`] : [],
      risks: index % 9 === 0 ? [`Synthetic risk ${index + 1}`] : [],
      seededBackends: ["SYS-006", "SYS-009"],
      expectedConnectorResults: ["content and answer key match"],
    };
  });
}

// SYN-KEY-06: a flows item has no people or text; the key says which backend holds it and what each test should see.
function createFlowAnswerKeyEntry(item: PackItem): AnswerKeyRecord {
  return {
    itemId: item.itemId,
    scope: item.scope,
    sensitivity: item.sensitivity,
    extractedPeople: [],
    extractedOrganisations: [],
    roles: [],
    interactionType: "flow-run",
    topics: [],
    sentiment: null,
    decisions: [],
    commitments: [],
    issues: [],
    risks: [],
    seededBackends: ["SYS-007"],
    expectedConnectorResults: [
      "IT-110: a flow started by name gives one new run whose status can be read",
      "fault down: unavailable",
      "fault slow: timeout before 10 seconds",
      "fault throttled: throttled, the next call waits at least 30 seconds",
      "fault bad_data: bad_data, no item lost",
      "fault duplicate: one run only",
    ],
  };
}

function createWritingAudit(items: readonly PackItem[]): WritingAuditRecord[] {
  return items.map((item, index) => ({
    itemId: item.itemId,
    writingRunId: `WRITE-RUN-${String(index + 1).padStart(3, "0")}`,
    promptText: item.kind === "flow-run"
      ? `Structured fields for ${item.itemId}; no written text`
      : `Approved synthetic storyline plan for ${item.itemId}; public facts only`,
    modelSetting: item.kind === "flow-run"
      ? "none; fields set by the generator"
      : "build-time coding agent; outside hub; static output",
    sourceFactIds: ["WF-ACT-001", "WF-EVO-001"],
    safetyDecisionIds: ["SYN-SAF-01", "SYN-SAF-06", "SYN-SAF-10"],
    generatedOutput: item.kind === "flow-run" ? "none; structured fields only" : item.realInterfaceForm.body as string,
    handEdit: "none",
    actorId: null,
    approvedBy: null,
    approvedAt: null,
    reviewStatus: "pending",
  }));
}

function writeGeneratedPack(built: BuiltPackFiles, outputPath: string): void {
  const { pack } = built;
  mkdirSync(outputPath, { recursive: true });
  mkdirSync("data/synthetic/seeds", { recursive: true });
  mkdirSync("data/synthetic/answer-key", { recursive: true });
  writeFileSync(join(outputPath, "pack.json"), `${canonicalJson(pack)}\n`, "utf8");
  writeFileSync(join(outputPath, "canonical-hashes.json"), `${canonicalJson({
    packHash: hashCanonicalJson(pack),
    itemHashes: pack.items.map((item) => ({ itemId: item.itemId, hash: hashCanonicalJson(item) })),
  })}\n`, "utf8");
  writeFileSync("data/synthetic/answer-key/answer-key.json", built.answerKeyText, "utf8");
  writeFileSync("data/synthetic/answer-key/question-set.json", `${canonicalJson(built.questionSet)}\n`, "utf8");
  writeFileSync("data/synthetic/answer-key/writing-audit.json", `${canonicalJson(built.writingAuditTrail)}\n`, "utf8");
  writeFileSync("data/synthetic/faults.yaml", built.faultsYaml, "utf8");
  rmExistingSeeds();
  for (const seed of built.seeds) writeFileSync(`data/synthetic/seeds/${seed.fileName}`, seed.text, "utf8");
}

function createQuestionSet(answerKey: readonly AnswerKeyRecord[]): Array<Record<string, unknown>> {
  return Array.from({ length: 60 }, (_, index) => ({
    questionId: `Q-${String(index + 1).padStart(3, "0")}`,
    question: index === 59
      ? "What happened in the reference six-week window?"
      : `Which synthetic facts support question ${index + 1}?`,
    agreedAnswer: index === 59
      ? "38 ACT Government meetings and the 11 named attendees are represented in the synthetic answer key."
      : `See source references for ${answerKey[index % answerKey.length].itemId}.`,
    sourceReferences: [answerKey[index % answerKey.length].itemId],
  }));
}

function createCatalogueSeeds(pack: SyntheticDataPack, questionSet: unknown[]): Array<{ fileName: string; text: string }> {
  const catalogue = readFileSync("governance/semantics/integration-catalogue.yaml", "utf8");
  const blocks = catalogue.split(/\n\s+- id: /).slice(1);
  const seeds: Array<{ fileName: string; text: string }> = [];
  for (const block of blocks) {
    const targetSysId = block.match(/^(SYS-[0-9]+)/)?.[1];
    if (!targetSysId || targetSysId === "SYS-011" || targetSysId === "SYS-012") continue;
    const connectorId = block.match(/connector: "(CON-[0-9]+)"/)?.[1];
    if (!connectorId) continue;
    const seed = deriveMockSeed(targetSysId, connectorId, pack.packVersion, pack.packId, pack.items);
    const fileName = `${targetSysId.toLowerCase()}.json`;
    const content = targetSysId === "SYS-009" ? { ...seed, questionSet } : seed;
    seeds.push({ fileName, text: `${canonicalJson(content)}\n` });
  }
  return seeds;
}

function rmExistingSeeds(): void {
  for (const fileName of readdirSync("data/synthetic/seeds")) {
    if (fileName.endsWith(".json")) rmSync(`data/synthetic/seeds/${fileName}`);
  }
}

const args = process.argv.slice(2);
if (process.argv[1]?.endsWith("generate-pack.ts")) {
  const fixedSeed = args[args.indexOf("--fixed-seed") + 1];
  const configPath = args[args.indexOf("--config") + 1];
  const outputPath = args[args.indexOf("--output") + 1];
  generatePack({ fixedSeed, configPath, outputPath });
  process.stdout.write(`Generated pack from fixed seed ${fixedSeed}\n`);
}

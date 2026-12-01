// Deterministic F-003 pack and seed generator for FR-001 to FR-024.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createAuditItems } from "./audit-items";
import { canonicalJson, hashCanonicalJson } from "./canonical-json";
import { createDocumentLabelItems } from "./document-labels";
import { createElevationInputs, createGroupSetup } from "./elevation-inputs";
import { createFaultFixtures } from "./fault-fixtures";
import { createSecurityEventInputs } from "./security-event-inputs";
import { createStaffAccounts } from "./staff-accounts";
import { createSys010Items, deriveConnectorAnswerKeyEntries, deriveMockSeed, deriveSys010Seed } from "./derive-seeds";
import { createPendingPackReview } from "./pack-review";
import { createMessCases } from "./mess-cases";
import type { PackAdditions } from "./pack-additions-types";
import { addSimulatedMarking, SIMULATED_FOOTER } from "./simulated-markings";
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

/** Generates a fixed pack, catalogue seeds and test-only answer-key files. */
export function generatePack(options: GeneratePackOptions): SyntheticDataPack {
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
  writeGeneratedPack(pack, answerKey, writingAuditTrail, options.outputPath);
  return pack;
}

/**
 * Builds everything F-008 adds to the pack from the existing pack items and fixed values only (FR-037).
 * It reads no clock and no random value, so the same pack always gives the same additions (NFR-005).
 */
export function createPackAdditions(
  pack: Pick<SyntheticDataPack, "packId" | "packVersion" | "fixedSeed" | "items">,
): PackAdditions {
  const staffAccounts = createStaffAccounts();
  const auditEventItems = createAuditItems(pack.items, staffAccounts);
  const documentLabelItems = createDocumentLabelItems(pack.items);
  const securityEventInputs = createSecurityEventInputs(staffAccounts, pack.fixedSeed);
  const elevationScenarioInputs = createElevationInputs();
  return {
    packId: pack.packId,
    packVersion: pack.packVersion,
    staffAccounts,
    auditEventItems,
    documentLabelItems,
    securityEventInputs,
    elevationScenarioInputs,
    faultFixtures: createFaultFixtures(staffAccounts, pack.fixedSeed),
    answerKeyEntries: deriveConnectorAnswerKeyEntries(auditEventItems, documentLabelItems, securityEventInputs, elevationScenarioInputs),
  };
}

/** The files the additions are written to: the pack side, the two mock inputs and the fault fixtures. */
export function packAdditionFiles(additions: PackAdditions, outputPath: string): Array<{ path: string; value: unknown }> {
  const { packId, packVersion } = additions;
  const marker = "SIMULATED DATA";
  return [
    {
      path: join(outputPath, "pack-additions.json"),
      value: { packId, packVersion, staffAccounts: additions.staffAccounts, auditEventItems: additions.auditEventItems, documentLabelItems: additions.documentLabelItems },
    },
    {
      path: "data/synthetic/inputs/sys-011-events.json",
      value: { marker, packId, packVersion, securityEventInputs: additions.securityEventInputs },
    },
    {
      path: "data/synthetic/inputs/sys-012-requests.json",
      value: { marker, packId, packVersion, groupSetup: createGroupSetup(additions.staffAccounts), elevationScenarioInputs: additions.elevationScenarioInputs },
    },
    { path: "data/synthetic/answer-key/faults.json", value: additions.faultFixtures },
  ];
}

export function createPackItems(): PackItem[] {
  const kinds: Array<Exclude<PackItem["kind"], "audit-event" | "document-labels">> = ["email", "document", "transcript", "meeting", "interaction", "commitment", "risk", "issue", "export"];
  return Array.from({ length: 18 }, (_, index) => {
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
}

export function createAnswerKey(items: readonly PackItem[]): AnswerKeyRecord[] {
  return items.map((item, index) => ({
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
  }));
}

function createWritingAudit(items: readonly PackItem[]): WritingAuditRecord[] {
  return items.map((item, index) => ({
    itemId: item.itemId,
    writingRunId: `WRITE-RUN-${String(index + 1).padStart(3, "0")}`,
    promptText: `Approved synthetic storyline plan for ${item.itemId}; public facts only`,
    modelSetting: "build-time coding agent; outside hub; static output",
    sourceFactIds: ["WF-ACT-001", "WF-EVO-001"],
    safetyDecisionIds: ["SYN-SAF-01", "SYN-SAF-06", "SYN-SAF-10"],
    generatedOutput: item.realInterfaceForm.body as string,
    handEdit: "none",
    actorId: null,
    approvedBy: null,
    approvedAt: null,
    reviewStatus: "pending",
  }));
}

function writeGeneratedPack(
  pack: SyntheticDataPack,
  answerKey: readonly AnswerKeyRecord[],
  writingAuditTrail: readonly WritingAuditRecord[],
  outputPath: string,
): void {
  mkdirSync(outputPath, { recursive: true });
  mkdirSync("data/synthetic/seeds", { recursive: true });
  mkdirSync("data/synthetic/inputs", { recursive: true });
  mkdirSync("data/synthetic/answer-key", { recursive: true });
  const additions = createPackAdditions(pack);
  for (const file of packAdditionFiles(additions, outputPath)) {
    writeFileSync(file.path, `${canonicalJson(file.value)}\n`, "utf8");
  }
  writeFileSync(join(outputPath, "pack.json"), `${canonicalJson(pack)}\n`, "utf8");
  writeFileSync(join(outputPath, "canonical-hashes.json"), `${canonicalJson({
    packHash: hashCanonicalJson(pack),
    itemHashes: pack.items.map((item) => ({ itemId: item.itemId, hash: hashCanonicalJson(item) })),
  })}\n`, "utf8");
  // The F-008 entries follow the F-003 records in the same file; the question set stays built from the F-003 records.
  writeFileSync("data/synthetic/answer-key/answer-key.json", `${canonicalJson([...answerKey, ...additions.answerKeyEntries])}\n`, "utf8");
  writeFileSync("data/synthetic/answer-key/question-set.json", `${canonicalJson(createQuestionSet(answerKey))}\n`, "utf8");
  writeFileSync("data/synthetic/answer-key/writing-audit.json", `${canonicalJson(writingAuditTrail)}\n`, "utf8");
  generateCatalogueSeeds(pack);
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

function generateCatalogueSeeds(pack: SyntheticDataPack): void {
  const catalogue = readFileSync("governance/semantics/integration-catalogue.yaml", "utf8");
  const blocks = catalogue.split(/\n\s+- id: /).slice(1);
  rmExistingSeeds();
  for (const block of blocks) {
    const targetSysId = block.match(/^(SYS-[0-9]+)/)?.[1];
    if (!targetSysId || targetSysId === "SYS-011" || targetSysId === "SYS-012") continue;
    const connectorId = block.match(/connector: "(CON-[0-9]+)"/)?.[1];
    if (!connectorId) continue;
    if (targetSysId === "SYS-010") {
      // F-008 replaces the generic items with the audit events and document labels (FR-033).
      const sys010Seed = deriveSys010Seed(pack.packId, pack.packVersion, createSys010Items(pack.items));
      writeFileSync("data/synthetic/seeds/sys-010.json", `${canonicalJson(sys010Seed)}\n`, "utf8");
      continue;
    }
    const seed = deriveMockSeed(targetSysId, connectorId, pack.packVersion, pack.packId, pack.items);
    if (targetSysId === "SYS-009") {
      const questionSet = JSON.parse(readFileSync("data/synthetic/answer-key/question-set.json", "utf8")) as unknown[];
      writeFileSync(
        `data/synthetic/seeds/${targetSysId.toLowerCase()}.json`,
        `${canonicalJson({ ...seed, questionSet })}\n`,
        "utf8",
      );
      continue;
    }
    writeFileSync(`data/synthetic/seeds/${targetSysId.toLowerCase()}.json`, `${canonicalJson(seed)}\n`, "utf8");
  }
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

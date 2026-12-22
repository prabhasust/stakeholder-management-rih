// Deterministic Local pack and seed generator for FR-001 to FR-020 (extends the F-003 generator, research R1).
// F-012 adds content type 26 (flow-run) and the flows answer-key entries.
// The whole pack is built in memory first. Files are written only after every check has passed (FR-012).
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { canonicalJson, hashCanonicalJson } from "./canonical-json";
import { createFlowRunItems } from "./flow-run-items";
import { createAuditItems, ordinaryDocuments, SENSITIVITY_LABEL_IDS, toAuditEventItem } from "./audit-items";
import { createInputAnswerKeyEntries, createSys010AnswerKeyEntries } from "./connector-answer-key";
import { createDocumentLabelItems, toDocumentLabelItem } from "./document-labels";
import { documentsAnswerKeyFields, documentsFaultFixtureEntries } from "./documents-answer-key";
import { outlookAnswerKeyEntries, outlookOptInSummary, type OutlookAnswerKeyEntry, type OutlookOptInSummary } from "./outlook-answer-key";
import { createAddedDocumentItems, deriveDocumentsSeedItems } from "./documents-seed";
import { createElevationInputs, createGroupSetup } from "./elevation-inputs";
import { createFaultFixtures } from "./fault-fixtures";
import { createSecurityEventInputs } from "./security-event-inputs";
import { createStaffAccounts, staffAccountsOfPackItems } from "./staff-accounts";
import { simulationCastProblems, staffAccountProblems, type IdentityAccount } from "./reconcile-user-sets";
import type { ConnectorAnswerKeyEntry, PackAdditions } from "./pack-additions-types";
import { deriveMockSeed, isFaultFixture, itemsForTarget, loadSeedRouting, readCatalogueTargets, reconcileSeedWithPack, routeItem } from "./derive-seeds";
import { buildShellAnswerKey, type ShellAnswerKey } from "./shell/generate-shell-answer-key";
import { createAccessAnswerKey, repointRecordsPlants, type AccessAnswerKey } from "./access-answer-key";
import { createAccessSettingValues, accessSettingRows } from "./access-settings-seed";
import {
  buildAssistantQuestionSet, createAiSwitchItem, createRecordTrapItem, createSuggestedQuestionsItem, deliveryMarkersOf, plantOpinionMarker, repointAssistantAccessPlant,
  SIX_WEEK_QUESTION, type AssistantQuestion, type NameInputs, type QuestionSetInputs,
} from "./assistant-question-set";
import { buildAssistantAnswerKey, suggestableKnownQuestions, type AssistantAnswerKey } from "./assistant-answer-key";
import { attachCon18QuestionSet, buildClassCases, type ClassCase, type Con18Item } from "./con18-question-set";
import {
  SIM_62_ACCOUNTS, SYN_53_ACCOUNTS, deriveSeededHubUsers, directoryRecordsOfItems, hubWideClearanceOf, resolveSeededUserAliases,
  type AccountCounts, type SeededHubUserEntry,
} from "./derive-seeded-hub-users";
import { buildDirectory, recordGeneration, DirectoryStopped, type Directory, type DirectoryInputs, type DirectoryOptions, type GenerationLog, type IdentityAnswerKey } from "./directory/generate-directory";
import { buildDirectoryChanges, DirectoryChangesStopped, writeDirectoryChangeFiles, type BuiltDirectoryChanges } from "./directory/generate-directory-changes";
import {
  buildChangeScenarios, SCENARIO_FOLDER, scenarioCastAccounts, writeChangeScenarioFiles,
} from "./directory/generate-change-scenarios";
import { createHubRecordItems, packInteractionRowId } from "./hub-records";
import { createFrameworkItems } from "./framework-items";
import { createSys020AnswerKeyEntries, type MessagingAnswerKeyEntry } from "./messaging-answer-key";
import { createMessagingPackItems } from "./messaging-events";
import { createSaasEventItems, isSaasEventItem } from "./saas-items";
import { F039_KINDS, createF039Items, type F039Inputs } from "./f039-items";
import { createF039AnswerKey, type F039AnswerKeyEntry } from "./f039-answer-key";
import { addSaasAnswerKey } from "./saas-answer-key";
import { createRegisterItems, loadRegisterInputs, registerInventedNameItemIds } from "./register-items";
import { createRegisterAnswerKey, type RegisterAnswerKey } from "./register-answer-key";
import { layoutRisks, RISK_PLAN_PATH } from "./risk-layout";
import { createAiCaptureAnswerKey, createCaptureAnswerKey, type CaptureAnswerKey } from "./capture-answer-key";
import { buildAiCaptureCases, captureOwnerOf, createAiCaptureItems, type AiCaptureInput } from "./ai-capture-cases";
import { deriveCapturePrompts, deriveCaptureProposals, sourcesOfSeeds, type CapturePrompt } from "./ai-capture-seed";
import { loadCapturePlan } from "./capture-plan";
import { createCaptureItems } from "./capture-items";
import { createMigrationAnswerKey, withNewContacts, type MigrationAnswerKey } from "./migration-answer-key";
import { createMigrationFiles, type MigrationFile } from "./migration-items";
import { createNotesItems } from "./notes-items";
import { createWorkbookItems } from "./workbook-items";
import { riskItemsOf } from "./risk-items";
import { layoutMessageLibrary, MESSAGE_LIBRARY_PLAN_PATH, type MessageLibraryLayout } from "./message-library-layout";
import { messageLibraryItemsOf } from "./message-library-items";
import { createMessageLibraryAnswerKey, type MessageLibraryAnswerKey } from "./message-library-answer-key";
import { createRiskAnswerKey, type RiskAnswerKey } from "./risk-answer-key";
import { layoutRelationships, RELATIONSHIP_PLAN_PATH, type SeedRow } from "./relationship-layout";
import { isRelationshipRow, relationshipItemsOf } from "./relationship-items";
import { createRelationshipAnswerKey, type RelationshipAnswerKey } from "./relationship-answer-key";
import { ACTIVITY_PLAN_PATH, layoutActivity, type SeedRow as ActivitySeedRow } from "./activity-layout";
import { activityItemsOf } from "./activity-items";
import { createActivityAnswerKey, type ActivityAnswerKey } from "./activity-answer-key";
import { BRIEFING_PLAN_PATH, layoutBriefing } from "./briefing-layout";
import { briefingItemsOf } from "./briefing-items";
import { briefingSeedLinesOf, createBriefingAnswerKey, type BriefingAnswerKey } from "./briefing-answer-key";
import { DATA_QUALITY_PLAN_PATH, layoutDataQuality, type DataQualityLayout, type WorldRow as DataQualityRow } from "./data-quality-layout";
import { dataQualityItemsOf } from "./data-quality-items";
import { createDataQualityAnswerKey, type DataQualityAnswerKey } from "./data-quality-answer-key";
import { COMMITMENT_PLAN_PATH, interactionFactsOf, layoutCommitments } from "./commitment-layout";
import { commitmentItemsOf } from "./commitment-items";
import { createCommitmentAnswerKey, type CommitmentAnswerKey } from "./commitment-answer-key";
import { ACCOUNTABILITY_PLAN_PATH, layoutAccountability } from "./accountability-layout";
import { accountabilityItemsOf } from "./accountability-items";
import { createAccountabilityAnswerKey, type AccountabilityAnswerKey } from "./accountability-answer-key";
import { DOCUMENT_PLAN_PATH, layoutDocuments, type ExistingFile } from "./document-layout";
import { documentItemsOf, hasNoLabel, plannedFilesOf } from "./document-items";
import { createDocumentAnswerKey, type DocumentAnswerKey } from "./document-answer-key";
import { createRoleLensItems, layoutRoleLens, loadRoleLensInputs, roleLensInventedTextItemIds } from "./role-lens-items";
import { createRoleLensAnswerKey, type RoleLensAnswerKey } from "./role-lens-answer-key";
import { uploadFilesOf, type UploadFile } from "./document-upload-files";
import { layoutAdmin, preMigrationSeedOf } from "./admin-items";
import { createAdminAnswerKey, type AdminAnswerKey } from "./admin-answer-key";
import {
  createInteractionItems, INTERACTION_PLAN_PATH, interactionInventedTextItemIds, packInteractionsOf, sourceRecordsOf,
  type InteractionInputs, type InteractionPlan, type SeededSourceRecord,
} from "./interaction-items";
import { createInteractionAnswerKey, type InteractionAnswerKey } from "./interaction-answer-key";
import { buildPolicyWatch, type PolicyWatchBuild } from "./policy-watch-build";
import { PUBLIC_SOURCES_TEMPLATES_PATH, buildPublicSources, type PublicSourcesBuild } from "./public-sources-build";
import { buildDesignSystem } from "./design-system-items";
import { createDesignSystemAnswerKey, type DesignSystemAnswerKey } from "./design-system-answer-key";
import { createStyleGuideSample, type StyleGuideSample } from "./style-guide-sample";
import { buildFamilies, type FamiliesBuild } from "./families-build";
import { createFrameworkAnswerKey, type FrameworkAnswerKey, type FrameworkAnswerKeyInputs } from "./framework-answer-key";
import { buildLocalCast } from "./local-cast";
import { isRecordsItem, recordsConnectorTests, recordsFaultFixtureEntries, type RecordsKeyContext } from "./records-answer-key";
import { PackCheckError, buildLocalInteractions, checkPackIntegrity, loadGenerationPlan, loadPhraseBanks } from "./local-interactions";
import { NameScreeningError, loadScreeningResources, matchAgainstList } from "./name-screening";
import { DEFAULT_MAX_LIST_AGE_DAYS, OfficeHolderListError, checkListDate, parseOfficeHolderList, readSuppliedListFile } from "./office-holder-list";
import type { OfficeHolderEntry } from "./office-holder-list";
import { writePayloadFreeAudit } from "./observability";
import { createPendingPackReview } from "./pack-review";
import type { MockSeed } from "./seed-access";
import { buildScreeningRecord, renderNameScreenReport } from "./screening-record";
import { placePlants, plantReportsOpinionMarker } from "./test-plants";
import { countMeetingItemsAboveGeneral, deriveTeamsNotificationRecords, TEAMS_NOTIFICATIONS_FILE, TEAMS_TARGET } from "./teams-items";
import { createTeamsAnswerKey, type TeamsAnswerKey } from "./teams-answer-key";
import { referenceRowItems } from "./reference-rows";
import { OWN_G_COMMITMENT_ID, REFERENCE_TARGET, REPORTING_TARGET, WAREHOUSE_TARGET, widerBackendTestItems } from "./wider-backend-forms";
import { addWiderAnswerKey, createWiderAnswerKey, type ExportExpectations } from "./wider-answer-key";
import { assertReportsSeed, deriveReportsSeed, repointReportsAccessPlant } from "./reports-seed";
import { createReportsAnswerKey, type ReportsAnswerKey } from "./reports-answer-key";
import type { PlantsFile, PlacedPlants } from "./test-plants";
import type { AnswerKeyRecord, OrganisationReference, PackItem, SyntheticDataPack, WorldFact, WritingAuditRecord } from "./types";
import { buildSimulationCast, withDirectoryCastAdditions } from "./simulation-cast";
import type { SimulationCastBuild } from "./simulation-cast";
import { outlookAddressProblems, validatePackSafety } from "./validate-safety";
import {
  applyOutlookClassCaps, calendarOptInOf, castToHubUserProblems, createOutlookPackItems, isOutlookTarget,
  type OutlookConfig, type OutlookSeedContext,
} from "./mail-calendar-forms";

export interface SuppliedList {
  entries: OfficeHolderEntry[];
  entriesWithNoOrganisation: number;
  listDate: string;
  listIdentifier: string;
}

export interface BuildOptions {
  fixedSeed: string;
  configPath: string;
  // Held in memory only; never written (FR-015). Absent means the committed test list.
  suppliedList?: SuppliedList;
  // F-004: where the directory step reads its inputs and its log. Absent means the committed inputs and no log yet.
  directory?: DirectoryOptions;
}

export interface BuiltPack {
  pack: SyntheticDataPack;
  plants: PlantsFile;
  seeds: MockSeed[];
  /** F-004: the identity answer key and the generation log after this build (written by `writeLocalPack`). */
  directory: { answerKey: IdentityAnswerKey; log: GenerationLog };
  /** F-010: what the web app shell should show for each seeded account (written by `writeLocalPack`). */
  shellAnswerKey: ShellAnswerKey;
  /** The pack items' entries, then F-043's, then F-008's, which give each connector test and its result as a pair. */
  answerKey: Array<AnswerKeyRecord | ConnectorAnswerKeyEntry | OutlookAnswerKeyEntry | OutlookOptInSummary | MessagingAnswerKeyEntry>;
  /** The assistant's question set (F-019), as the sys-009 seed holds it. */
  questionSet: AssistantQuestion[];
  /** The assistant answer key (F-019 T017), one entry per assistant seed item. */
  assistantAnswerKey: AssistantAnswerKey;
  /** F-029 (data-model section 9.6): one pack item for each cause and record type of the reply class rules, for tests only. */
  con18ClassCases: ClassCase[];
  writingAudit: WritingAuditRecord[];
  report: string;
  /** F-043's simulation cast: the probe identity, its users and the sample scenario items (FR-032). */
  simulation: SimulationCastBuild;
  /** F-008's staff accounts, SYS-010 view, mock inputs, fault fixtures and answer-key entries (FR-033 to FR-037). */
  additions: PackAdditions;
  /** F-006: the seeded hub users file and the alias table (T031), written beside the pack. */
  access: { seededHubUsersFile: SeededHubUsersFile; aliases: Array<{ aliasId: string; hubUserId: string }>; answerKey: AccessAnswerKey };
  /** F-039: the answer key of the Dynamics 365, Power App and portal items, in its own file (CR-F039-04). */
  f039: { answerKey: F039AnswerKeyEntry[] };
  /** F-013: the framework answer key and the inputs it was made from (so a test can make it again and compare). */
  framework: { answerKey: FrameworkAnswerKey; inputs: FrameworkAnswerKeyInputs };
  /** F-009: the access-change answer key and the change records (written by `writeLocalPack`, key first). */
  directoryChanges: Pick<BuiltDirectoryChanges, "answerKey" | "changeRecords">;
  /** F-009 (T048): the engine scenario files of FR-019, by file name (written by `writeLocalPack`). */
  changeScenarios: Map<string, string>;
  /** F-014: the register answer key, written before the register items, and the log of that order (SYN-GEN-03). */
  register: { answerKey: RegisterAnswerKey; generationLog: RegisterGenerationLog };
  /** F-016: the interaction answer key, written before the interaction items, and the log of that order (SYN-GEN-03). */
  interaction: { answerKey: InteractionAnswerKey; generationLog: InteractionGenerationLog };
  /** F-023: the risk answer key, written before the risk items, and the log of that order. */
  risks: { answerKey: RiskAnswerKey; generationLog: RiskGenerationLog };
  /** F-022: the issues and positions answer key, written before the items, the log of that order and the wording review record (DEC-F022-14). */
  messageLibrary: { answerKey: MessageLibraryAnswerKey; generationLog: MessageLibraryGenerationLog; review: MessageLibraryReview };
  /** F-025: the relationship answer key, written before the relationship items, and the log of that order. */
  relationships: { answerKey: RelationshipAnswerKey; generationLog: RelationshipGenerationLog };
  /** F-027 (FR-045): the reports answer key, written beside the others; test material only. */
  reports: { answerKey: ReportsAnswerKey };
  /** F-032: what the Teams seed holds and what it leaves out (types 5 and 6 above general are counted, not seeded, P-09). */
  teams: { generationLog: TeamsGenerationLog; answerKey: TeamsAnswerKey; notificationSeed: Record<string, unknown> };
  /** F-035: the activity answer key, written before the activity items, and the log of that order. */
  activity: { answerKey: ActivityAnswerKey; generationLog: ActivityGenerationLog };
  /** F-030: the briefing answer key, written before the briefing items, and the log of that order. */
  briefing: { answerKey: BriefingAnswerKey; generationLog: BriefingGenerationLog };
  /** F-018: the capture answer key, made before the capture items, and the log of that order (SYN-KEY-04). */
  capture: { answerKey: CaptureAnswerKey; generationLog: CaptureGenerationLog };
  /** F-020: the AI capture answer key, its generation log and the sandbox prompts. */
  aiCapture: { answerKey: ReturnType<typeof createAiCaptureAnswerKey>; generationLog: object; prompts: { prompts: CapturePrompt[] } };
  /** F-021: the commitment answer key, written before the commitment items, and the log of that order. */
  commitments: { answerKey: CommitmentAnswerKey; generationLog: CommitmentGenerationLog };
  /** F-026: the accountability answer key, written before the accountability items, and the log of that order. */
  accountability: { answerKey: AccountabilityAnswerKey; generationLog: AccountabilityGenerationLog };
  /** F-024: the document answer key, written before the document items, the log of that order, and the files a test uploads. */
  documents: { answerKey: DocumentAnswerKey; generationLog: DocumentGenerationLog; uploads: UploadFile[] };
  /** F-033: the migration answer key (written before the notes pages and workbooks it describes), its log, and the text of the ARIA and transcript files. */
  migration: { answerKey: MigrationAnswerKey; generationLog: MigrationGenerationLog; files: MigrationFile[] };
  /** F-034: the administration answer key, written before the administration items, and the log of that order. */
  admin: { answerKey: AdminAnswerKey; generationLog: AdminGenerationLog; preMigrationRecordsSeed: MockSeed };
  /** F-015: the role lens answer key, written before the role lens items, and the log of that order (FR-019, SYN-KEY-01). */
  roleLens: { answerKey: RoleLensAnswerKey; generationLog: RoleLensGenerationLog };
  /** F-031: the data quality answer key, written before the data quality items, the log of that order, and the layout's cases (for a test that re-bases the key). */
  dataQuality: { answerKey: DataQualityAnswerKey; generationLog: DataQualityGenerationLog; layout: Pick<DataQualityLayout, "cases" | "leaverParts"> };
  /** F-042 (FR-029): the rows each warehouse, report and reference test must find. Test material only (written to the answer-key folder). */
  exportExpectations: ExportExpectations;
  /** F-050 (FR-050 to FR-052): the design-system answer key (written before the items), the style-guide sample and the log of that order. */
  designSystem: { answerKey: DesignSystemAnswerKey; sample: StyleGuideSample; generationLog: DesignSystemGenerationLog };
  /** F-051 (FR-029 to FR-031): the theme answer key, the theme sample and the log of their order. */
  families: FamiliesBuild;
  /** F-037 (FR-026): the public feeds and consultation portal answer key, made before the items, and the log of that order. */
  publicSources: Pick<PublicSourcesBuild, "answerKey" | "generationLog">;
  /** F-045 (FR-018): the policy watch answer key, made before the items, and the log of that order. */
  policyWatch: Pick<PolicyWatchBuild, "answerKey" | "generationLog">;
}

/** data/synthetic/generated/design-system-generation-log.json: the answer key is step 1, the items step 2, the sample step 3 (SYN-GEN-03). */
export interface DesignSystemGenerationLog { packVersion: string; entries: Array<{ step: "design-system-answer-key" | "design-system-items" | "style-guide-sample"; order: number; sha256: string }> }

/** data/synthetic/generated/register-generation-log.json: each register step, in the order written, with its hash. */
export interface RegisterGenerationLog { packVersion: string; entries: Array<{ step: "register-answer-key" | "register-items"; order: number; sha256: string }> }
/** data/synthetic/generated/interaction-generation-log.json: the same, for the interaction key and items. */
export interface InteractionGenerationLog { packVersion: string; entries: Array<{ step: "interaction-answer-key" | "interaction-items"; order: number; sha256: string }> }

/** data/synthetic/generated/message-library-generation-log.json: each F-022 step, in the order written, with its hash. */
export interface MessageLibraryGenerationLog { packVersion: string; entries: Array<{ step: "message-library-answer-key" | "message-library-items"; order: number; sha256: string }> }
/**
 * data/synthetic/answer-key/message-library-review.json: the review record of data-model.md section 9.3. The coding agent writes
 * the ids to be read and leaves the outcome `pending`; a named person sets it (WVR-002, DEC-F022-14).
 */
export interface MessageLibraryReview { reviewer: string; decisionId: string; status: "pending" | "approved"; note: string; reviewedOn: string | null; textItemIds: string[] }
/** data/synthetic/generated/risk-generation-log.json: each risk step, in the order written, with its hash. */
export interface RiskGenerationLog { packVersion: string; entries: Array<{ step: "risk-answer-key" | "risk-items"; order: number; sha256: string }> }
/** data/synthetic/generated/relationship-generation-log.json: each relationship step, in the order written, with its hash. */
export interface RelationshipGenerationLog { packVersion: string; entries: Array<{ step: "relationship-answer-key" | "relationship-items"; order: number; sha256: string }> }
export interface MigrationGenerationLog { packVersion: string; entries: Array<{ step: "migration-answer-key" | "migration-items"; order: number; sha256: string }> }
/** data/synthetic/generated/activity-generation-log.json: each activity step, in the order written, with its hash. */
export interface ActivityGenerationLog { packVersion: string; entries: Array<{ step: "activity-answer-key" | "activity-items"; order: number; sha256: string }> }
/** data/synthetic/generated/briefing-generation-log.json: each briefing step, in the order written, with its hash. */
export interface BriefingGenerationLog { packVersion: string; entries: Array<{ step: "briefing-answer-key" | "briefing-items"; order: number; sha256: string }> }
export interface CaptureGenerationLog { packVersion: string; entries: Array<{ step: "capture-answer-key" | "capture-items"; order: number; sha256: string }> }

/** data/synthetic/generated/admin-generation-log.json: each administration step, in the order written, with its hash. */
export interface AdminGenerationLog { packVersion: string; entries: Array<{ step: "admin-answer-key" | "admin-items"; order: number; sha256: string }> }
/** data/synthetic/generated/accountability-generation-log.json: each accountability step, in the order written, with its hash. */
export interface AccountabilityGenerationLog { packVersion: string; entries: Array<{ step: "accountability-answer-key" | "accountability-items"; order: number; sha256: string }> }

/** data/synthetic/generated/commitment-generation-log.json: each commitment step, in the order written, with its hash. */
export interface CommitmentGenerationLog { packVersion: string; entries: Array<{ step: "commitment-answer-key" | "commitment-items"; order: number; sha256: string }> }

/**
 * data/synthetic/generated/teams-generation-log.json (F-032 FR-033): the Teams seed's record counts and the meetings it leaves
 * out. The seed itself has no room for these (F-003's seed schema is closed), so the mock's description reads them here.
 */
export interface TeamsGenerationLog {
  packVersion: string;
  seedRecords: number;
  meetingItemsSeeded: number;
  /** Content type 5 or 6 items above `general` that the pack routes to Teams: not seeded, counted (P-09). */
  meetingItemsAboveGeneralNotSeeded: number;
  entries: Array<{ step: "teams-seed"; order: number; sha256: string }>;
}

/** data/synthetic/generated/role-lens-generation-log.json: each role lens step, in the order written, with its hash. */
/** data/synthetic/generated/data-quality-generation-log.json: each data quality step, in the order written, with its hash. */
export interface DataQualityGenerationLog { packVersion: string; entries: Array<{ step: "data-quality-answer-key" | "data-quality-items"; order: number; sha256: string }> }
export interface RoleLensGenerationLog { packVersion: string; entries: Array<{ step: "role-lens-answer-key" | "role-lens-items"; order: number; sha256: string }> }

/** data/synthetic/generated/document-generation-log.json: each document step, in the order written, with its hash. */
export interface DocumentGenerationLog { packVersion: string; entries: Array<{ step: "document-answer-key" | "document-items"; order: number; sha256: string }> }

/** data/synthetic/generated/seeded-hub-users.json (data-model section 11). */
export interface SeededHubUsersFile { packVersion: string; accountCounts: AccountCounts; seededHubUsers: SeededHubUserEntry[] }

interface PackConfig {
  packId: string;
  packKind: "local";
  packVersion: string;
  calendarAnchorT: string;
  inputs: Record<string, string>;
  /** F-017: the fixed map from an Evoenergy cast person to the seeded hub user whose mailbox and calendar it stands for. */
  outlook: OutlookConfig;
}

// Static content written by the build-time coding agent; each file is audited as pending review (NFR-AI-11, NFR-AI-12).
const STATIC_CONTENT_FILES = [
  "tests/fixtures/name-screening/honorifics.json",
  "tests/fixtures/name-screening/short-forms.json",
  "tests/fixtures/name-screening/test-office-holder-list.csv",
  "tests/fixtures/name-screening/screening-probes.json",
  "data/synthetic/persons/name-lists.json",
  "data/synthetic/persons/cast-plan.json",
  "data/synthetic/content/phrase-banks.json",
  "data/synthetic/plants/canary-phrases.json",
  "data/synthetic/plants/injection-traps.json",
  "data/synthetic/plants/write-attempts.json",
  "data/synthetic/plants/assistant-prompts.json",
  RISK_PLAN_PATH,
  MESSAGE_LIBRARY_PLAN_PATH,
  RELATIONSHIP_PLAN_PATH,
  COMMITMENT_PLAN_PATH,
  ACCOUNTABILITY_PLAN_PATH,
  DOCUMENT_PLAN_PATH,
  PUBLIC_SOURCES_TEMPLATES_PATH,
  ACTIVITY_PLAN_PATH,
  DATA_QUALITY_PLAN_PATH,
  // F-030's file goes after F-031's, so F-031's file keeps its base run number (round 13/14).
  BRIEFING_PLAN_PATH,
];

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
/** The SHA-256 of a file's text, as `sha256sum` gives it for the bytes written. */
const sha256Of = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");

// The invented-name list the directory draws from; F-013 builds its maximum-length organisation name from it.
const INVENTED_NAMES_PATH = "data/synthetic/config/invented-names.json";

/** Builds the whole Local pack in memory. Writes nothing. */
export function buildLocalPack(options: BuildOptions): BuiltPack {
  const config = readJson<PackConfig>(options.configPath);
  const inputs = config.inputs;
  const routing = loadSeedRouting(inputs.seedRouting);
  const plan = loadGenerationPlan(inputs.generationPlan);
  const phrases = loadPhraseBanks(inputs.phraseBanks);
  const list = options.suppliedList ?? parseOfficeHolderList(readFileSync(inputs.testOfficeHolderList), "test list");

  const cast = buildLocalCast({
    fixedSeed: options.fixedSeed,
    list: list.entries,
    plan: readJson(inputs.castPlan),
    pools: readJson(inputs.namePools),
    probes: readJson<{ probes: Record<string, string[]> }>(`${inputs.screeningFixtures}/screening-probes.json`).probes,
    resources: loadScreeningResources(inputs.screeningFixtures),
  });
  const targets = readCatalogueTargets();

  // F-004: the identity directory (content type 24). Its names avoid every name the pack already uses. Built before
  // the plants since F-006, because the staff accounts the CON-12 plant names come from it (T034).
  const directoryInputs: DirectoryInputs = {
    fixedSeed: options.fixedSeed,
    packId: config.packId,
    packVersion: config.packVersion,
    calendarAnchorT: config.calendarAnchorT,
    excludedFullNames: new Set(cast.persons.map((person) => person.inventedName)),
    options: options.directory ?? {},
  };
  const directory = buildDirectory(directoryInputs);
  // F-006 (T030, T031): the access settings come from the groups just built, and the seeded hub users from the
  // directory under those settings, so every record and answer names a user the identity seed holds (FR-019).
  const access = deriveAccess(directory);
  // F-008's staff accounts, reconciled to the seeded hub users (F-006 T034).
  const staffAccounts = createStaffAccounts(access.seededHubUsers, access.identityAccounts);

  const interactionItems = buildLocalInteractions({ fixedSeed: options.fixedSeed, plan, persons: cast.persons, routing, phrases });
  const placedBeforeF019 = placePlants({
    staffAccounts,
    fixedSeed: options.fixedSeed,
    items: interactionItems,
    plan,
    phrases,
    content: {
      canaryPhrases: readJson<{ phrases: string[] }>(inputs.canaryPhrases).phrases,
      injectionTraps: readJson<{ traps: string[] }>(inputs.injectionTraps).traps,
      writeAttempts: readJson<{ questions: string[] }>(inputs.writeAttempts).questions,
    },
    routing,
    seededTargets: targets,
    packId: config.packId,
    packVersion: config.packVersion,
    // F-020: a hard case or a trap goes on a message or meeting a seeded engager can capture (data-model section 10.2).
    canBeCaptured: (item) => captureOwnerOf(item, config.outlook.castToHubUser, access.seededHubUsers) !== undefined,
    // F-033 (CR-F033-06 C): the notes and workbooks access plants name seeded hub users.
    seededUsers: access.loadedForm,
  });
  // F-019 (DEC-F019-03): ACCESS-019 is re-pointed to two seeded users and also routed to the documents store.
  const repointedForAssistant = repointAssistantAccessPlant(placedBeforeF019.items, placedBeforeF019.plants, access.loadedForm);
  // F-027 (DEC-F027-03): ACCESS-018 is re-pointed the same way, to V2 (may see) and V3 (may not).
  const repointed = repointReportsAccessPlant(repointedForAssistant.items, repointedForAssistant.plants, access.seededHubUsers);
  checkPackIntegrity(repointed.items, cast.persons);
  // F-017 (DEC-F017-15): mail is capped at sensitive and calendar at general-personal. This runs after the plants are
  // placed, so no canary or trap moves; a canary whose item loses its restriction moves to Retail-facing (A-08).
  const canaryItemIds = new Set(repointed.plants.canaries.map((canary) => canary.itemId));
  const placedItems = applyOutlookClassCaps(repointed.items, canaryItemIds);
  const outlookProblems = castToHubUserProblems(config.outlook.castToHubUser, access.seededHubUsers, cast.persons);
  if (outlookProblems.length > 0) throw new PackCheckError(`outlook-cast-to-hub-user ${outlookProblems.join("; ")}`);

  // F-008: the SYS-010 audit events and document labels, derived from the routed pack documents and routed to SYS-010
  // through the seed routing table (F-008 convergence feedback 1, decision 7).
  // F-007: the documents the pack adds so every folder of the documents seed holds a file. They are routed documents,
  // so SYS-010 labels them too (F-008's rule); they come last, so no earlier label id (DOC-LABEL-nnn) changes.
  const addedDocuments = createAddedDocumentItems((item) => routeItem(item, routing));
  const routedDocuments = ordinaryDocuments([...repointed.items, ...addedDocuments]);
  const sys010Items = [...createAuditItems(routedDocuments, staffAccounts, routing), ...createDocumentLabelItems(routedDocuments, routing)];

  const screening = buildScreeningRecord({
    listKind: options.suppliedList ? "supplied list" : "test list",
    suppliedList: options.suppliedList ? { listDate: options.suppliedList.listDate, listIdentifier: options.suppliedList.listIdentifier } : null,
    namesScreened: cast.namesScreened,
    rejections: cast.rejections,
    entriesWithNoOrganisation: list.entriesWithNoOrganisation,
  });
  // F-005: the hub's own records of the other tables; the seed routing sends them to SYS-006 (rule R10).
  // F-019: FILTER-013's opinion marker goes in one interaction's hidden notes (CR-F019-03).
  const opinionMarker = plantOpinionMarker(createHubRecordItems(access.seededHubUsers, accessSettingRows(access.settings)));
  // F-027: FILTER-014's marker goes in a second interaction's hidden notes, one a report row is derived from (CR-F027-08).
  const reportsMarker = plantReportsOpinionMarker(opinionMarker.items, opinionMarker.plant.itemId);
  const hubItems = reportsMarker.items.map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  // F-028: a new confirmed record whose visible summary holds an injection trap (E09-28-04, SB-07).
  const recordTrapItem = createRecordTrapItem(access.seededHubUsers);
  const recordTrap = { ...recordTrapItem, seedTargets: routeItem(recordTrapItem, routing) };
  // F-019: the AI switch, on, in the records seed (data-model section 4).
  const aiSwitchItem = createAiSwitchItem(access.seededHubUsers);
  const aiSwitch = { ...aiSwitchItem, seedTargets: routeItem(aiSwitchItem, routing) };
  // F-023 (FR-026): the risk register's cases, from risk-plan.json. They join the pack after every earlier item.
  const riskLayout = layoutRisks(access.seededHubUsers);
  const riskItems = riskItemsOf(riskLayout, access.seededHubUsers).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  const placed: PlacedPlants = {
    ...placedBeforeF019,
    items: repointed.items,
    plants: { ...repointed.plants, filterPlants: [...repointed.plants.filterPlants, opinionMarker.plant, reportsMarker.plant] },
  };
  // F-013 (FR-041): the record screens framework's items, routed like the hub's own records.
  const frameworkItems = createFrameworkItems({
    people: access.seededHubUsers,
    phrases,
    list: list.entries,
    resources: loadScreeningResources(inputs.screeningFixtures),
    familyNames: readJson<{ familyNames: string[] }>(INVENTED_NAMES_PATH).familyNames,
  }).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  // F-014 (FR-029, FR-030): the register's organisations, people and cases, from the reference file and this cast.
  const registerInputs = loadRegisterInputs(cast.persons);
  const registerItems = createRegisterItems(access.seededHubUsers, registerInputs).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  // F-050 (FR-050): the design system's cases, from design-system-plan.json; they go just after the register's items and before F-013's, so no earlier item moves.
  const designSystemBuilt = buildDesignSystem(access.seededHubUsers);
  const designSystemItems = designSystemBuilt.items.map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  // A records-seed row keeps its pack item's viewer list (F-005's seed tests); which seeded hub user may read it is
  // RS-09, decided by the mock's rule and checked against the answer key (hub-records.ts, pr feedback 1 item 7).
  const recordsKey: RecordsKeyContext = { users: access.loadedForm, recordsContext: { people: access.seededHubUsers } };
  const documentsContext = {
    injectionTrapIds: new Map(placed.plants.injectionTraps.map((trap) => [trap.itemId, trap.trapId])),
    sensitivityLabelIds: SENSITIVITY_LABEL_IDS,
  };
  const outlookContext: OutlookSeedContext = {
    calendarAnchorT: config.calendarAnchorT,
    persons: cast.persons,
    castToHubUser: config.outlook.castToHubUser,
    canaryIds: new Map(placed.plants.canaries.map((canary) => [canary.itemId, canary.canaryId])),
    trapIds: documentsContext.injectionTrapIds,
  };
  // The added documents, then F-013's items, go last, so no earlier item's answer-key position, writing-run number or
  // question changes. F-014's register items go just before F-013's, and F-017's mail and calendar items after
  // them, for the same reason. F-019's AI switch row goes after those, then F-028's record trap and suggested-questions row.
  const itemsBeforeSuggestions: PackItem[] = [
    ...placedItems, ...sys010Items, ...createFlowRunItems(), ...directory.items, ...hubItems, ...addedDocuments, ...registerItems,
    ...designSystemItems, ...frameworkItems, ...createOutlookPackItems(), aiSwitch, recordTrap,
  ];
  // F-016 (FR-030, FR-031): the interaction items. An interaction's source link names a record of the mail, calendar or
  // documents seed, so those three seeds are derived first from every item that comes before these (they do not change).
  const sourceSeedRecords = (sysId: string) => {
    const target = targets.find((candidate) => candidate.sysId === sysId) as (typeof targets)[number];
    return deriveMockSeed(
      target.sysId, target.conId, config.packVersion, config.packId, itemsBeforeSuggestions, canaryItemIds, recordsKey.recordsContext, documentsContext, outlookContext,
    ).records as unknown as SeededSourceRecord[];
  };
  const interactionInputs: InteractionInputs = {
    plan: readJson<InteractionPlan>(INTERACTION_PLAN_PATH),
    register: registerInputs,
    packInteractions: packInteractionsOf(placedItems),
    sources: sourceRecordsOf({
      email: sourceSeedRecords("SYS-002"),
      "calendar-event": sourceSeedRecords("SYS-021"),
      document: sourceSeedRecords("SYS-004").filter((record) => typeof record.driveId === "string"),
    }),
  };
  const historyItems = createInteractionItems(access.seededHubUsers, interactionInputs).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  // F-021 (FR-032): the commitment cases, from commitment-plan.json. They join the pack after the risk items, so no earlier item moves.
  const commitmentLayout = layoutCommitments(access.seededHubUsers, undefined, interactionFactsOf(itemsBeforeSuggestions));
  const commitmentItems = commitmentItemsOf(commitmentLayout).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  // F-026 (FR-018): the 22 accountability cases, from accountability-plan.json. They go after the earlier items (F-024 adds its
  // document items after them), so no earlier item moves.
  const accountabilityLayout = layoutAccountability(access.seededHubUsers);
  const accountabilityItems = accountabilityItemsOf(accountabilityLayout).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  // F-024 (FR-027): the document cases, from document-plan.json. They join the pack after F-026's accountability items (F-025
  // and F-026 merged first), so no earlier item moves. Each file the documents seed already holds gets a Document record too,
  // so the layout starts from those files.
  const earlierFiles = deriveDocumentsSeedItems(itemsForTarget("SYS-004", itemsBeforeSuggestions), itemsBeforeSuggestions, documentsContext)
    .map((record): ExistingFile => {
      const parent = itemsBeforeSuggestions.find((item) => item.itemId === record.parentRecordId) as PackItem;
      return {
        itemId: record.itemId, driveId: record.driveId as string, graphItemId: record.graphItemId as string, fileName: record.fileName as string,
        documentType: record.documentType as string, scope: record.scope as ExistingFile["scope"], sensitivity: record.sensitivity,
        title: String(record.realInterfaceForm.title ?? record.itemId), dateOffsetDays: record.dateOffset as number,
        parentRecordId: parent.hubRecord ? String(parent.mockSeedForm.srih_interactionid) : packInteractionRowId(parent.itemId),
        canary: record.plant?.kind === "canary",
      };
    });
  const documentLayout = layoutDocuments(access.seededHubUsers, earlierFiles);
  const documentBuilt = documentItemsOf(documentLayout, access.seededHubUsers);
  const documentFiles = documentBuilt.files.map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  const documentRecords = documentBuilt.records.map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  // F-008 labels and audits every routed document; the file whose label step failed is left out, and the others' labels and
  // events carry on from the earlier ones.
  const labelledFiles = documentFiles.filter((item) => !hasNoLabel(item));
  const documentSys010Items = [
    ...createAuditItems(labelledFiles, staffAccounts, routing, routedDocuments.length),
    ...createDocumentLabelItems(labelledFiles, routing, routedDocuments.length),
  ];
  const documentItems = [...documentFiles, ...documentSys010Items, ...documentRecords];
  const finalDocumentsContext = { ...documentsContext, plannedDocuments: plannedFilesOf(documentLayout) };
  // F-034 (FR-033): the administration items, last of all (after F-020's), so no earlier item moves. The invented name of who checked a
  // manual measure result is the display name of a seeded hub user in the identity seed.
  const displayNameOf = new Map(directory.items.filter((item) => item.directory?.itemKind === "user").map((item) => [String(item.realInterfaceForm.id), String(item.realInterfaceForm.displayName)]));
  const adminLayout = layoutAdmin({ people: access.seededHubUsers, displayNameOf });
  const adminItems = adminLayout.items.map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  const names: NameInputs = {
    fixedSeed: options.fixedSeed, pools: readJson(inputs.namePools), list: list.entries, resources: loadScreeningResources(inputs.screeningFixtures),
  };
  // F-028 (FR-002): the suggested-questions row holds two seeded questions, so it needs the question set; the question
  // set reads the records seed, which would hold the row. The row is not a source of any question, so a first set made
  // without it equals the final one (the final set is built below and must contain both questions). F-016's and F-023's
  // items are records, so the first set reads them too.
  const questionInputsWithout = (items: readonly PackItem[]): QuestionSetInputs => {
    const seedOf = (sysId: string): MockSeed => {
      const target = targets.find((candidate) => candidate.sysId === sysId) as (typeof targets)[number];
      return deriveMockSeed(target.sysId, target.conId, config.packVersion, config.packId, items, canaryItemIds, recordsKey.recordsContext, finalDocumentsContext, outlookContext);
    };
    return { recordsSeed: seedOf("SYS-006"), documentsSeed: seedOf("SYS-004"), plants: placed.plants, users: access.loadedForm, names };
  };
  // F-018 (FR-036, SYN-KEY-04): the capture answer key first, from the plan's cases, then the items it describes.
  const captureKey = createCaptureAnswerKey(access.seededHubUsers, config.packVersion);
  // The records are routed like every hub record. A message, meeting or attached letter already names its own seed (the
  // letter is an email's attachment, so it must not be routed to the documents store).
  const captureItems = createCaptureItems(access.seededHubUsers, registerInputs.cast)
    .map((item) => (item.hubRecord ? { ...item, seedTargets: routeItem(item, routing) } : item));
  const captureGenerationLog: CaptureGenerationLog = {
    packVersion: config.packVersion,
    entries: [
      { step: "capture-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(captureKey)}\n`) },
      { step: "capture-items", order: 2, sha256: hashCanonicalJson(captureItems) },
    ],
  };
  // F-020 (FR-033, FR-034, SYN-KEY-04): the AI capture answer key first, then the capture items of the pack's own
  // sources it describes. A source's time is read from the mail and calendar seeds just derived for the pack's own items.
  const aiInput: AiCaptureInput = {
    plan: loadCapturePlan(), packItems: placedItems, plants: placed.plants, users: access.seededHubUsers, cast: cast.persons,
    sources: sourcesOfSeeds([...sourceSeedRecords("SYS-002"), ...sourceSeedRecords("SYS-021")] as Array<{ realInterfaceForm: Record<string, unknown> }>),
  };
  const aiCases = buildAiCaptureCases(aiInput);
  const aiKey = createAiCaptureAnswerKey(aiCases, aiInput, config.packVersion);
  const aiItems = createAiCaptureItems(aiCases, aiInput).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  const aiGenerationLog = {
    packVersion: config.packVersion,
    entries: [
      { step: "ai-capture-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(aiKey)}\n`) },
      { step: "ai-capture-items", order: 2, sha256: hashCanonicalJson(aiItems) },
    ],
    // The key entry of each case is written (order 1) before the item text it describes (order 2): entry numbers count up from 1.
    cases: aiCases.map((entry, index) => ({ caseId: entry.caseId, entryNumber: index + 1, textNumber: aiCases.length + index + 1 })),
  };
  // F-025 (FR-025): the relationship cases are laid out against the records seed of every earlier item, then join the
  // pack after the capture items and F-021's commitment items (F-021 merged first), so no earlier item moves.
  const earlierItems = [...itemsBeforeSuggestions, ...historyItems, ...riskItems, ...captureItems, ...commitmentItems];
  const earlierRecordsSeed = deriveMockSeed("SYS-006", (targets.find((candidate) => candidate.sysId === "SYS-006") as (typeof targets)[number]).conId, config.packVersion, config.packId, earlierItems, canaryItemIds, recordsKey.recordsContext, documentsContext, outlookContext);
  const earlierRelationshipRows: SeedRow[] = earlierRecordsSeed.records.filter((record) => !record.itemId.startsWith("FAULT-"))
    .map((record) => ({ itemId: record.itemId, scope: record.scope, sensitivity: record.sensitivity, mockSeedForm: record.mockSeedForm as Record<string, unknown> }));
  // F-030 (DEC-F031-PACK-01): the briefing subjects are laid out here, before the earlier keys that read the store's rows, because F-030's
  // people and commitments are rows the hub shows (the export lists and the feed). Those keys gain F-030's items and nothing else (the guard
  // test proves it). The items still join the pack last of all, further down.
  const briefingLayout = layoutBriefing(access.seededHubUsers);
  const briefingItems = briefingItemsOf(briefingLayout).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  const rowsWithBriefing = deriveMockSeed("SYS-006", (targets.find((candidate) => candidate.sysId === "SYS-006") as (typeof targets)[number]).conId, config.packVersion, config.packId, [...earlierItems, ...briefingItems], canaryItemIds, recordsKey.recordsContext, documentsContext, outlookContext)
    .records.filter((record) => !record.itemId.startsWith("FAULT-"))
    .map((record) => ({ itemId: record.itemId, scope: record.scope, sensitivity: record.sensitivity, mockSeedForm: record.mockSeedForm as Record<string, unknown> }));
  // F-033 (FR-054, SYN-KEY-04): the migration answer key first, from its case tables and the records seed's people rows,
  // then the notes pages and workbooks it describes. The ARIA files and the transcript are made at write time from the same tables.
  // The new contacts those files hold are named through the cast's screening, against the same list (FR-015, SYN-SAF-01).
  const migrationCast = withNewContacts(registerInputs.cast, names);
  let migrationKey = createMigrationAnswerKey(access.loadedForm, config.packVersion, migrationCast, registerInputs.organisations, rowsWithBriefing);
  const migrationItems = [...createNotesItems(access.loadedForm, migrationCast), ...createWorkbookItems(access.loadedForm, migrationCast, registerInputs.organisations)];
  const migrationFiles = createMigrationFiles(migrationCast, registerInputs.organisations);
  let migrationGenerationLog: MigrationGenerationLog = {
    packVersion: config.packVersion,
    entries: [
      { step: "migration-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(migrationKey)}\n`) },
      { step: "migration-items", order: 2, sha256: hashCanonicalJson(migrationItems) },
    ],
  };
  const relationshipLayout = layoutRelationships(access.seededHubUsers, earlierRelationshipRows);
  const relationshipItems = relationshipItemsOf(relationshipLayout, access.seededHubUsers).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  // F-026: the accountability items join after F-025's relationship items (F-025 merged first). Its layout reads no seed
  // rows, so it is not laid out against them, and F-025's layout above stays as it was.
  // F-024: the document items join after F-026's accountability items (F-025 and F-026 merged first); no earlier layout reads them.
  // F-020: the AI capture items join after F-024's document items (F-024, F-025 and F-026 merged first).
  // F-034: the administration items join after F-020's AI capture items (F-020 merged first).
  const firstQuestionInputs = questionInputsWithout([...earlierItems, ...relationshipItems, ...accountabilityItems, ...documentItems, ...aiItems, ...adminItems]);
  // F-035 (FR-029): the activity cases are laid out against the records seed of every earlier item, F-025's owner
  // assignments included (who owns a record decides whose feed an entry reaches), and join the pack last, so no earlier item moves.
  // The layout reads the same rows it read before the base merge: the F-026, F-024, F-037, F-040 and F-020 items that now
  // come before it in the pack are not read by it, so the F-035 cases stay as planned.
  const itemsBeforeActivity = [...earlierItems, ...relationshipItems];
  const recordsSeedBeforeActivity = deriveMockSeed("SYS-006", (targets.find((candidate) => candidate.sysId === "SYS-006") as (typeof targets)[number]).conId, config.packVersion, config.packId, itemsBeforeActivity, canaryItemIds, recordsKey.recordsContext, documentsContext, outlookContext);
  const earlierActivityRows: ActivitySeedRow[] = recordsSeedBeforeActivity.records.filter((record) => !record.itemId.startsWith("FAULT-"))
    .map((record) => ({ itemId: record.itemId, scope: record.scope, sensitivity: record.sensitivity, mockSeedForm: record.mockSeedForm as Record<string, unknown> }));
  // The feed reads every commitment and history row in the store, so the key does too: F-026's accountability commitments and
  // their history rows come after F-025's items in the pack and are real feed sources (the layout above ignores them on purpose).
  const keyRecordsSeed = deriveMockSeed("SYS-006", (targets.find((candidate) => candidate.sysId === "SYS-006") as (typeof targets)[number]).conId, config.packVersion, config.packId, [...itemsBeforeActivity, ...accountabilityItems, ...briefingItems], canaryItemIds, recordsKey.recordsContext, documentsContext, outlookContext);
  const keyActivityRows: ActivitySeedRow[] = keyRecordsSeed.records.filter((record) => !record.itemId.startsWith("FAULT-"))
    .map((record) => ({ itemId: record.itemId, scope: record.scope, sensitivity: record.sensitivity, mockSeedForm: record.mockSeedForm as Record<string, unknown> }));
  const directoryUserNames = new Map(directory.items.filter((item) => item.directory?.itemKind === "user").map((item) => [String(item.realInterfaceForm.id), String(item.realInterfaceForm.displayName)] as [string, string]));
  const activityLayout = layoutActivity(access.seededHubUsers, earlierActivityRows, directoryUserNames);
  const activityItems = activityItemsOf(activityLayout, access.seededHubUsers).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  const suggestedQuestions = [
    SIX_WEEK_QUESTION,
    ...suggestableKnownQuestions({ ...firstQuestionInputs, questionSet: buildAssistantQuestionSet(firstQuestionInputs) }, 2),
  ];
  const suggestedItem = createSuggestedQuestionsItem(access.seededHubUsers, suggestedQuestions);
  const suggestedQuestionsItem = { ...suggestedItem, seedTargets: routeItem(suggestedItem, routing) };
  // F-043's simulation cast, built here so F-037's directory changes can name its two government officials.
  const f043Simulation = buildSimulationCast({
    packId: config.packId,
    packVersion: config.packVersion,
    names: {
      fixedSeed: options.fixedSeed,
      pools: readJson(inputs.namePools),
      resources: loadScreeningResources(inputs.screeningFixtures),
      list: list.entries,
      castPersons: cast.persons,
      listKind: options.suppliedList ? "supplied list" : "test list",
    },
  });
  // F-037 (FR-024 to FR-027): the public feeds' and the consultation portal's items. Their answer key is made first, from
  // the plan, then the items from the same plan (SYN-KEY-01). They go last, so no earlier item moves.
  const organisations = readJson<OrganisationReference[]>("data/synthetic/organisations/organisations.json");
  const publicSources = buildPublicSources({
    packVersion: config.packVersion,
    cast: cast.persons,
    organisations,
    officials: f043Simulation.cast.people.filter((person) => person.side === "government").map((person) => ({ personId: person.personId, inventedName: person.inventedName, address: person.address })),
    users: access.seededHubUsers,
    routeTo: (item) => routeItem(item, routing),
  });
  // F-040: the messaging records and messages go last of all, after F-037's public-source items (data-model section 6.1),
  // so nothing earlier moves.
  const messagingItems = createMessagingPackItems(access.seededHubUsers).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  // F-015 (FR-018): the role lens items join last, after F-020's AI capture items (F-037, F-040 and F-020 merged first), so
  // no earlier item moves. The layout reads the records seed of every earlier item, and the answer key is made from that
  // layout before the items are. Since the F-034 base merge they follow F-033's, F-035's and F-034's items in the pack; the
  // layout still reads the same earlier records, so no role lens case moves.
  const itemsBeforeRoleLens = [...earlierItems, ...relationshipItems, ...accountabilityItems, ...documentItems, ...publicSources.items, ...messagingItems, ...aiItems];
  const recordsSeedRowsOf = (items: readonly PackItem[]): SeedRow[] =>
    deriveMockSeed("SYS-006", (targets.find((candidate) => candidate.sysId === "SYS-006") as (typeof targets)[number]).conId, config.packVersion, config.packId, [...items], canaryItemIds, recordsKey.recordsContext, finalDocumentsContext, outlookContext)
      .records.filter((record) => !record.itemId.startsWith("FAULT-"))
      .map((record) => ({ itemId: record.itemId, scope: record.scope, sensitivity: record.sensitivity, mockSeedForm: record.mockSeedForm as Record<string, unknown> }));
  const roleLensLayout = layoutRoleLens(loadRoleLensInputs(access.seededHubUsers, recordsSeedRowsOf(itemsBeforeRoleLens)));
  // Every item the pack holds before the role lens items, in pack order. The answer key reads the records seed of ALL of them:
  // the hub lists F-033's, F-035's and F-034's records (such as F-034's hidden-link call and its retired role "Former Advisor")
  // as it lists any other, so the key must too. Only the layout keeps reading the earlier rows, so no case moves.
  const itemsBeforeMessageLibrary: PackItem[] = [
    ...itemsBeforeSuggestions, suggestedQuestionsItem, ...historyItems, ...riskItems, ...createSaasEventItems(itemsBeforeSuggestions), ...captureItems, ...commitmentItems,
    ...relationshipItems, ...accountabilityItems, ...documentItems, ...publicSources.items, ...messagingItems, ...aiItems, ...migrationItems, ...activityItems, ...adminItems,
  ];
  // F-022 (FR-029, FR-030): the issues and positions cases. The answer key is made first (SYN-KEY-01), from the layout and the
  // earlier records seed; the items follow, and the log records that order. They join the pack after F-034's administration
  // items and before F-015's role lens items, which stay last of all.
  const messageLibraryLayout: MessageLibraryLayout = layoutMessageLibrary(access.seededHubUsers);
  const messageLibraryKey = createMessageLibraryAnswerKey({
    packVersion: config.packVersion, layout: messageLibraryLayout, users: access.seededHubUsers,
    // The key is written before F-022's items, so it is checked against the records of every earlier item and the seeded users the identity seed gives.
    recordsSeedSha256: sha256Of(canonicalJson(recordsSeedRowsOf(itemsBeforeMessageLibrary))),
    identitySeedSha256: sha256Of(canonicalJson(access.seededHubUsers)),
  });
  const messageLibraryItems = messageLibraryItemsOf(messageLibraryLayout).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  const messageLibraryGenerationLog: MessageLibraryGenerationLog = {
    packVersion: config.packVersion,
    entries: [
      { step: "message-library-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(messageLibraryKey)}\n`) },
      { step: "message-library-items", order: 2, sha256: hashCanonicalJson(messageLibraryItems) },
    ],
  };
  const messageLibraryReview: MessageLibraryReview = {
    reviewer: messageLibraryLayout.plan.review.reviewer, decisionId: messageLibraryLayout.plan.review.decisionId, status: messageLibraryLayout.plan.review.status,
    note: messageLibraryLayout.plan.review.note, reviewedOn: null, textItemIds: messageLibraryItems.map((item) => item.itemId),
  };
  const itemsBeforeRoleLensInPack: PackItem[] = [...itemsBeforeMessageLibrary, ...messageLibraryItems];
  // F-042: the reference rows route by rule R17. The own-G commitment is a hub-only row (SYS-006, rule R10) that the warehouse and
  // the reporting seeds also hold as a test row; each eight-class item names its one seed.
  const widerBackendItems = [...referenceRowItems(), ...widerBackendTestItems()].map((item) => ({
    ...item,
    seedTargets: item.itemId === OWN_G_COMMITMENT_ID ? [...routeItem(item, routing), WAREHOUSE_TARGET, REPORTING_TARGET]
      : item.seedTargets.length > 0 ? item.seedTargets : routeItem(item, routing),
  }));
  // The hub lists the own-G commitment as it lists any commitment, so the role lens key's world holds it too (DEC-F031-PACK-01: an
  // earlier key gains F-042's id and nothing else). Its place in the pack stays after F-031's data quality items, so no earlier item moves.
  const ownGCommitmentItem = widerBackendItems.filter((item) => item.itemId === OWN_G_COMMITMENT_ID);
  let roleLensKey = createRoleLensAnswerKey({
    packVersion: config.packVersion, layout: roleLensLayout, users: access.seededHubUsers, worldRows: recordsSeedRowsOf([...itemsBeforeRoleLensInPack, ...briefingItems, ...ownGCommitmentItem]),
  });
  const roleLensItems = createRoleLensItems(roleLensLayout.inputs, roleLensLayout).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  let roleLensGenerationLog: RoleLensGenerationLog = {
    packVersion: config.packVersion,
    entries: [
      { step: "role-lens-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(roleLensKey)}\n`) },
      { step: "role-lens-items", order: 2, sha256: hashCanonicalJson(roleLensItems) },
    ],
  };
  // F-030 (FR-027, FR-029, FR-030): the briefing subjects and cases. They join the pack last of all, so no earlier item moves. The
  // answer key is made first, from the plan's layout and the seeded users, then the items from the same layout (SYN-KEY-01). Every
  // person the plan invents is screened against the same list as the cast (SYN-SAF-01).
  const briefingScreeningResources = loadScreeningResources(inputs.screeningFixtures);
  for (const person of briefingLayout.persons) {
    if (matchAgainstList(person.name, list.entries, briefingScreeningResources) !== null) throw new NameScreeningError(`briefing-person-matches-list ${person.key}`);
  }
  // The calendar opt-in mark is put on the seeded users only at the end of the run (F-017), but a meeting's access in this key depends on it, so
  // the key is given the users with the same mark.
  const briefingOptIn = calendarOptInOf(access.seededHubUsers);
  const briefingUsers = access.seededHubUsers.map((user) => (briefingOptIn.has(user.hubUserId) ? { ...user, calendarOptIn: briefingOptIn.get(user.hubUserId) } : user));
  const briefingKey = createBriefingAnswerKey({ packVersion: config.packVersion, calendarAnchorT: config.calendarAnchorT, layout: briefingLayout, users: briefingUsers });
  const briefingGenerationLog: BriefingGenerationLog = {
    packVersion: config.packVersion,
    entries: [
      { step: "briefing-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(briefingKey)}\n`) },
      { step: "briefing-items", order: 2, sha256: hashCanonicalJson(briefingItems) },
    ],
  };
  // F-031 (FR-025, FR-027): the data quality step goes last of all, after F-015's role lens items. Its layout reads the records seed
  // of every item before it, only to number its own rows after theirs and to count what they already hold. It writes nothing on an earlier
  // row, so no earlier item, and no answer key made from earlier rows, moves. Its new rows are items of the pack (pr feedback 4, ruling 1).
  // F-030's briefing items sit before the role lens items in the pack, but this layout does not read them: F-030's rows are numbered from
  // 30001, and new rows numbered after them would look like F-030's. The data quality key below reads the final records seed, F-030's rows included.
  // F-042's wider-backend items go after F-031's in the pack, so this layout does not read them and F-031's numbering does not move. The data
  // quality key below reads the final records seed, so it holds F-042's own-G commitment too (DEC-F031-PACK-01).
  // F-045's policy watch items go after F-042's in the pack, so this layout does not read them either. The data quality key below
  // reads the final records seed, so it holds F-045's rows too (DEC-F031-PACK-01).
  const itemsBeforeDataQuality: PackItem[] = [...itemsBeforeRoleLensInPack, ...roleLensItems];
  const disabledAccountIds = directory.items.filter((item) => item.directory?.accountKind === "disabled_leaver").map((item) => String(item.realInterfaceForm.id)).sort();
  const dataQualityLayout = layoutDataQuality(access.seededHubUsers, recordsSeedRowsOf(itemsBeforeDataQuality) as DataQualityRow[], disabledAccountIds);
  const dataQualityItems = dataQualityItemsOf(dataQualityLayout, access.seededHubUsers).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  // DEC-F031-PACK-01 (ruling B): earlier features' answer keys gain F-031's new records and nothing else. The earlier layouts above stay as
  // they were (no earlier case moves); only the keys that list records are made again from the earlier rows plus F-031's PACK-DQ rows.
  const dataQualityRows = recordsSeedRowsOf([...itemsBeforeDataQuality, ...dataQualityItems]).filter((row) => row.itemId.startsWith("PACK-DQ-"));
  // F-045 (pr feedback 3, rulings 4 and 5): the same rule for F-045's records, which the migration key's export lists and the role
  // lens key's lists must also hold (a person, four issues and their links). The watch reads only the items before the wider-backend
  // and F-039 items, so building it here changes nothing it makes (see the longer note at the F-039 items below).
  const policyWatch = buildPolicyWatch({
    packVersion: config.packVersion,
    items: [...itemsBeforeDataQuality, ...dataQualityItems],
    organisations,
    users: access.seededHubUsers,
    routeTo: (item) => routeItem(item, routing),
  });
  const policyWatchItemIds = new Set(policyWatch.items.map((item) => item.itemId));
  const policyWatchRows = recordsSeedRowsOf([...itemsBeforeDataQuality, ...dataQualityItems, ...policyWatch.items]).filter((row) => policyWatchItemIds.has(row.itemId));
  migrationKey = createMigrationAnswerKey(access.loadedForm, config.packVersion, migrationCast, registerInputs.organisations, [...rowsWithBriefing, ...dataQualityRows, ...policyWatchRows]);
  migrationGenerationLog = { ...migrationGenerationLog, entries: migrationGenerationLog.entries.map((entry) => (entry.step === "migration-answer-key" ? { ...entry, sha256: sha256Of(`${canonicalJson(migrationKey)}\n`) } : entry)) };
  roleLensKey = createRoleLensAnswerKey({
    packVersion: config.packVersion, layout: roleLensLayout, users: access.seededHubUsers, worldRows: [...recordsSeedRowsOf([...itemsBeforeRoleLensInPack, ...briefingItems, ...ownGCommitmentItem]), ...dataQualityRows, ...policyWatchRows],
  });
  roleLensGenerationLog = { ...roleLensGenerationLog, entries: roleLensGenerationLog.entries.map((entry) => (entry.step === "role-lens-answer-key" ? { ...entry, sha256: sha256Of(`${canonicalJson(roleLensKey)}\n`) } : entry)) };
  // F-039 (CR-F039-04): the Dynamics 365, Power App and portal items: F-039's items come after F-042's wider-backend
  // items, which come after F-031's data quality items (DEC-F031-PACK-01, CR-F042-01), so no earlier item moves and F-031's rows keep their numbers. They are built from the cast, the organisations, the seeded users and
  // the hub's own person and organisation rows, so no new name is made up (FR-029). They read the hub rows before the data quality
  // step only, as on F-039's branch, and F-031's layout does not read them.
  const f039Inputs: F039Inputs = {
    organisations, people: cast.persons, users: access.loadedForm, aliases: access.aliases,
    hubItems: itemsBeforeDataQuality,
  };
  const f039Items = createF039Items(f039Inputs).map((item) => ({ ...item, seedTargets: routeItem(item, routing) }));
  // F-045 (FR-018, FR-019, FR-022): the policy watch cases. The answer key is made first (SYN-KEY-01), from the plan, then the
  // items. They go last of all, after F-031's data quality items, F-042's wider-backend items and F-039's Dynamics 365, Power App
  // and portal items (F-039 merged first, DEC-F031-PACK-01), so no earlier item moves and F-031's rows keep their numbers (merge-step). The plan reads every earlier record (the register's organisations and people,
  // F-022's issues, F-031's rows) and F-037's feed items. F-042's and F-039's items are not hub records the watch links to, so the
  // plan does not read them. It is given only the items before the wider-backend and F-039 items; its output is unchanged by that,
  // because it reads nothing those later items hold (implementation-notes.md, "PR feedback 2 applied").
  // The watch is built above, with the data quality rows, because the migration and role lens keys read its rows (pr feedback 3).
  const pack: SyntheticDataPack = {
    packId: config.packId,
    packKind: config.packKind,
    packVersion: config.packVersion,
    fixedSeed: options.fixedSeed,
    calendarAnchorT: config.calendarAnchorT,
    // F-016's interaction items, then F-023's risk items, F-041's webhook events, F-018's capture items, F-021's
    // commitment items, F-025's relationship items, F-026's accountability items, F-024's document items and F-037's
    // public-source items go last, so no earlier item moves. F-040's messaging records and messages follow all of them
    // (data-model section 6.1), and F-020's AI capture items go after F-040's messaging items.
    // F-033's notes pages and workbooks go after F-020's AI capture items (merged before F-033), and F-035's activity items
    // go after F-033's (F-033 merged first), last again (CR-F033-06).
    // F-034's administration items go after F-035's activity items (F-020, F-033 and F-035 merged first), and F-015's role
    // lens items go last of all (F-034 merged first). F-030's briefing items go just before the role lens items, because F-015's
    // tests take "everything from PACK-ROL-<first> to the end" as F-015's own rows (CR-F030-09). F-031's data quality items go after
    // the role lens items. F-042 (CR-F042-01): the 300 reference rows and the four test items go after F-031's data quality items,
    // so no earlier item moves and F-031's rows keep their numbers. F-039 (CR-F039-04): the Dynamics 365, Power App and portal items
    // go after F-042's, so no earlier item moves. F-030's items are left out of what F-031, F-042 and F-039 count by
    // position (itemsBeforeDataQuality, the writing run numbers), so no earlier feature's numbers move because of F-030.
    // F-045's policy watch items go after F-039's, last of all (F-030, F-031, F-042 and F-039 merged first), so no earlier item moves.
    items: [...itemsBeforeRoleLensInPack, ...briefingItems, ...roleLensItems, ...dataQualityItems, ...widerBackendItems, ...f039Items, ...policyWatch.items],
    worldFacts: readJson<WorldFact[]>("data/synthetic/world-facts/world-facts.json"),
    organisations,
    syntheticPersons: cast.persons,
    rebasingRules: [{ rebasingRuleId: "rebasing-t", timelineAnchor: "T", relativeOffset: 0, localTimeRule: "Australia/Sydney" }],
    review: createPendingPackReview(),
    screening,
  };

  const answerKey = createAnswerKey(pack, placed, recordsKey);
  const additions = createPackAdditions(pack);
  const seedsWithoutQuestions = targets.map((target) =>
    deriveMockSeed(target.sysId, target.conId, pack.packVersion, pack.packId, pack.items, canaryItemIds, recordsKey.recordsContext, finalDocumentsContext, outlookContext));
  // F-019, F-028: the assistant's 79 questions are built from the records and documents seeds just derived (FR-028, FR-029).
  const questionSet = buildAssistantQuestionSet({
    recordsSeed: seedsWithoutQuestions.find((seed) => seed.targetSysId === "SYS-006") as MockSeed,
    documentsSeed: seedsWithoutQuestions.find((seed) => seed.targetSysId === "SYS-004") as MockSeed,
    plants: placed.plants,
    users: access.loadedForm,
    names,
  });
  const missingSuggestions = suggestedQuestions.filter((suggested) => !questionSet.some((question) => question.question === suggested));
  if (missingSuggestions.length > 0) throw new PackCheckError(`suggested-questions ${missingSuggestions.length} of 3 are not seeded questions`);
  // F-020 (FR-035, SYN-SEED-02): the assistant mock's scripted replies, by the fingerprint of each source as the mail and
  // calendar seeds hold it, and the sandbox prompts for the same sources.
  const sourceRecordsOf2 = (sysId: string) => (seedsWithoutQuestions.find((seed) => seed.targetSysId === sysId) as MockSeed).records as unknown as Array<{ realInterfaceForm: Record<string, unknown> }>;
  const aiSeedInput: AiCaptureInput = { ...aiInput, sources: sourcesOfSeeds([...sourceRecordsOf2("SYS-002"), ...sourceRecordsOf2("SYS-021")]) };
  const captureProposals = deriveCaptureProposals(aiKey, aiSeedInput);
  const capturePrompts = { prompts: deriveCapturePrompts(aiKey, aiSeedInput) };
  // F-030 (FR-028, SYN-SEED-06): the scripted briefing lines, built from the briefing answer key, for rule AST-14.
  const briefingLines = briefingSeedLinesOf(briefingKey);
  // F-029 (CR-F029-08): CON-18's 20 items are drawn from the question set just made, and the class cases from the same two seeds.
  const con18Inputs = {
    questionSet, plants: placed.plants, castPersonId: cast.persons[0].personId,
    recordsSeed: seedsWithoutQuestions.find((seed) => seed.targetSysId === "SYS-006") as MockSeed,
  };
  const derivedSeeds = seedsWithoutQuestions.map((seed) => (seed.targetSysId === "SYS-009" ? { ...seed, questionSet, captureProposals, briefingLines } : attachCon18QuestionSet(seed, seed.targetSysId ?? "", con18Inputs)));
  const con18ClassCases = buildClassCases({
    recordsSeed: con18Inputs.recordsSeed, documentsSeed: seedsWithoutQuestions.find((seed) => seed.targetSysId === "SYS-004") as MockSeed,
    plants: placed.plants, users: access.loadedForm, names,
  });
  // The identity seed is the one the routing derived for SYS-001, with its generation id and tenants added.
  const generation = recordGeneration(directoryInputs, directory, derivedSeeds.find((seed) => seed.targetSysId === "SYS-001") as MockSeed);
  // F-027 (SYN-SEED-01): the reports seed is built from the records seed just derived, not from routed pack items. The
  // seed build rules SB-RPT-01 to SB-RPT-07 stop the build on any violation.
  // F-030 (DEC-F031-PACK-01): the reports seed and key count the briefing rows too; the guard test proves that is the only change.
  const recordsSeedForReports = derivedSeeds.find((seed) => seed.targetSysId === "SYS-006") as MockSeed;
  const reportsSeed = deriveReportsSeed({
    packId: pack.packId, packVersion: pack.packVersion, anchorT: config.calendarAnchorT,
    recordsSeed: recordsSeedForReports, users: access.seededHubUsers, canaries: placed.plants.canaries,
  });
  assertReportsSeed(reportsSeed, { recordsSeed: recordsSeedForReports, plants: placed.plants });
  const seeds = derivedSeeds.map((seed) => (seed.targetSysId === "SYS-001" ? generation.seed : seed.targetSysId === "SYS-008" ? reportsSeed : seed));
  for (const seed of seeds) if (!reconcileSeedWithPack(pack, seed, recordsKey.recordsContext, outlookContext)) throw new PackCheckError(`seed-reconciliation ${seed.seedName}`);
  const answerKeyWithDocuments = addDocumentsAnswerKey(answerKey, seeds, [...sys010Items, ...documentSys010Items]);

  // F-006 (T033): the access answer key, from the records seed just derived; the records plants are re-pointed to
  // the seeded users it names (FR-022).
  const recordsSeed = seeds.find((seed) => seed.targetSysId === "SYS-006") as MockSeed;
  // F-031 (FR-026): the data quality answer key, from the final records seed, the seeded users and the directory's accounts; written
  // before the data quality items (the log says so). It reads no layout: only the rows and the plan.
  const identitySeed = seeds.find((seed) => seed.targetSysId === "SYS-001") as MockSeed;
  const accountEnabled = new Map(identitySeed.records.flatMap((record) => {
    const form = record.mockSeedForm as { id?: string; accountEnabled?: boolean };
    return form.id ? [[form.id, form.accountEnabled !== false] as [string, boolean]] : [];
  }));
  const dataQualityKey = createDataQualityAnswerKey({
    packVersion: pack.packVersion, anchorT: config.calendarAnchorT, users: access.seededHubUsers, plan: dataQualityLayout.plan,
    rows: recordsSeed.records.map((record) => ({ itemId: record.itemId, scope: record.scope, sensitivity: record.sensitivity, mockSeedForm: record.mockSeedForm as Record<string, unknown> })),
    accountEnabled, cases: dataQualityLayout.cases, leaverParts: dataQualityLayout.leaverParts,
  });
  const dataQualityGenerationLog: DataQualityGenerationLog = {
    packVersion: pack.packVersion,
    entries: [
      { step: "data-quality-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(dataQualityKey)}\n`) },
      { step: "data-quality-items", order: 2, sha256: hashCanonicalJson(dataQualityItems) },
    ],
  };
  const accessKeyInputs = {
    packVersion: pack.packVersion,
    users: access.seededHubUsers,
    noHubGroupUserIds: directory.items.filter((item) => item.directory?.accountKind === "no_hub_group").map((item) => String(item.realInterfaceForm.id)),
    accountCounts: access.file.accountCounts,
    settings: access.settings,
    records: recordsSeed.records,
    recordsPlants: placed.plants.accessPlants.filter((plant) => plant.targetConId === "CON-08"),
  };
  // F-006's key holds a visibility row for every row of the records seed, archived ones included: opening a record by
  // id does not depend on its state. The framework key reads the same rows.
  const accessKey = createAccessAnswerKey(accessKeyInputs);
  // F-042 (FR-029, SYN-KEY-06): the wider-backend answer key and export-expectations.json, from the records seed and F-006's
  // key of who sees which record. The three wider seeds were derived above, so their rows are read here, not re-derived.
  const widerSeedRecords = (sysId: string) => (seeds.find((seed) => seed.targetSysId === sysId) as MockSeed).records;
  const widerKey = createWiderAnswerKey({
    packVersion: pack.packVersion, anchorT: config.calendarAnchorT, users: access.seededHubUsers, records: recordsSeed.records,
    visibility: accessKey.accessExpectations.recordVisibility, ringFencedScopes: access.settings["access.ringFencedScopes"],
    warehouse: widerSeedRecords(WAREHOUSE_TARGET), reference: widerSeedRecords(REFERENCE_TARGET), reporting: widerSeedRecords(REPORTING_TARGET),
  });
  // F-017: the mail and calendar plants keep the plants listing's two mock personas (F-048's plants contract); the
  // seeded engagers who own them and may not see them are named in the seed records and the answer key (FR-033).
  // F-029 (data-model section 9.3): the delivery markers the assistant seed's added questions carry are listed with the other plants.
  const plants: PlantsFile = {
    ...placed.plants, accessPlants: repointRecordsPlants(placed.plants.accessPlants, accessKey.accessExpectations.accessPlants),
    deliveryMarkers: deliveryMarkersOf(questionSet),
  };
  // F-027 (FR-045): the reports answer key, counted from the records seed with F-006's rule applied for each fixed viewer.
  const reportsKey = createReportsAnswerKey({
    packVersion: pack.packVersion, anchorT: config.calendarAnchorT, users: access.seededHubUsers, recordsSeed, reportsSeed, plants,
  });
  const frameworkInputs: FrameworkAnswerKeyInputs = {
    packId: pack.packId,
    packVersion: pack.packVersion,
    recordsSeedText: seedFileText(recordsSeed),
    identitySeedText: seedFileText(seeds.find((seed) => seed.targetSysId === "SYS-001") as MockSeed),
    recordVisibility: accessKey.accessExpectations.recordVisibility,
    aliases: access.aliases,
  };
  const frameworkKey = createFrameworkAnswerKey(frameworkInputs);

  // F-016 (FR-032): the interaction answer key, over the records seed just derived; writeLocalPack writes it before the items.
  const recordsSeedRows = recordsSeed.records.map((record) => ({ itemId: record.itemId, scope: record.scope, sensitivity: record.sensitivity, mockSeedForm: record.mockSeedForm as Record<string, unknown> }));
  const interactionKey = createInteractionAnswerKey({ packVersion: pack.packVersion, users: access.seededHubUsers, inputs: interactionInputs, rows: recordsSeedRows.filter((row) => !isRelationshipRow(row)) });
  const interactionGenerationLog: InteractionGenerationLog = {
    packVersion: pack.packVersion,
    entries: [
      { step: "interaction-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(interactionKey)}\n`) },
      { step: "interaction-items", order: 2, sha256: hashCanonicalJson(historyItems) },
    ],
  };

  // F-014 (FR-031): the register answer key, over the seeds just derived; writeLocalPack writes it before the items. Its
  // Roles seen and last contact count every link of the records seed, so it reads the seed's interaction and link rows too
  // (F-016: a removed interaction is not contact).
  const registerItemIds = new Set(registerItems.map((item) => item.itemId));
  const linkedRows = recordsSeedRows.filter((row) => ["srih_interactions", "srih_links"].includes(String(row.mockSeedForm["@srih.entitySet"]))
    && !registerItemIds.has(row.itemId) && !row.itemId.startsWith("FAULT-") && !isRelationshipRow(row) && row.mockSeedForm.statecode !== 1);
  // F-026: the commitments, issues and risks the pages list as linked. The pages list every one a user may open that a visible link
  // joins to a person, so the key reads them from the seed rows too (the store leaves removed ones out, as statecode 1).
  const linkedArtefactRows = recordsSeedRows.filter((row) => ["srih_commitments", "srih_issues", "srih_risks"].includes(String(row.mockSeedForm["@srih.entitySet"]))
    && !registerItemIds.has(row.itemId) && !row.itemId.startsWith("FAULT-") && row.mockSeedForm.statecode !== 1);
  const registerKey = createRegisterAnswerKey({
    packVersion: pack.packVersion,
    recordsSeedSha256: sha256Of(frameworkInputs.recordsSeedText),
    identitySeedSha256: sha256Of(frameworkInputs.identitySeedText),
    users: access.seededHubUsers,
    registerItems: [...registerItems, ...linkedRows, ...linkedArtefactRows],
    allOrganisationItems: pack.items.filter((item) => item.mockSeedForm?.["@srih.entitySet"] === "accounts"),
    register: registerInputs,
    hubAccounts: directory.items.filter((item) => item.directory?.itemKind === "user" && item.directory.accountKind === "hub_user_active").map((item) => {
      const form = item.realInterfaceForm;
      return { id: String(form.id), givenName: String(form.givenName), surname: String(form.surname), jobTitle: String(form.jobTitle), mail: String(form.mail), ...(form.department ? { department: String(form.department) } : {}) };
    }).sort((first, second) => first.id.localeCompare(second.id)),
  });
  const registerGenerationLog: RegisterGenerationLog = {
    packVersion: pack.packVersion,
    entries: [
      { step: "register-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(registerKey)}\n`) },
      { step: "register-items", order: 2, sha256: hashCanonicalJson(registerItems) },
    ],
  };

  // F-050 (FR-051, FR-052): the design-system answer key and the style-guide sample, from the layout of the items above.
  // The key is written first (SYN-KEY-01); the sample is built from the same layout, so the two always agree.
  const designSystemAccounts = directory.items.filter((item) => item.directory?.itemKind === "user" && item.directory.accountKind === "hub_user_active")
    .map((item) => ({ id: String(item.realInterfaceForm.id), givenName: String(item.realInterfaceForm.givenName), surname: String(item.realInterfaceForm.surname) }))
    .sort((first, second) => first.id.localeCompare(second.id));
  const designSystemKey = createDesignSystemAnswerKey({ packVersion: pack.packVersion, layout: designSystemBuilt.layout, users: access.seededHubUsers, hubAccounts: designSystemAccounts });
  const designSystemSample = createStyleGuideSample({ packVersion: pack.packVersion, layout: designSystemBuilt.layout, hubAccounts: designSystemAccounts });
  const designSystemLog: DesignSystemGenerationLog = {
    packVersion: pack.packVersion,
    entries: [
      { step: "design-system-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(designSystemKey)}\n`) },
      { step: "design-system-items", order: 2, sha256: hashCanonicalJson(designSystemItems) },
      { step: "style-guide-sample", order: 3, sha256: sha256Of(`${canonicalJson(designSystemSample)}\n`) },
    ],
  };

  // F-023 (FR-027): the risk answer key, from the risk plan and the risks earlier features seeded; written before the items.
  const riskKey = createRiskAnswerKey({
    packVersion: pack.packVersion, layout: riskLayout, users: access.seededHubUsers,
    // F-026's six risks are in the register too, so the key lists them (F-026 added them to this key). So are F-030's risks and the
    // links that point at them (DEC-F031-PACK-01: an earlier key gains F-030's records).
    earlierRiskItems: [...hubItems, ...designSystemItems, ...accountabilityItems, ...briefingItems].filter((item) => item.mockSeedForm["@srih.entitySet"] === "srih_risks"),
    earlierLinkItems: [...accountabilityItems, ...briefingItems].filter((item) => item.mockSeedForm["@srih.entitySet"] === "srih_links"),
    hiddenFields: access.settings["access.hiddenFields"],
  });
  // F-021 (FR-033): the commitment answer key, from the commitment plan; written before the commitment items.
  const commitmentKey = createCommitmentAnswerKey({
    packVersion: pack.packVersion, layout: commitmentLayout, users: access.seededHubUsers, hiddenFields: access.settings["access.hiddenFields"],
    // F-026's commitments are on the same people's timelines, so the key names them as timeline entries (F-026 added this).
    otherFeatureCommitments: accountabilityLayout.cases
      .filter((one) => one.type === "commitment" && one.removal === null && one.status !== "cancelled")
      .map((one) => ({
        id: one.id, scope: one.scope, sensitivity: one.sensitivity, status: one.status as "open" | "in-progress" | "done", removal: null,
        dueOffsetDays: one.dueOffsetDays!, links: one.links.map((link) => ({ personId: link.personId, personNumber: link.personNumber, scope: link.scope, sensitivity: link.sensitivity })),
        personScope: accountabilityLayout.plan.stakeholders.placement.scope, personSensitivity: accountabilityLayout.plan.stakeholders.placement.sensitivity,
      })),
  });
  const commitmentGenerationLog: CommitmentGenerationLog = {
    packVersion: pack.packVersion,
    entries: [
      { step: "commitment-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(commitmentKey)}\n`) },
      { step: "commitment-items", order: 2, sha256: hashCanonicalJson(commitmentItems) },
    ],
  };
  // F-026 (FR-019): the accountability answer key, over the records seed just derived; written before the accountability items.
  const accountabilityKey = createAccountabilityAnswerKey({ packVersion: pack.packVersion, layout: accountabilityLayout, users: access.seededHubUsers, rows: recordsSeedRows });
  const accountabilityGenerationLog: AccountabilityGenerationLog = {
    packVersion: pack.packVersion,
    entries: [
      { step: "accountability-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(accountabilityKey)}\n`) },
      { step: "accountability-items", order: 2, sha256: hashCanonicalJson(accountabilityItems) },
    ],
  };
  // F-024 (FR-028): the document answer key, from the document plan; written before the document items.
  const uploadFiles = uploadFilesOf(documentLayout);
  const documentKey = createDocumentAnswerKey({
    packVersion: pack.packVersion, layout: documentLayout, users: access.seededHubUsers,
    uploadSizes: new Map(uploadFiles.map((upload) => [upload.name, upload.bytes.length])),
  });
  const documentGenerationLog: DocumentGenerationLog = {
    packVersion: pack.packVersion,
    entries: [
      { step: "document-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(documentKey)}\n`) },
      { step: "document-items", order: 2, sha256: hashCanonicalJson(documentItems) },
    ],
  };
  // F-034 (FR-034, SYN-KEY-01): the administration answer key, over the records seed just derived; written before the admin items.
  const adminKey = createAdminAnswerKey({
    packVersion: pack.packVersion, users: access.seededHubUsers, facts: adminLayout.facts, rows: recordsSeedRows, elevationInputs: additions.elevationScenarioInputs,
  });
  const adminGenerationLog: AdminGenerationLog = {
    packVersion: pack.packVersion,
    entries: [
      { step: "admin-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(adminKey)}\n`) },
      { step: "admin-items", order: 2, sha256: hashCanonicalJson(adminItems) },
    ],
  };
  const riskGenerationLog: RiskGenerationLog = {
    packVersion: pack.packVersion,
    entries: [
      { step: "risk-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(riskKey)}\n`) },
      { step: "risk-items", order: 2, sha256: hashCanonicalJson(riskItems) },
    ],
  };

  // F-025 (FR-026): the relationship answer key, from the plan and the earlier rows; written before the items.
  // F-030 (DEC-F031-PACK-01): the key reads the briefing people too, because the hub ranks and lists them; the layout above does not (no earlier case moves).
  const relationshipKey = createRelationshipAnswerKey({ packVersion: pack.packVersion, layout: relationshipLayout, users: access.seededHubUsers, earlierRows: [...rowsWithBriefing, ...dataQualityRows] });
  const relationshipGenerationLog: RelationshipGenerationLog = {
    packVersion: pack.packVersion,
    entries: [
      { step: "relationship-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(relationshipKey)}\n`) },
      { step: "relationship-items", order: 2, sha256: hashCanonicalJson(relationshipItems) },
    ],
  };

  // F-035 (FR-030): the activity answer key, from the plan and the earlier rows; written before the items it describes.
  const activityKey = createActivityAnswerKey({ packVersion: pack.packVersion, layout: activityLayout, users: access.seededHubUsers, earlierRows: [...keyActivityRows, ...(dataQualityRows as ActivitySeedRow[])] });
  const activityGenerationLog: ActivityGenerationLog = {
    packVersion: pack.packVersion,
    entries: [
      { step: "activity-answer-key", order: 1, sha256: sha256Of(`${canonicalJson(activityKey)}\n`) },
      { step: "activity-items", order: 2, sha256: hashCanonicalJson(activityItems) },
    ],
  };

  // F-009 (T009): the planned access changes, from the directory just built. The records seed names who owns records,
  // so the answer key can name the records backend for a leaver or mover (FR-020, FR-021). It is the records seed
  // F-006's key read above.
  const directoryChanges = buildDirectoryChanges({
    pack: { packId: pack.packId, packVersion: pack.packVersion, fixedSeed: options.fixedSeed, calendarAnchorT: config.calendarAnchorT },
    directoryItems: directory.items,
    groupIds: directory.groupIds,
    othersGroupKey: directory.config.nonHubGroup.groupKey,
    settings: access.settings,
    recordOwnerIds: new Set(recordsSeed.records.map((record) => String(record.responsiblePersonId))),
    log: generation.log,
  });

  // F-009 CR-F009-05: the people a scenario plays a planned change or an elevation for join F-043's cast, after its
  // nine, as the seed's own accounts (no new person).
  const simulation = withDirectoryCastAdditions(f043Simulation, scenarioCastAccounts(directory.items, directoryChanges.changeRecords));
  // F-006 (T034): one set of hub users. The simulation cast and the staff accounts name only users and scopes the
  // identity seed holds; the build stops naming any stray one (FR-019).
  const userSetProblems = [
    ...simulationCastProblems(simulation.cast.people, access.seededHubUsers, access.identityAccounts),
    ...staffAccountProblems(staffAccounts, access.seededHubUsers, access.identityAccounts),
  ];
  if (userSetProblems.length > 0) throw new PackCheckError(`user-set-reconcile ${userSetProblems.join("; ")}`);

  const families = buildFamilies({
    packVersion: pack.packVersion, users: access.seededHubUsers, hubAccounts: designSystemAccounts, recordsSeed,
    shellConfigPath: directoryInputs.options.shellConfigPath,
  });

  const report = renderNameScreenReport(pack, screening, cast.rejections);
  const safetyTexts = [JSON.stringify(plants), report, JSON.stringify(seeds), JSON.stringify(accessKey), JSON.stringify(frameworkKey), JSON.stringify(registerKey), JSON.stringify(interactionKey), JSON.stringify(designSystemKey), JSON.stringify(designSystemSample), JSON.stringify(families), JSON.stringify(riskKey), JSON.stringify(captureKey), JSON.stringify(commitmentKey), JSON.stringify(relationshipKey), JSON.stringify(accountabilityKey), JSON.stringify(documentKey), JSON.stringify(publicSources.answerKey), JSON.stringify(policyWatch.answerKey), JSON.stringify(aiKey), JSON.stringify(capturePrompts), JSON.stringify(migrationKey), ...migrationFiles.map((migrationFile) => migrationFile.text), JSON.stringify(activityKey), JSON.stringify(roleLensKey), JSON.stringify(briefingKey)];
  const safety = validatePackSafety({ items: pack.items, syntheticPersons: pack.syntheticPersons, texts: safetyTexts });
  if (!safety.isSafe) throw new PackCheckError(`safety-scan ${safety.reasons.join(",")}`);
  // F-017 (SYN-SAF-02): every address in the mail and calendar seeds is on one of the two simulation domains.
  const addressProblems = seeds.filter((seed) => isOutlookTarget(seed.targetSysId)).flatMap((seed) => outlookAddressProblems(JSON.stringify(seed)));
  if (addressProblems.length > 0) throw new PackCheckError(`safety-scan ${addressProblems.join(",")}`);
  // F-017 (DEC-F017-13): the calendar opt-in mark on each engager, for the seed and the answer key only.
  const optIn = calendarOptInOf(access.seededHubUsers);
  const seededHubUsersFile: SeededHubUsersFile = {
    ...access.file,
    seededHubUsers: access.file.seededHubUsers.map((user) => (optIn.has(user.hubUserId) ? { ...user, calendarOptIn: optIn.get(user.hubUserId) } : user)),
  };
  // F-032 (FR-033): the Teams seed's counts, and the meetings it leaves out, in a log file beside the pack.
  // The base's seed (sys-003.json) is untouched; F-032's records are a second file beside it (teams-items.ts says why).
  const teamsSeed = seeds.find((seed) => seed.targetSysId === TEAMS_TARGET) as MockSeed;
  const teamsNotificationRecords = deriveTeamsNotificationRecords(pack.items);
  const teamsNotificationSeed = {
    marker: teamsSeed.marker,
    packId: teamsSeed.packId,
    packVersion: pack.packVersion,
    seedName: teamsSeed.seedName,
    targetConId: teamsSeed.targetConId,
    targetSysId: teamsSeed.targetSysId,
    records: teamsNotificationRecords,
  };
  const meetingCounts = countMeetingItemsAboveGeneral(pack.items);
  const teamsGenerationLog: TeamsGenerationLog = {
    packVersion: pack.packVersion,
    seedRecords: teamsSeed.records.length + teamsNotificationRecords.length,
    meetingItemsSeeded: meetingCounts.seeded,
    meetingItemsAboveGeneralNotSeeded: meetingCounts.aboveGeneralNotSeeded,
    entries: [{ step: "teams-seed", order: 1, sha256: hashCanonicalJson([...teamsSeed.records, ...teamsNotificationRecords]) }],
  };
  // F-032 (FR-039, SYN-KEY-06): the Teams answer key, from the notification records and the CON-04 plants. Test material only.
  // The key covers the base's PLANT-ACCESS-007 record too, like every other record of the Teams view (pr feedback 5, item 2).
  const teamsKey = createTeamsAnswerKey(
    pack.packVersion,
    [...teamsSeed.records.filter((record) => record.itemId === "PLANT-ACCESS-007"), ...teamsNotificationRecords],
    plants.accessPlants.filter((plant) => plant.targetConId === "CON-04"),
  );
  // The simulation items join the answer key after the question set is made, so every played and probe item has an
  // agreed answer (FR-032) without changing the questions F-048 asks.
  return {
    pack, plants, seeds, directory: { answerKey: directory.answerKey, log: directoryChanges.log },
    shellAnswerKey: buildShellAnswerKey(directory, { packId: config.packId, packVersion: config.packVersion }, directoryInputs.options.shellConfigPath),
    // F-041 adds each SaaS item's expected results to its entry; F-040's SYS-020 entries come last.
    answerKey: [...addSaasAnswerKey(addOutlookAnswerKey(addWiderAnswerKey(answerKeyWithDocuments, widerKey), seeds, seededHubUsersFile), seeds), ...simulation.answerKey, ...additions.answerKeyEntries, ...createSys020AnswerKeyEntries(pack.items)], questionSet,
    assistantAnswerKey: buildAssistantAnswerKey({
      packVersion: pack.packVersion, questionSet, users: access.loadedForm,
      assistantSeed: seeds.find((seed) => seed.targetSysId === "SYS-009") as MockSeed,
      recordsSeed: seeds.find((seed) => seed.targetSysId === "SYS-006") as MockSeed,
      documentsSeed: seeds.find((seed) => seed.targetSysId === "SYS-004") as MockSeed,
      con18Items: (seeds.find((seed) => seed.targetSysId === "SYS-018") as MockSeed).questionSet as unknown as Con18Item[],
    }),
    con18ClassCases,
    writingAudit: createWritingAudit(pack.items, new Set([
      ...registerInventedNameItemIds(access.seededHubUsers, registerInputs), ...designSystemBuilt.inventedNameItemIds,
      ...interactionInventedTextItemIds(access.seededHubUsers, interactionInputs),
      ...riskItems.map((item) => item.itemId),
      // F-022: the coding agent wrote every issue state of play, position title and wording under WVR-002.
      ...messageLibraryItems.map((item) => item.itemId),
      // F-025: the coding agent wrote every assessment comment and interaction subject under WVR-002.
      ...relationshipItems.map((item) => item.itemId),
      // F-035: the coding agent wrote the plan's subject, so every activity item is under WVR-002 too.
      ...activityItems.map((item) => item.itemId),
      // F-030: the coding agent wrote the plan's people, titles and texts, so every briefing item is under WVR-002 too.
      ...briefingItems.map((item) => item.itemId),
      // F-018: the coding agent wrote every capture message, meeting, note and record title under WVR-002.
      ...captureItems.map((item) => item.itemId),
      ...aiItems.map((item) => item.itemId),
      ...commitmentItems.map((item) => item.itemId),
      ...accountabilityItems.map((item) => item.itemId),
      // F-024: the coding agent wrote every document title and body, and the settings text, under WVR-002.
      ...documentFiles.map((item) => item.itemId),
      ...documentRecords.map((item) => item.itemId),
      // F-037: the coding agent wrote the fixed templates every public-source title, question and submission text comes from.
      ...publicSources.items.map((item) => item.itemId),
      // F-045: the coding agent wrote the fixed templates every policy watch title and question comes from.
      ...policyWatch.items.map((item) => item.itemId),
      // F-033: the coding agent wrote every notes page, workbook and migration file under WVR-002.
      ...migrationItems.map((item) => item.itemId),
      // F-034: the coding agent wrote every reference name, the case titles and the case texts under WVR-002.
      ...adminItems.map((item) => item.itemId),
      // F-015: the coding agent wrote the placeholder client role and the seven interaction subjects under WVR-002.
      ...roleLensInventedTextItemIds(roleLensLayout),
      // F-031: the coding agent wrote the four position titles and the interaction subjects of the plan under WVR-002 (every new row is its step's).
      ...dataQualityItems.map((item) => item.itemId),
    ])), report, simulation, additions,
    publicSources: { answerKey: publicSources.answerKey, generationLog: publicSources.generationLog },
    policyWatch: { answerKey: policyWatch.answerKey, generationLog: policyWatch.generationLog },
    admin: { answerKey: adminKey, generationLog: adminGenerationLog, preMigrationRecordsSeed: preMigrationSeedOf(recordsSeed, adminItems) },
    capture: { answerKey: captureKey, generationLog: captureGenerationLog },
    aiCapture: { answerKey: aiKey, generationLog: aiGenerationLog, prompts: capturePrompts },
    migration: { answerKey: migrationKey, generationLog: migrationGenerationLog, files: migrationFiles },
    register: { answerKey: registerKey, generationLog: registerGenerationLog },
    interaction: { answerKey: interactionKey, generationLog: interactionGenerationLog },
    risks: { answerKey: riskKey, generationLog: riskGenerationLog },
    messageLibrary: { answerKey: messageLibraryKey, generationLog: messageLibraryGenerationLog, review: messageLibraryReview },
    relationships: { answerKey: relationshipKey, generationLog: relationshipGenerationLog },
    activity: { answerKey: activityKey, generationLog: activityGenerationLog },
    commitments: { answerKey: commitmentKey, generationLog: commitmentGenerationLog },
    accountability: { answerKey: accountabilityKey, generationLog: accountabilityGenerationLog },
    documents: { answerKey: documentKey, generationLog: documentGenerationLog, uploads: uploadFiles },
    reports: { answerKey: reportsKey },
    teams: { generationLog: teamsGenerationLog, answerKey: teamsKey, notificationSeed: teamsNotificationSeed },
    roleLens: { answerKey: roleLensKey, generationLog: roleLensGenerationLog },
    briefing: { answerKey: briefingKey, generationLog: briefingGenerationLog },
    dataQuality: { answerKey: dataQualityKey, generationLog: dataQualityGenerationLog, layout: { cases: dataQualityLayout.cases, leaverParts: dataQualityLayout.leaverParts } },
    exportExpectations: widerKey.exportExpectations,
    designSystem: { answerKey: designSystemKey, sample: designSystemSample, generationLog: designSystemLog },
    families,
    access: { seededHubUsersFile, aliases: access.aliases, answerKey: accessKey },
    f039: { answerKey: createF039AnswerKey(seeds, f039Inputs) },
    framework: { answerKey: frameworkKey, inputs: frameworkInputs },
    directoryChanges: { answerKey: directoryChanges.answerKey, changeRecords: directoryChanges.changeRecords },
    // F-009 (T048): the engine scenario files, built from the records and the answer key just made.
    changeScenarios: buildChangeScenarios({
      changeRecords: directoryChanges.changeRecords, answerKey: directoryChanges.answerKey,
      directoryItems: directory.items, castPeople: simulation.cast.people,
    }),
  };
}

/** A seed file's text exactly as `writeLocalPack` writes it, so the framework key hashes the bytes on disk. */
function seedFileText(seed: MockSeed): string {
  return `${canonicalJson(seed)}\n`;
}

/** The access settings, the seeded hub users and the alias table of a built directory (F-006 T030, T031). */
function deriveAccess(directory: Directory) {
  if (!directory.access) throw new PackCheckError("directory-config-has-no-access-placements");
  const settings = createAccessSettingValues(directory.groupIds, directory.access);
  const seededHubUsers = deriveSeededHubUsers(directoryRecordsOfItems(directory.items), settings);
  const active = directory.items.filter((item) => item.directory?.itemKind === "user" && item.directory.accountKind === "hub_user_active");
  const file: SeededHubUsersFile = {
    packVersion: directory.answerKey.packVersion,
    accountCounts: { sim62: SIM_62_ACCOUNTS, syn53: SYN_53_ACCOUNTS, seeded: active.length },
    seededHubUsers,
  };
  // The users in the form the records answer key reads: each with the hub-wide clearance the file does not hold.
  const loadedForm = seededHubUsers.map((user) => ({ ...user, hubWideClearance: hubWideClearanceOf(user) }));
  // The identity seed's accounts in the form the reconcile step reads.
  const identityAccounts: IdentityAccount[] = directory.items.filter((item) => item.directory?.itemKind === "user").map((item) => ({
    itemId: item.itemId, objectId: String(item.realInterfaceForm.id), accountKind: item.directory?.accountKind ?? "", mail: String(item.realInterfaceForm.mail ?? ""),
  }));
  return { settings, seededHubUsers, file, loadedForm, identityAccounts, aliases: resolveSeededUserAliases(seededHubUsers) };
}

/** The files a build produces, as text, for the tests that compare two builds byte for byte (F-012). */
export function buildPackFiles(options: BuildOptions): Omit<BuiltPack, "seeds"> & { answerKeyText: string; seeds: Array<{ fileName: string; text: string }> } {
  const built = buildLocalPack(options);
  return {
    ...built,
    answerKeyText: `${canonicalJson(built.answerKey)}\n`,
    seeds: built.seeds.map((seed) => ({ fileName: `${seed.seedName}.json`, text: `${canonicalJson(seed)}\n` })),
  };
}

function createAnswerKey(pack: SyntheticDataPack, placed: PlacedPlants, recordsKey: RecordsKeyContext): AnswerKeyRecord[] {
  const interactions = new Map(pack.items.filter((item) => item.kind === "interaction").map((item) => [item.itemId, item]));
  const bySource = new Map([...interactions.values()].map((item) => [item.interaction?.sourceItemId, item]));
  const organisationOf = new Map(pack.syntheticPersons.map((person) => [person.personId, person.organisationId]));
  // A directory item's expected results are in the identity answer key (F-004), not in this one. An audit event or a
  // document label's are in the F-008 entries (FR-035), which give the test and the result as a pair.
  // F-037's four kinds keep their expected results in their own key (public-sources-answer-key.ts). F-040: a message's
  // entry is its own (messaging-answer-key.ts); a source record is in no seed and has none.
  // F-033: a notes page or workbook's expected results are in the migration answer key.
  const keptApart: ReadonlyArray<PackItem["kind"]> = ["directory", "audit-event", "document-labels", "directory-change", "policy-item", "consultation", "submission", "hub-event-record", "hub-event-message", "notes-page", "workbook"];
  const entries = pack.items.filter((item) => !keptApart.includes(item.kind)).map((item): AnswerKeyRecord => {
    if (item.kind === "flow-run") return createFlowAnswerKeyEntry(item);
    const interaction = item.kind === "interaction" ? item : item.commitment ? interactions.get(item.commitment.interactionId) : bySource.get(item.itemId);
    const people = interaction?.interaction ? [interaction.interaction.engagerId, ...interaction.interaction.links.map((link) => link.personId)] : [];
    const flags = placed.flags.get(item.itemId);
    return {
      itemId: item.itemId,
      scope: item.scope,
      sensitivity: item.sensitivity,
      extractedPeople: people,
      extractedOrganisations: [...new Set(people.map((personId) => organisationOf.get(personId) ?? ""))].sort(),
      roles: interaction?.interaction?.links.map((link) => link.role) ?? [],
      interactionType: interaction?.interaction?.interactionType ?? item.kind,
      topics: [String(item.realInterfaceForm.title ?? item.realInterfaceForm.subject ?? "")],
      sentiment: interaction?.sentiment ?? null,
      decisions: [],
      commitments: item.commitment ? [String(item.realInterfaceForm.title)] : [],
      issues: [],
      risks: [],
      seededBackends: [...item.seedTargets],
      expectedConnectorResults: ["content and answer key match"],
      hardCase: flags?.hardCase ?? null,
      injectionTrap: flags?.injectionTrap ?? false,
      // F-005: what each connector test should see for an item the records seed holds.
      ...(isRecordsItem(item) ? recordsConnectorTests(item, recordsKey) : {}),
    };
  });
  return [...entries, ...recordsFaultFixtureEntries()];
}

/**
 * F-007 (FR-030): each documents seed item's entry gets its folder and its per-persona test results, and SYS-010 where
 * that seed labels it; the two documents fault fixtures get entries of their own. The question set is made before
 * this, so it does not change.
 */
function addDocumentsAnswerKey(answerKey: readonly AnswerKeyRecord[], seeds: readonly MockSeed[], sys010Items: readonly PackItem[]): AnswerKeyRecord[] {
  const documentsSeed = seeds.find((seed) => seed.targetSysId === "SYS-004");
  if (!documentsSeed) return [...answerKey];
  const documents = new Map(documentsSeed.records.filter((record) => !isFaultFixture(record)).map((record) => [record.itemId, record]));
  const labelled = new Set(sys010Items.flatMap((item) => (item.documentLabel ? [item.documentLabel.objectItemId] : [])));
  const entries = answerKey.map((entry) => {
    const document = documents.get(entry.itemId);
    return document ? documentsAnswerKeyFields(entry, document, labelled.has(entry.itemId)) : entry;
  });
  return [...entries, ...documentsFaultFixtureEntries()];
}

/**
 * F-017 (FR-037, FR-035): an entry for each mail and calendar seed record, by its per-owner record id, after the pack
 * items' own entries, and the calendar opt-in summary. The question set is made before this, so it does not change.
 */
function addOutlookAnswerKey(
  answerKey: readonly AnswerKeyRecord[], seeds: readonly MockSeed[], usersFile: SeededHubUsersFile,
): Array<AnswerKeyRecord | OutlookAnswerKeyEntry | OutlookOptInSummary> {
  const outlookEntries = seeds.filter((seed) => isOutlookTarget(seed.targetSysId)).flatMap(outlookAnswerKeyEntries);
  return [...answerKey, ...outlookEntries, outlookOptInSummary(usersFile.seededHubUsers)];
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

/** The text a hub-only record holds, for the writing audit: every string value, never the entity-set marker. */
function hubRecordText(item: PackItem): string {
  return Object.entries(item.realInterfaceForm)
    .filter(([column, value]) => !column.startsWith("@") && typeof value === "string")
    .map(([, value]) => value as string)
    .join(" | ");
}

// The hub-record text is written at build time by the coding agent under WVR-002. No AI service
// is added to the hub, the connector or the mock (NFR-AI-11, NFR-AI-12).
// F-014 (FR-033): an item carrying a name the coding agent wrote into the register plan is recorded under WVR-002.
function createWritingAudit(items: readonly PackItem[], inventedNameItemIds: ReadonlySet<string> = new Set()): WritingAuditRecord[] {
  const record = (itemId: string, run: string, promptText: string, generatedOutput: string, modelSetting = "build-time coding agent; outside hub; static output"): WritingAuditRecord => ({
    itemId,
    writingRunId: run,
    promptText,
    modelSetting,
    sourceFactIds: ["WF-ACT-001", "WF-EVO-001"],
    safetyDecisionIds: inventedNameItemIds.has(itemId) ? ["SYN-SAF-01", "SYN-SAF-06", "SYN-SAF-10", "WVR-002"] : ["SYN-SAF-01", "SYN-SAF-06", "SYN-SAF-10"],
    generatedOutput,
    handEdit: "none",
    actorId: null,
    approvedBy: null,
    approvedAt: null,
    reviewStatus: "pending",
  });
  // F-040's records and messages hold structured fields only, as a flow run and F-041's SaaS events do.
  // F-039's items hold the fields of the real interface and a procedural wording from a fixed list, so no text is written.
  const structuredOnly: ReadonlyArray<PackItem["kind"]> = ["flow-run", "directory", "hub-event-record", "hub-event-message", ...F039_KINDS];
  // DEC-F031-PACK-01: an earlier item keeps the run number it had before F-030; F-030's items are numbered on their own from 30001.
  const isBriefingItem = (item: PackItem) => /^PACK-[A-Z]+-3\d{4}$/.test(item.itemId) || item.itemId.startsWith("BRF-");
  let earlierRuns = 0;
  let briefingRuns = 30000;
  const itemRecords = items.map((item) => {
    const run = `WRITE-RUN-${String((isBriefingItem(item) ? briefingRuns++ : earlierRuns++) + 1).padStart(3, "0")}`;
    return structuredOnly.includes(item.kind) || isSaasEventItem(item)
      ? record(item.itemId, run, `Structured fields for ${item.itemId}; no written text`, "none; structured fields only", "none; fields set by the generator")
      : record(item.itemId, run, `Approved synthetic storyline plan for ${item.itemId}; public facts only`, item.hubRecord ? hubRecordText(item) : String(item.realInterfaceForm.body ?? ""));
  });
  const fileRecords = STATIC_CONTENT_FILES.map((path, index) => record(path, `WRITE-RUN-STATIC-${String(index + 1).padStart(3, "0")}`, `F-048 static content file ${path}; invented names and procedural text only`, "static content file; see the file"));
  return [...itemRecords, ...fileRecords];
}

export interface OutputPlaces {
  outputPath: string;
  seedsPath: string;
  answerKeyPath: string;
  /** F-004: the directory generation log. */
  directoryLogPath: string;
  /** F-008: the test inputs of the monitoring and privileged access mocks, which have no seed. */
  inputsPath: string;
  /** F-009 (T048): where the engine scenario files of FR-019 go. */
  scenariosPath: string;
}

/** Where outputs go. The committed build (test list, `data/synthetic/generated`) writes seeds and the answer key to their usual folders; any other build keeps everything under its output folder. */
export function outputPlaces(outputPath: string): OutputPlaces {
  const isCommittedBuild = resolve(outputPath) === resolve("data/synthetic/generated");
  return isCommittedBuild
    ? { outputPath, seedsPath: "data/synthetic/seeds", answerKeyPath: "data/synthetic/answer-key", directoryLogPath: "data/synthetic/directory/generation-log.json", inputsPath: "data/synthetic/inputs", scenariosPath: SCENARIO_FOLDER }
    : { outputPath, seedsPath: join(outputPath, "seeds"), answerKeyPath: join(outputPath, "answer-key"), directoryLogPath: join(outputPath, "directory", "generation-log.json"), inputsPath: join(outputPath, "inputs"), scenariosPath: join(outputPath, "scenarios") };
}

/** Writes a built pack. Called only after every check has passed. */
export function writeLocalPack(built: BuiltPack, places: OutputPlaces): void {
  const file = (path: string, value: unknown) => writeFileSync(path, `${canonicalJson(value)}\n`, "utf8");
  for (const folder of [places.outputPath, places.seedsPath, places.answerKeyPath, places.inputsPath, dirname(places.directoryLogPath)]) mkdirSync(folder, { recursive: true });
  for (const name of readdirSync(places.seedsPath)) if (name.endsWith(".json")) rmSync(join(places.seedsPath, name));
  // F-014 (FR-031, SYN-KEY-01): the register answer key is written before the items it describes (the pack and seeds),
  // and the log says so; the log holds order and hashes only, so two builds stay byte-identical.
  file(join(places.answerKeyPath, "register-answer-key.json"), built.register.answerKey);
  file(join(places.outputPath, "register-generation-log.json"), built.register.generationLog);
  // F-016 (FR-032, SYN-KEY-01): the interaction answer key, before the items it describes, and its log.
  file(join(places.answerKeyPath, "interaction-answer-key.json"), built.interaction.answerKey);
  file(join(places.outputPath, "interaction-generation-log.json"), built.interaction.generationLog);
  // F-039 (FR-032, SYN-KEY-04): the Dynamics 365, Power App and portal answer key. Never loaded by the hub or a mock.
  file(join(places.answerKeyPath, "f039-answer-key.json"), built.f039.answerKey);
  file(join(places.answerKeyPath, "risk-answer-key.json"), built.risks.answerKey);
  file(join(places.outputPath, "risk-generation-log.json"), built.risks.generationLog);
  // F-022 (FR-029, SYN-KEY-01): the issues and positions answer key, before the items it describes, its log and the wording review record.
  file(join(places.answerKeyPath, "message-library-answer-key.json"), built.messageLibrary.answerKey);
  file(join(places.outputPath, "message-library-generation-log.json"), built.messageLibrary.generationLog);
  file(join(places.answerKeyPath, "message-library-review.json"), built.messageLibrary.review);
  // F-025 (FR-026, SYN-KEY-01): the relationship answer key, before the items it describes, and its log.
  file(join(places.answerKeyPath, "relationship-answer-key.json"), built.relationships.answerKey);
  file(join(places.outputPath, "relationship-generation-log.json"), built.relationships.generationLog);
  // F-027 (FR-045, SYN-KEY-01): the reports answer key, test material only.
  file(join(places.answerKeyPath, "reports-answer-key.json"), built.reports.answerKey);
  // F-032 (FR-033): the Teams seed's counts and what it leaves out; the seed's own file has no room for them.
  file(join(places.outputPath, "teams-generation-log.json"), built.teams.generationLog);
  file(join(places.answerKeyPath, "teams-answer-key.json"), built.teams.answerKey);
  // F-033 (FR-054): the migration answer key, before the notes pages and workbooks it describes, its log, and the files
  // (ARIA CSV files and the transcript) that are never pack items or seed records (NFR-DAT-07).
  file(join(places.answerKeyPath, "migration-answer-key.json"), built.migration.answerKey);
  file(join(places.outputPath, "migration-generation-log.json"), built.migration.generationLog);
  mkdirSync(join(places.outputPath, "migration"), { recursive: true });
  for (const migrationFile of built.migration.files) writeFileSync(join(places.outputPath, "migration", migrationFile.name), migrationFile.text, "utf8");
  // F-035 (FR-030, SYN-KEY-01): the activity answer key, before the items it describes, and its log. Test material only.
  file(join(places.answerKeyPath, "activity-answer-key.json"), built.activity.answerKey);
  file(join(places.outputPath, "activity-generation-log.json"), built.activity.generationLog);
  // F-030 (FR-027, SYN-KEY-01): the briefing answer key, before the items it describes, and its log. Test material only.
  file(join(places.answerKeyPath, "briefing-answer-key.json"), built.briefing.answerKey);
  file(join(places.outputPath, "briefing-generation-log.json"), built.briefing.generationLog);
  // F-018 (FR-036): the capture answer key, before the items it describes, and its log.
  file(join(places.answerKeyPath, "capture-answer-key.json"), built.capture.answerKey);
  file(join(places.outputPath, "capture-generation-log.json"), built.capture.generationLog);
  // F-020 (FR-034, SYN-KEY-01): the AI capture answer key, before the items it describes, its log, and the sandbox prompts.
  file(join(places.answerKeyPath, "ai-capture-answer-key.json"), built.aiCapture.answerKey);
  file(join(places.outputPath, "ai-capture-generation-log.json"), built.aiCapture.generationLog);
  file(join(places.answerKeyPath, "ai-capture-prompts.json"), built.aiCapture.prompts);
  // F-021 (FR-033, SYN-KEY-01): the commitment answer key, before the commitment items, and its log.
  file(join(places.answerKeyPath, "commitment-answer-key.json"), built.commitments.answerKey);
  file(join(places.outputPath, "commitment-generation-log.json"), built.commitments.generationLog);
  // F-026 (FR-019, SYN-KEY-01): the accountability answer key, before the accountability items, and its log.
  file(join(places.answerKeyPath, "accountability-answer-key.json"), built.accountability.answerKey);
  file(join(places.outputPath, "accountability-generation-log.json"), built.accountability.generationLog);
  // F-024 (FR-028, SYN-KEY-01): the document answer key, before the document items, its log, and the files a test uploads.
  file(join(places.answerKeyPath, "document-answer-key.json"), built.documents.answerKey);
  file(join(places.outputPath, "document-generation-log.json"), built.documents.generationLog);
  // F-015 (FR-019, SYN-KEY-01): the role lens answer key, before the role lens items, and its log.
  // F-031 (FR-026, SYN-KEY-01): the data quality answer key, before the items it describes, its log, and the layout's cases. Test material only.
  file(join(places.answerKeyPath, "data-quality-answer-key.json"), built.dataQuality.answerKey);
  file(join(places.outputPath, "data-quality-generation-log.json"), built.dataQuality.generationLog);
  file(join(places.outputPath, "data-quality-layout.json"), built.dataQuality.layout);
  file(join(places.answerKeyPath, "role-lens-answer-key.json"), built.roleLens.answerKey);
  // F-042 (FR-029, SYN-KEY-04): the export expectations, test material only, beside the other answer keys.
  file(join(places.answerKeyPath, "export-expectations.json"), built.exportExpectations);
  file(join(places.outputPath, "role-lens-generation-log.json"), built.roleLens.generationLog);
  const uploadsFolder = join(places.outputPath, "uploads");
  rmSync(uploadsFolder, { recursive: true, force: true });
  mkdirSync(uploadsFolder, { recursive: true });
  for (const upload of built.documents.uploads) writeFileSync(join(uploadsFolder, upload.name), upload.bytes);
  // F-034 (FR-034, SYN-KEY-01): the administration answer key, before the administration items, and its log.
  file(join(places.answerKeyPath, "admin-answer-key.json"), built.admin.answerKey);
  file(join(places.outputPath, "admin-generation-log.json"), built.admin.generationLog);
  // T021's input: the records seed as an existing environment holds it before the F-034 migration. Test material only; it
  // sits beside the pack, not in `seeds/`, so no mock loads it.
  file(join(places.outputPath, "pre-migration-sys-006.json"), built.admin.preMigrationRecordsSeed);
  // F-050 (FR-051, FR-052, SYN-KEY-01): the design-system answer key, again before the items; then its log and the sample.
  file(join(places.answerKeyPath, "design-system-answer-key.json"), built.designSystem.answerKey);
  file(join(places.outputPath, "design-system-generation-log.json"), built.designSystem.generationLog);
  file(join(places.outputPath, "style-guide-sample.json"), built.designSystem.sample);
  // F-051 (FR-030, FR-031): test material and the style guide's theme sample; neither is loaded into the hub or a mock.
  file(join(places.outputPath, "families-answer-key.json"), built.families.answerKey);
  file(join(places.outputPath, "theme-sample.json"), built.families.sample);
  file(join(places.outputPath, "families-generation-log.json"), built.families.generationLog);
  // F-037 (FR-026, SYN-KEY-01): the public-sources answer key, before the items it describes, and its log.
  file(join(places.answerKeyPath, "public-sources-answer-key.json"), built.publicSources.answerKey);
  file(join(places.outputPath, "public-sources-generation-log.json"), built.publicSources.generationLog);
  // F-045 (FR-018, SYN-KEY-01): the policy watch answer key, before the items it describes, and its log. Tests read the key; the hub and the mocks never do.
  file(join(places.answerKeyPath, "policy-watch-answer-key.json"), built.policyWatch.answerKey);
  file(join(places.outputPath, "policy-watch-generation-log.json"), built.policyWatch.generationLog);
  file(join(places.outputPath, "pack.json"), built.pack);
  file(join(places.outputPath, "plants.json"), built.plants);
  writeFileSync(join(places.outputPath, "name-screen-report.md"), built.report, "utf8");
  file(join(places.outputPath, "canonical-hashes.json"), {
    packHash: hashCanonicalJson(built.pack),
    itemHashes: built.pack.items.map((item) => ({ itemId: item.itemId, hash: hashCanonicalJson(item) })),
  });
  for (const seed of built.seeds) file(join(places.seedsPath, `${seed.seedName}.json`), seed);
  // F-032: the Teams notifications, beside the pack and not in the seeds folder (teams-items.ts says why).
  file(join(places.outputPath, TEAMS_NOTIFICATIONS_FILE), built.teams.notificationSeed);
  // F-009: the access-change answer key, then the change records it was written before (SYN-KEY-04).
  writeDirectoryChangeFiles(built.directoryChanges, places, file);
  // F-009 (T048): the engine scenario files that play those records and the elevations.
  mkdirSync(places.scenariosPath, { recursive: true });
  writeChangeScenarioFiles(built.changeScenarios, (path, text) => writeFileSync(path, text, "utf8"), places.scenariosPath);
  file(join(places.answerKeyPath, "answer-key.json"), built.answerKey);
  file(join(places.answerKeyPath, "question-set.json"), built.questionSet);
  file(join(places.answerKeyPath, "assistant-answer-key.json"), built.assistantAnswerKey);
  // F-029: the class cases sit beside the pack, not in `seeds/`, so no mock loads them; only tests read them.
  file(join(places.outputPath, "con18-class-cases.json"), built.con18ClassCases);
  file(join(places.answerKeyPath, "writing-audit.json"), built.writingAudit);
  // The F-043 simulation files sit beside the pack; the `sim-` seeds are loaded from here (FR-032).
  const simulationFolder = join(places.outputPath, "simulation");
  mkdirSync(simulationFolder, { recursive: true });
  file(join(simulationFolder, "simulation-cast.json"), built.simulation.cast);
  file(join(simulationFolder, "sim-test-only-target.json"), built.simulation.testOnlyTarget);
  file(join(places.answerKeyPath, "identity-answer-key.json"), built.directory.answerKey);
  file(join(places.answerKeyPath, "shell-answer-key.json"), built.shellAnswerKey);
  file(places.directoryLogPath, built.directory.log);
  // F-006: the seeded hub users and the alias table, which the loader (seeded-users.ts) and the mocks read (T031).
  file(join(places.outputPath, "seeded-hub-users.json"), built.access.seededHubUsersFile);
  file(join(places.outputPath, "seeded-user-aliases.json"), built.access.aliases);
  // The access answer key is a file of its own, so the F-003 answer key keeps its array shape (T033).
  file(join(places.answerKeyPath, "access-answer-key.json"), built.access.answerKey);
  // F-013: the framework answer key, test material only (FR-040, FR-042).
  file(join(places.answerKeyPath, "framework-answer-key.json"), built.framework.answerKey);
  // F-008: the SYS-011 and SYS-012 test inputs, the pack-additions file and the fault fixtures (FR-034, FR-036, FR-037).
  for (const addition of packAdditionFiles(built.additions, places)) file(addition.path, addition.value);
}

/** Builds and writes a pack: the F-003 entry point, kept. */
export function generatePack(options: BuildOptions & { outputPath: string }): SyntheticDataPack {
  const places = outputPlaces(options.outputPath);
  // The log is read from where this build will write it, so a repeat build adds no entry (F-004, FR-033).
  const built = buildLocalPack({ ...options, directory: { logPath: places.directoryLogPath, ...options.directory } });
  writeLocalPack(built, places);
  return built.pack;
}

export interface CommandIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

const KNOWN_ARGUMENTS = ["--fixed-seed", "--config", "--output", "--office-holder-list", "--list-date", "--max-list-age-days"];

/** Reads `--name value` pairs. Returns the name of the first argument that is not known or has no value. */
function parseArguments(argv: readonly string[]): { values: Map<string, string>; badArgument: string | null } {
  const values = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 2) {
    const name = argv[index];
    if (!KNOWN_ARGUMENTS.includes(name) || argv[index + 1] === undefined) return { values, badArgument: name };
    values.set(name, argv[index + 1]);
  }
  return { values, badArgument: null };
}

/** The command line: one reason code on standard error for a refusal, never a message or a name (contracts/generator-cli.md section 1). */
export function runGenerateCommand(argv: readonly string[], io: CommandIo, env: NodeJS.ProcessEnv = process.env): number {
  const { values, badArgument } = parseArguments(argv);
  if (badArgument !== null) return refuse(io, 2, `usage ${badArgument}`);
  const fixedSeed = values.get("--fixed-seed");
  const configPath = values.get("--config");
  const outputPath = values.get("--output");
  if (!fixedSeed || fixedSeed.length > 64) return refuse(io, 2, "usage --fixed-seed");
  if (!configPath) return refuse(io, 2, "usage --config");
  if (!outputPath) return refuse(io, 2, "usage --output");
  const listPath = values.get("--office-holder-list");
  if (listPath === undefined && (values.has("--list-date") || values.has("--max-list-age-days"))) {
    return refuse(io, 2, values.has("--max-list-age-days") ? "usage --max-list-age-days" : "usage --list-date");
  }
  const maxAge = values.get("--max-list-age-days");
  if (maxAge !== undefined && !(/^[0-9]+$/.test(maxAge) && Number(maxAge) >= 1 && Number(maxAge) <= 3650)) return refuse(io, 2, "usage --max-list-age-days");

  try {
    const suppliedList = listPath === undefined ? undefined : readSuppliedList(listPath, outputPath, env, values, io);
    const places = outputPlaces(outputPath);
    const built = buildLocalPack({ fixedSeed, configPath, suppliedList, directory: { logPath: places.directoryLogPath } });
    writeLocalPack(built, places);
    const people = built.pack.syntheticPersons;
    const count = (kind: string) => people.filter((person) => person.personKind === kind).length;
    const interactions = built.pack.items.filter((item) => item.kind === "interaction").length;
    io.stdout(`Generated ${built.pack.packId} ${built.pack.packVersion}: ${count("government")} government people, ${count("evoenergy")} Evoenergy accounts, ${interactions} interactions; list: ${built.pack.screening.listKind}; not cleared for a client showcase\n`);
    writePayloadFreeAudit(io, "generate-pack", built.pack.items.length, "success");
    return 0;
  } catch (error) {
    writePayloadFreeAudit(io, "generate-pack", 0, "failure");
    // Only fixed codes are printed; an error's own message or stack could quote the list.
    const code = error instanceof PackCheckError || error instanceof NameScreeningError || error instanceof OfficeHolderListError
      || error instanceof DirectoryStopped || error instanceof DirectoryChangesStopped ? error.message : "unexpected-error";
    return refuse(io, 1, code);
  }
}

/** The supplied-list guards and the list date, in the order of the contract. Warns on a list older than the allowed age. */
function readSuppliedList(listPath: string, outputPath: string, env: NodeJS.ProcessEnv, values: Map<string, string>, io: CommandIo): SuppliedList {
  const read = readSuppliedListFile({ listPath, outputPath, env });
  const maxAge = values.has("--max-list-age-days") ? Number(values.get("--max-list-age-days")) : DEFAULT_MAX_LIST_AGE_DAYS;
  const { listDate, warning } = checkListDate(values.get("--list-date"), maxAge);
  if (warning) io.stderr(`${warning}\n`);
  return { entries: read.entries, entriesWithNoOrganisation: read.entriesWithNoOrganisation, listDate, listIdentifier: read.listIdentifier };
}

function refuse(io: CommandIo, exitCode: number, code: string): number {
  io.stderr(`${code}\n`);
  return exitCode;
}

if (process.argv[1]?.endsWith("generate-pack.ts")) {
  process.exitCode = runGenerateCommand(process.argv.slice(2), {
    stdout: (text) => process.stdout.write(text),
    stderr: (text) => process.stderr.write(text),
  });
}

// F-008 (FR-033 to FR-037). The audit events and document labels are pack items routed to SYS-010 (decision 7 of
// convergence feedback 1), so the additions are read off the pack, not built a second time beside it.
/**
 * Builds everything F-008 adds to the pack from the pack's own items and fixed values only (FR-037).
 * It reads no clock and no random value, so the same pack always gives the same additions (NFR-005).
 */
export function createPackAdditions(
  pack: Pick<SyntheticDataPack, "packId" | "packVersion" | "fixedSeed" | "items">,
): PackAdditions {
  const staffAccounts = staffAccountsOfPackItems(pack.items);
  // Ordinary events and labels only: the CON-12 access plant is a pack item of its own (plants.json lists it).
  const auditEventItems = pack.items.filter((item) => item.kind === "audit-event" && item.plant === undefined).map(toAuditEventItem);
  const documentLabelItems = pack.items.filter((item) => item.kind === "document-labels").map(toDocumentLabelItem);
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
    answerKeyEntries: [
      ...createSys010AnswerKeyEntries(pack.items),
      ...createInputAnswerKeyEntries(securityEventInputs, elevationScenarioInputs),
    ],
  };
}

/** The files the additions are written to: the pack side, the two mock inputs and the fault fixtures. */
export function packAdditionFiles(additions: PackAdditions, places: OutputPlaces): Array<{ path: string; value: unknown }> {
  const { packId, packVersion } = additions;
  const marker = "SIMULATED DATA";
  return [
    {
      path: join(places.outputPath, "pack-additions.json"),
      value: { packId, packVersion, staffAccounts: additions.staffAccounts, auditEventItems: additions.auditEventItems, documentLabelItems: additions.documentLabelItems },
    },
    {
      path: join(places.inputsPath, "sys-011-events.json"),
      value: { marker, packId, packVersion, securityEventInputs: additions.securityEventInputs },
    },
    {
      path: join(places.inputsPath, "sys-012-requests.json"),
      value: { marker, packId, packVersion, groupSetup: createGroupSetup(additions.staffAccounts), elevationScenarioInputs: additions.elevationScenarioInputs },
    },
    { path: join(places.answerKeyPath, "faults.json"), value: additions.faultFixtures },
  ];
}


// F-016 T010 (TS-29, TS-30, TS-31): reads the generated pack 2.8.0, its records seed, the interaction plan and the
// interaction answer key, and answers the questions the pack tests ask of them. Test-only: nothing here is loaded by
// the hub or a mock. The register helpers (F-014) are reused for the seed, the tree and "who may see a row".
import { existsSync, readFileSync } from "node:fs";
import { seedViewOf } from "../../data/synthetic/interaction-answer-key";
import { PATHS as REGISTER_PATHS, readJsonIfThere, recordsSeed, rowsOf, type Row } from "./register-pack";

export { maySee, organisationTree, recordsOf, recordsSeed, rowsOf, scopeOf, sensitivityOf, hubUsers, readJsonIfThere, type Row, type SeedRecord } from "./register-pack";

export { PACK_VERSION } from "../helpers/pack-version";

export const PATHS = {
  ...REGISTER_PATHS,
  interactionPlan: "data/synthetic/config/interaction-plan.json",
  interactionKey: "data/synthetic/answer-key/interaction-answer-key.json",
  interactionKeySchema: "specs/016-interaction-history/contracts/interaction-answer-key.schema.json",
  interactionLog: "data/synthetic/generated/interaction-generation-log.json",
  mailSeed: "data/synthetic/seeds/sys-002.json",
  calendarSeed: "data/synthetic/seeds/sys-021.json",
  documentsSeed: "data/synthetic/seeds/sys-004.json",
} as const;

/** The answer key's own reading of the records seed, for a test that asks about any seeded user (never product code). */
export function keySeedView(nowMilliseconds: number) {
  // Every row of the records seed has a scope and a level; the shared test type leaves them optional.
  return seedViewOf(recordsSeed()!.records as unknown as Parameters<typeof seedViewOf>[0], nowMilliseconds);
}

/** The records seed of pack 2.7.0,from the last commit before F-016 changed any seed (read once by the tests). */
export const PACK_2_7_0_COMMIT = "b71fa2e";

/** The day T of the pack (calendarAnchorT), as the first millisecond of that day in UTC. */
export function dayT(): number {
  const config = JSON.parse(readFileSync(REGISTER_PATHS.packConfig, "utf8")) as { calendarAnchorT: string };
  return Date.parse(`${config.calendarAnchorT}T00:00:00Z`);
}

export interface PlanType { code: string; name: string; internalOnly: boolean; active: boolean }
export interface PlanTopic { key: string; name: string; active: boolean }
export interface PlanCase { caseId: string; frItem: number; kind: string; testUsers: string[] }
export interface InteractionPlan {
  now: { dayOffset: number; time: string };
  types: PlanType[];
  topics: PlanTopic[];
  interactions: Array<Record<string, unknown>>;
  cases: PlanCase[];
  [field: string]: unknown;
}

export const interactionPlan = () => readJsonIfThere<InteractionPlan>(PATHS.interactionPlan);

/** The interaction rows of the records seed (fault fixtures left out). */
export const interactionRows = (): Row[] => rowsOf("srih_interactions");
/**
 * The link rows of the interaction history. A link to a risk (F-023) or to one of F-021's new commitments is not part of
 * it; those features' pack tests check them. The commitments of earlier features have no links.
 */
export const linkRows = (): Row[] => {
  // Worked out once: a test asks for the links of every interaction in turn, and the seed does not change while it runs.
  // F-026 adds issues with their own links, so an issue id is another artefact too.
  otherArtefactIds ??= new Set([...rowsOf("srih_risks").map((risk) => risk.srih_riskid), ...rowsOf("srih_issues").map((issue) => issue.srih_issueid),...rowsOf("srih_commitments").map((commitment) => commitment.srih_commitmentid)]);
  return rowsOf("srih_links").filter((link) => !otherArtefactIds!.has(link._srih_artefact_value));
};
let otherArtefactIds: Set<unknown> | undefined;

/** The types the seeded setting `interaction.types` holds. */
export function seededTypes(): PlanType[] {
  const row = rowsOf("srih_settings").find((candidate) => candidate.srih_key === "interaction.types");
  return row ? (JSON.parse(String(row.srih_value)) as PlanType[]) : [];
}

export const idOfInteraction = (row: Row) => String(row.srih_interactionid);
export const textOf = (row: Row, column: string) => (typeof row[column] === "string" ? String(row[column]) : "");

/** The ids of the records of the mail, calendar and documents seeds, as a user opens them (`id`, `driveId/itemId`). */
export function sourceIds(): { mail: Set<string>; calendar: Set<string>; documents: Set<string> } {
  const read = (path: string) => (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) as { records: Array<Record<string, unknown> & { realInterfaceForm: Row }> } : { records: [] });
  return {
    mail: new Set(read(PATHS.mailSeed).records.map((record) => String(record.realInterfaceForm.id))),
    calendar: new Set(read(PATHS.calendarSeed).records.map((record) => String(record.realInterfaceForm.id))),
    documents: new Set(read(PATHS.documentsSeed).records.filter((record) => typeof record.driveId === "string").map((record) => `${String(record.driveId)}/${String(record.graphItemId)}`)),
  };
}

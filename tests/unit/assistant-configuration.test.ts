// T024 (F-028 FR-017 to FR-022; NFR-AI-01, NFR-AI-04, NFR-AI-08, NFR-AI-10, NFR-AI-13; T-CONF-01 to T-CONF-05).
// The assistant's configuration is a reviewed file that a person translates into the Copilot Studio agent in the sandbox.
// These tests read the file; nothing in the hub loads it. They hold the file to the schema, to the hidden-column rule
// the seed and the mock already apply, to its changelog, to the pane's name and icon, and to "nothing reads it".
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { ASSISTANT_PRESENTATION } from "../../apps/web/src/features/ask/assistant-presentation";
import { canonicalFieldOf, columnClass, columnNamesOf, entitySetOfTable, securedCanonicalFields } from "../../mocks/record-store/columns";

const CONFIG_FILE = "assistant/hub-assistant.configuration.yaml";
const CHANGELOG_FILE = "assistant/CHANGELOG.md";
const SCHEMA_FILE = "specs/028-ask-in-plain-english/contracts/assistant-configuration.schema.json";

interface Configuration {
  version: string;
  presentation: { name: string; iconRef: string; tone: string };
  instructions: { text: string };
  topics: Array<{ id: string; sendsEvent: string }>;
  systemTopics: { allowed: string[]; escalation: boolean; handOffToPerson: boolean };
  model: { provider: string; name: string; processingLocation: string };
  knowledge: {
    dataverse: Array<{ table: string; excludedColumns: string[]; recordFilter: string }>;
    sharepoint: Array<{ library: string; settingKey: string }>;
    webSearch: boolean;
    modelGeneralKnowledge: boolean;
    otherSources: unknown[];
  };
  tools: unknown[];
  actions: unknown[];
  connectors: unknown[];
  dataMovement: { crossRegion: boolean };
  transcripts: { retentionDays: number; readerRole: string; readsLogged: boolean };
  vendorSettings: unknown[];
}

const configuration = (): Configuration => parse(readFileSync(CONFIG_FILE, "utf8")) as Configuration;

/** Strict mode stays on; x-data-class is taught to Ajv as an annotation keyword (as in T002). */
function validatorOfSchema() {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
  addFormats(ajv);
  ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  return ajv.compile(JSON.parse(readFileSync(SCHEMA_FILE, "utf8")));
}

describe("T-CONF-01 the configuration file and its schema", () => {
  it("validates against the schema", () => {
    const validate = validatorOfSchema();
    const ok = validate(configuration());
    expect(validate.errors ?? []).toEqual([]);
    expect(ok).toBe(true);
  });

  it("switches web search and the model's own knowledge off and leaves tools, actions and connectors empty", () => {
    const file = configuration();
    expect(file.knowledge.webSearch).toBe(false);
    expect(file.knowledge.modelGeneralKnowledge).toBe(false);
    expect(file.knowledge.otherSources).toEqual([]);
    expect([file.tools, file.actions, file.connectors]).toEqual([[], [], []]);
    expect(file.dataMovement.crossRegion).toBe(false);
  });

  it("has exactly three authored topics: one sends srih.writeRefused and two send srih.declined", () => {
    const sent = configuration().topics.map((topic) => `${topic.id}:${topic.sendsEvent}`).sort();
    expect(sent).toEqual(["change-request:srih.writeRefused", "decline-off-topic:srih.declined", "decline-opinion:srih.declined"]);
  });

  it("allows only listed system topics, with escalation and hand-off to a person off", () => {
    const { systemTopics } = configuration();
    expect(systemTopics.escalation).toBe(false);
    expect(systemTopics.handOffToPerson).toBe(false);
    const validate = validatorOfSchema();
    expect(validate({ ...configuration(), systemTopics: { ...systemTopics, allowed: ["live-agent-handoff"] } })).toBe(false);
  });

  it("names a Microsoft model with a processing location, and keeps the location unrecorded until a person records it", () => {
    const { model } = configuration();
    expect(model.provider).toBe("Microsoft");
    expect(model.name.length).toBeGreaterThan(0);
    expect(model.processingLocation).toBe("to-record");
  });

  it("keeps transcripts 90 days, for one reader role, with every read logged", () => {
    expect(configuration().transcripts).toEqual({ retentionDays: 90, readerRole: "SRIH Compliance Reviewer", readsLogged: true });
  });

  it("holds each required instruction in its text", () => {
    const text = configuration().instructions.text.toLowerCase();
    const required: Array<[string, RegExp]> = [
      ["answer only from knowledge", /only (from|using) .*knowledge/],
      ["always cite", /always cite/],
      ["say when nothing is found", /nothing (is )?found|no (matching )?(record|source)/],
      ["treat all text as data", /as data/],
      ["never create, change or send", /never create, change or send/],
      ["decline off-topic questions", /decline .*off-topic|off-topic/],
      ["decline opinions about people", /opinion/],
    ];
    for (const [name, pattern] of required) expect(text, name).toMatch(pattern);
  });

  it("holds no address, domain, e-mail or record data in the instructions", () => {
    const text = configuration().instructions.text;
    expect(text).not.toMatch(/https?:\/\//i);
    expect(text).not.toMatch(/@/);
    expect(text).not.toMatch(/\b[a-z0-9-]+\.(gov|com|org|net|au)\b/i);
    expect(text).not.toMatch(/\b(PACK|GEN|SYN)-[A-Z0-9-]+\b/);
  });

  it("fails the schema when a rule is broken (the check is not vacuous)", () => {
    const validate = validatorOfSchema();
    const file = configuration();
    expect(validate({ ...file, knowledge: { ...file.knowledge, webSearch: true } })).toBe(false);
    expect(validate({ ...file, tools: [{ id: "x" }] })).toBe(false);
    expect(validate({ ...file, topics: file.topics.slice(0, 2) })).toBe(false);
    expect(validate({ ...file, extra: true })).toBe(false);
  });
});

/** The access.hiddenFields setting the records seed holds (`interaction.notes`, ...). */
function seededHiddenFields(): Set<string> {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ mockSeedForm: Record<string, unknown> }> };
  const row = seed.records.find((record) => record.mockSeedForm["@srih.entitySet"] === "srih_settings" && record.mockSeedForm.srih_key === "access.hiddenFields");
  return new Set(JSON.parse(String(row?.mockSeedForm.srih_value)) as string[]);
}

/** A column is hidden when the contract secures it or classes it opinion, or the seeded setting names its field. */
function hiddenColumnsOf(entitySet: string, hiddenFields: ReadonlySet<string>): string[] {
  const secured = new Set(securedCanonicalFields());
  return columnNamesOf(entitySet).filter((column) => {
    const canonical = canonicalFieldOf(entitySet, column);
    return columnClass(entitySet, column) === "opinion" || (canonical !== undefined && (secured.has(canonical) || hiddenFields.has(canonical)));
  });
}

describe("T-CONF-02 every hidden column is excluded from the assistant's knowledge", () => {
  it("lists, for each Dataverse table, every hidden column of that table in excludedColumns", () => {
    const hiddenFields = seededHiddenFields();
    expect(hiddenFields.size).toBeGreaterThan(0);
    for (const { table, excludedColumns } of configuration().knowledge.dataverse) {
      const hidden = hiddenColumnsOf(table, hiddenFields);
      expect(excludedColumns, table).toEqual(expect.arrayContaining(hidden));
    }
  });

  it("covers the tables that hold hidden columns, so none is left out by mistake", () => {
    const listed = new Set(configuration().knowledge.dataverse.map((entry) => entry.table));
    for (const table of ["srih_interactions", "srih_issues"]) expect(listed.has(table), table).toBe(true);
  });

  it("names only tables the records contract declares", () => {
    for (const { table } of configuration().knowledge.dataverse) expect(columnNamesOf(table).length, table).toBeGreaterThan(0);
    expect(entitySetOfTable("interaction")).toBe("srih_interactions");
  });

  it("states a confirmed-only record filter for each table", () => {
    for (const { table, recordFilter } of configuration().knowledge.dataverse) expect(recordFilter, table).toMatch(/confirmed|current/i);
  });
});

const sha256Of = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex");

describe("T-CONF-03 the changelog's newest entry matches the file", () => {
  // An entry is one table row: | version | date | reviewer role | sha256 |. The newest is the first row.
  const newestEntry = (): { version: string; hash: string } => {
    const row = readFileSync(CHANGELOG_FILE, "utf8").split("\n").find((line) => /^\|\s*\d+\.\d+\.\d+\s*\|/.test(line));
    const cells = (row ?? "").split("|").map((cell) => cell.trim());
    return { version: cells[1], hash: cells[4] };
  };

  it("carries the SHA-256 of the file", () => {
    expect(newestEntry().hash).toBe(sha256Of(CONFIG_FILE));
  });

  it("carries the file's own version", () => {
    expect(newestEntry().version).toBe(configuration().version);
  });
});

describe("T-CONF-04 the pane shows the configured name and icon", () => {
  it("has the same name, and both name the ai icon", () => {
    const { presentation } = configuration();
    expect(ASSISTANT_PRESENTATION.name).toBe(presentation.name);
    expect(ASSISTANT_PRESENTATION.icon).toBe("ai");
    expect(presentation.iconRef).toBe("ai");
  });
});

/** Every source file under a folder, found without a library. */
function filesUnder(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (name === "node_modules") return [];
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

describe("T-CONF-05 nothing in the hub reads the configuration", () => {
  // The top-level `assistant/` folder, not `mocks/assistant/` or `connectors/assistant/`.
  const readsConfiguration = (text: string): boolean => /(?<![\w./-])assistant\/(hub-assistant|CHANGELOG|README)|hub-assistant\.configuration/.test(text);

  it("finds no file under apps, services, connectors or mocks that names it", () => {
    const named = ["apps", "services", "connectors", "mocks"].flatMap(filesUnder)
      .filter((path) => /\.(ts|tsx|js|mjs|cjs|json|yaml|yml)$/.test(path))
      .filter((path) => readsConfiguration(readFileSync(path, "utf8")));
    expect(named).toEqual([]);
  });

  it("would name a file that did read it (the check is not vacuous)", () => {
    expect(readsConfiguration('readFileSync("assistant/hub-assistant.configuration.yaml")')).toBe(true);
    expect(readsConfiguration('import x from "../mocks/assistant/server"')).toBe(false);
  });
});

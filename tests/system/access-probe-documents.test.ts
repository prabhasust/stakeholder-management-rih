// F-024 T028 (TS-03; FR-022, FR-025, NFR-RF-01, SC-004, SIM-MCK-15): the access probe runs the five document door ids for
// each seeded user of the document plan who may not open some record or document, and no reply carries a hidden
// document's id or title (nor its bytes: `document-content` is the documents-interface door, run by the same command).
// Fully green at T091. Early warning, never evidence (NFR-INT-11).
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOORS, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { recordDoorFieldsOf } from "../../services/bff/src/records/record-door-fields";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentLayout, keyPages, keyTabs, titleOf, userOf } from "../support/document-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const RECORD_PROBE_DOORS = ["document-tab", "document-one", "document-history", "document-settings"] as const;
const MOST_TARGETS_PER_USER = 3;

/** The titles of every document the plan hangs from a record, so a hidden record's tab can be checked for them. */
function titlesUnder(recordId: string): string[] {
  return documentLayout().documents.filter((document) => document.parent.id === recordId).map((document) => document.title);
}

/**
 * Per persona, a few records and documents the answer key says the persona may not open (a 404 entry). A hidden record is
 * asked of the tab door with the titles of its documents as the phrases; a hidden document is asked of the page and
 * history doors with its id and title.
 */
function hiddenTargets(): Map<string, RecordDoorTarget[]> {
  const hidden = new Map<string, RecordDoorTarget[]>();
  const add = (persona: string, target: RecordDoorTarget) => {
    const list = hidden.get(persona) ?? [];
    if (list.length < MOST_TARGETS_PER_USER && !list.some((existing) => existing.id === target.id)) hidden.set(persona, [...list, target]);
  };
  for (const entry of keyTabs().filter((tab) => tab.expected.status === 404)) {
    const titles = titlesUnder(entry.record.recordId);
    if (titles.length === 0) continue;
    // The generic record doors are asked with the record kind's own name field, so they answer rather than refuse the field.
    const nameField = recordDoorFieldsOf(entry.record.table)?.nameField ?? "title";
    add(entry.persona, { table: entry.record.table, id: entry.record.recordId, phrases: [entry.record.recordId, ...titles], searchTerm: titles[0].slice(0, 40), nameField });
  }
  for (const entry of keyPages().filter((page) => page.expected.status === 404)) {
    const title = titleOf(entry.documentId);
    if (title === undefined) continue;
    // The generic record doors are asked for a person with the document's id, with a person's name field (a person has
    // no `title`). The page and history doors use the id and the title phrases.
    add(entry.persona, { table: "person", id: entry.documentId, phrases: [entry.documentId, title], searchTerm: title.slice(0, 40), nameField: "fullName" });
  }
  return hidden;
}

describe("TS-03 the access probe runs every document door (FR-022, FR-025)", () => {
  it("nfr_rf_01 no document door gives a hidden document's id, title or bytes to any test user", async () => {
    const base = JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as RecordDoorPlan;
    const users: RecordDoorPlan["users"] = [];
    for (const [persona, targets] of hiddenTargets()) users.push({ user: userOf(persona), token: await system.tokenFor(userOf(persona)), powerAppToken: await system.powerAppTokenFor(userOf(persona)), targets });
    // A count of 0 would mean the key hides nothing from anyone, and the run would prove nothing.
    expect(users.length).toBeGreaterThan(2);
    const planPath = join(mkdtempSync(join(tmpdir(), "srih-document-door-plan-")), "document-door-plan.json");
    writeFileSync(planPath, JSON.stringify({ ...base, users }), { mode: 0o600 });
    const lines: string[] = [];
    const assistantPlan = await system.writeAssistantDoorPlan();
    const code = await runProbeCli(["--profile", "test-only-target", "--record-doors", planPath, "--assistant-door", assistantPlan], { write: (line) => lines.push(line) }, {
      environment: system.simulation.environment,
    });
    const line = lines.join("\n");
    const recordReportPath = /recordReport=(\S+)/.exec(line)?.[1];
    const documentReportPath = /documentReport=(\S+)/.exec(line)?.[1];
    if (!recordReportPath || !documentReportPath) throw new Error(`The probe printed no record-door or document-door report: ${line}`);
    const records = JSON.parse(readFileSync(recordReportPath, "utf8")) as { result: string; attempts: Array<{ personaId: string; door: string; result: string }> };
    const documents = JSON.parse(readFileSync(documentReportPath, "utf8")) as { result: string; attempts: Array<{ personaId: string; door: string; result: string }> };

    expect(RECORD_DOORS).toEqual(expect.arrayContaining([...RECORD_PROBE_DOORS]));
    for (const door of RECORD_PROBE_DOORS) {
      for (const { user } of users) expect(records.attempts.some((attempt) => attempt.door === door && attempt.personaId === user), `${door} ${user}`).toBe(true);
    }
    expect(documents.attempts.some((attempt) => attempt.door === "document-content"), "document-content was asked").toBe(true);
    expect(records.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(documents.attempts.filter((attempt) => attempt.result === "reached")).toEqual([]);
    expect([records.result, documents.result]).toEqual(["pass", "pass"]);
    expect(code).toBe(0);
  }, 600_000);
});

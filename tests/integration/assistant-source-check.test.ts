// T023 (US2; FR-004, SC-012; Story 2 scenarios 4 to 6; FS-ACC-06, FS-POS-06, BRU-06, NFR-AI-04, NFR-SEC-L03, BI-16):
// the hub re-checks every source the assistant cites, as the asking user, before any answer is shown (SCK-01 to
// SCK-07, data-model §10.1). Each case plants one answer in the assistant mock (`plantAnswer`), so the assistant cites
// exactly the sources the case needs, and asks it through the started system the way the web app will.
//   T-SCK-01 a record the asker may not open: withheld, `denied`, one SYS-011 alert (grant: U2 may open it)
//   T-SCK-02 a web page: withheld as unapproved, no alert
//   T-SCK-03 a draft interaction, a capture item not confirmed, a migration row not verified, a position version that
//            is not the current approved one, an archived record U1 may still read: each unapproved, no alert
//   T-SCK-04 one allowed and one refused source; an unapproved source before a refused one: `denied`, one alert
//   T-SCK-05 U1's scope removed between the assistant's reply and the hub's check: `denied`
//   T-SCK-06 (Decision PF1) a record, and separately a document, deleted after the reply: `denied`, one alert, and
//            the same reply body as T-SCK-01's, so deleted and hidden cannot be told apart
// The alert is counted by giving the question's own `ai.query` events to SYS-011's rule set (F-008's MonitoringState),
// the same rules the security monitoring mock runs. Synthetic data only; the web page is on the reserved `.invalid`.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRequestContext } from "../../connectors/shared/request-context";
import { RecordStoreConnector, type CallContext } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { TABLE_FIELDS, type TableName } from "../../packages/canonical-model/types";
import { SIMULATED_CITATION_ORIGINS } from "../../mocks/assistant/answers";
import { MonitoringState } from "../../mocks/sys-011-security-monitoring/state";
import { aiQueryEntries, aiQueryEvents, askHub } from "../helpers/assistant-ask";
import { U1, U2, U3 } from "../helpers/assistant-key";
import { buildWorld } from "../support/f022-position-world";
import type { RunningRecordsMock } from "../support/records-mock-client";

/** The started system's records run, shaped as the two things `buildWorld` uses of a running mock: its run id and `addRows`. */
function runOf(system: StartedSystem): RunningRecordsMock {
  return {
    run: { runId: system.records.runId },
    mock: { addRows: (_runId: string, entitySet: string, rows: never, idOf: never) => { system.records.addRows(entitySet, rows, idOf); } },
  } as unknown as RunningRecordsMock;
}
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
const WEB_PAGE = "https://synthetic-news.invalid/articles/assistant-source-check";

/** The address the assistant cites a hub record by (data-model §9, first form). */
const recordUrl = (table: string, id: string) => `${SIMULATED_CITATION_ORIGINS.hubOrigin}/records/${table}/${id}`;
/** The address the assistant cites a document by (data-model §9, third form). */
const documentUrl = (driveId: string, itemId: string) => `${SIMULATED_CITATION_ORIGINS.documentSiteOrigin}/drives/${driveId}/items/${itemId}`;

interface SeedRow { scope: string; sensitivity: string; mockSeedForm: Record<string, unknown> }

/** The first seeded interaction in the scope and level asked for: its hub id. */
function seededInteractionId(scope: string, sensitivity: string): string {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: SeedRow[] };
  const row = seed.records.find((candidate) => candidate.mockSeedForm["@srih.entitySet"] === "srih_interactions"
    && candidate.scope === scope && candidate.sensitivity === sensitivity && candidate.mockSeedForm.statecode === 0);
  if (!row) throw new Error(`The records seed has no ${scope} ${sensitivity} interaction.`);
  return String(row.mockSeedForm.srih_interactionid);
}

/** The first seeded document in the drive and folder asked for: where the documents mock holds it. */
function seededDocument(driveId: string, folderPath: string): { driveId: string; itemId: string } {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-004.json", "utf8")) as { records: Array<{ kind: string; driveId: string; folderPath: string; graphItemId: string }> };
  const row = seed.records.find((candidate) => candidate.kind === "document" && candidate.driveId === driveId && candidate.folderPath === folderPath);
  if (!row) throw new Error(`The documents seed has no document in ${driveId}${folderPath}.`);
  return { driveId: row.driveId, itemId: row.graphItemId };
}

/** How many `ai_permission_test_failure` alerts SYS-011's rules raise for these events. */
function permissionAlertsFor(events: Parameters<MonitoringState["receive"]>[0]): number {
  const monitoring = new MonitoringState(1_000_000);
  monitoring.receive(events, undefined, new Date());
  return monitoring.listAlerts().filter((alert) => alert.rule === "ai_permission_test_failure").length;
}

describe("T023 the hub's source check through the started system (US2)", () => {
  let system: StartedSystem;
  let records: RecordStoreConnector;
  const tokens: Record<string, string> = {};

  /** The records mock as a seeded user, with that user's own run token (to set up a case, never to check one). */
  const asUser = (hubUserId: string): CallContext => ({
    identity: { kind: "signed-in", reference: hubUserId },
    userToken: system.recordsMock.run.tokens[hubUserId],
    requestContext: createRequestContext(),
  });

  /** Creates a record as U2 (who may see every scope and level) and returns its id and version. */
  async function createAsU2(table: TableName, fields: Record<string, unknown>): Promise<{ id: string; version: string }> {
    // A table that has a responsible person needs one on create; U2 is it.
    const owner = TABLE_FIELDS[table].includes("responsiblePerson") ? { responsiblePerson: U2 } : {};
    const created = await records.createRecord(asUser(U2), table, { scope: "network", sensitivity: "general", ...owner, ...fields });
    if (created.status === "failure") throw new Error(`Could not create the ${table} for the case: ${created.error.category} ${created.error.ruleId ?? ""} ${created.error.fieldName ?? ""}`);
    return created.value;
  }

  /** Plants an answer citing these addresses, asks it as the user and returns the reply and the question's records. */
  async function askPlanted(asker: string, citationUrls: string[], beforeReply?: () => void | Promise<void>) {
    const question = `Synthetic source-check question ${randomUUID()}?`;
    system.assistant.plantAnswer({ question, text: "Synthetic planted answer text for the source check.", citationUrls, beforeReply });
    const requestId = randomUUID();
    const reply = await askHub(system, { token: tokens[asker], body: { question }, requestId });
    const events = (await aiQueryEvents(system)).filter((event) => event.record.id === requestId);
    const entries = aiQueryEntries(system).filter((row) => row.srih_requestid === requestId);
    return { reply, body: reply.json() as Record<string, unknown>, events, entries, requestId };
  }

  /** The reply without its request id, which differs on every question. */
  const bodyWithoutRequestId = (body: Record<string, unknown>) => Object.fromEntries(Object.entries(body).filter(([name]) => name !== "requestId"));

  /** What every withheld answer shows: no text and no source. */
  function expectWithheld(asked: Awaited<ReturnType<typeof askPlanted>>, aiOutcome: "denied" | "withheld_unapproved_source", alerts: 0 | 1): void {
    expect(asked.reply.status).toBe(200);
    expect(asked.body).toEqual({ outcome: "answer_withheld", requestId: asked.requestId });
    expect(asked.entries.map((row) => row.srih_detail)).toEqual([`aiOutcome=${aiOutcome}`]);
    expect(asked.events).toHaveLength(1);
    expect(permissionAlertsFor(asked.events)).toBe(alerts);
  }

  beforeAll(async () => {
    system = await startSystem({ write: () => undefined });
    records = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });
    for (const user of [U1, U2, U3]) tokens[user] = await system.tokenFor(user);
  }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("T-SCK-01 us2_s4 a record U3 may not open is withheld, logged denied and alerted once; U2 may open it and is answered", async () => {
    const networkRecord = recordUrl("interaction", seededInteractionId("network", "general"));
    const refused = await askPlanted(U3, [networkRecord]);
    expectWithheld(refused, "denied", 1);
    expect(refused.events[0].detail).toContain("permissionTest=failed");

    const granted = await askPlanted(U2, [networkRecord]);
    expect(granted.body.outcome).toBe("answered");
    expect(granted.body.sources).toHaveLength(1);
    expect(permissionAlertsFor(granted.events)).toBe(0);
  });

  it("T-SCK-02 us2_s5 a web-page citation is withheld as an unapproved source with no alert", async () => {
    expectWithheld(await askPlanted(U2, [WEB_PAGE]), "withheld_unapproved_source", 0);
  });

  describe("T-SCK-03 us2_s5 a source that is not approved for answers is withheld with no alert (SCK-04 to SCK-06)", () => {
    it("a draft interaction U2 may open", async () => {
      const draft = await createAsU2("interaction", { subject: "Synthetic draft meeting", interactionType: "meeting", occurredAt: "2026-12-01T00:00:00.000Z", status: "draft" });
      expectWithheld(await askPlanted(U2, [recordUrl("interaction", draft.id)]), "withheld_unapproved_source", 0);
    });

    it("a capture item that is not confirmed", async () => {
      const item = await createAsU2("capture-item", { sourceType: "email", sourceReference: "synthetic-capture-reference", status: "new", user: U2 });
      expectWithheld(await askPlanted(U2, [recordUrl("capture-item", item.id)]), "withheld_unapproved_source", 0);
    });

    it("a migration row that is not verified", async () => {
      const batch = await createAsU2("migration-batch", { source: "aria-extract", status: "staged" });
      const row = await createAsU2("migration-row", { migrationBatch: batch.id, status: "matched", verified: false, rowData: "synthetic row" });
      expectWithheld(await askPlanted(U2, [recordUrl("migration-row", row.id)]), "withheld_unapproved_source", 0);
    });

    it("a position version that is not its position's current approved version (the current one is answered)", async () => {
      // F-022: the store sets a position's status and current approved version itself (RS-39), so the case is arranged straight
      // into the run: version 1 is the current one, and version 2 is approved too but no longer (or not yet) the current one.
      const world = buildWorld(runOf(system), { positionStatus: "approved", version: "approved" });
      expectWithheld(await askPlanted(U2, [recordUrl("position-version", world.versionId as string)]), "withheld_unapproved_source", 0);
      expect((await askPlanted(U2, [recordUrl("position-version", world.approvedVersionId as string)])).body.outcome).toBe("answered");
    });

    it("SCK-06 positive: an answer citing its position's current approved version gets through, shown and logged", async () => {
      const world = buildWorld(runOf(system), { positionStatus: "approved" });
      const current = { id: world.approvedVersionId as string };

      const asked = await askPlanted(U2, [recordUrl("position-version", current.id)]);
      expect(asked.reply.status).toBe(200);
      expect(asked.body.outcome).toBe("answered");
      expect(asked.body.answerText).toBe("Synthetic planted answer text for the source check.");
      const sources = asked.body.sources as Array<Record<string, string>>;
      expect(sources.map((source) => [source.kind, source.recordId])).toEqual([["record", current.id]]);
      expect(asked.entries.map((row) => row.srih_detail)).toEqual(["aiOutcome=answered"]);
      expect(String(asked.entries[0].srih_recordids).split("\n")).toEqual([current.id]);
      expect(permissionAlertsFor(asked.events)).toBe(0);
    });

    it("an archived record that U1's read still returns", async () => {
      const issue = await createAsU2("issue", { title: "Synthetic archived issue", issueType: "issue", stateOfPlay: "Synthetic state of play" });
      const archived = await records.archiveRecord(asUser(U2), "issue", issue.id, issue.version);
      expect(archived.status).toBe("success");
      expectWithheld(await askPlanted(U1, [recordUrl("issue", issue.id)]), "withheld_unapproved_source", 0);
    });
  });

  it("T-SCK-04 us2_s6 one allowed and one refused source withhold the whole answer; an unapproved source first still gives denied", async () => {
    const allowed = recordUrl("interaction", seededInteractionId("retail-facing", "general"));
    const refusedForU3 = recordUrl("interaction", seededInteractionId("network", "general"));
    expectWithheld(await askPlanted(U3, [allowed, refusedForU3]), "denied", 1);
    expectWithheld(await askPlanted(U3, [WEB_PAGE, refusedForU3]), "denied", 1);
  });

  it("T-SCK-05 U1's scope removed between the assistant's reply and the hub's check gives denied", async () => {
    const networkRecord = recordUrl("interaction", seededInteractionId("network", "general"));
    try {
      const asked = await askPlanted(U1, [networkRecord], () => { system.records.changeUserAccess(U1, { scopes: [] }); });
      expectWithheld(asked, "denied", 1);
    } finally {
      // Back to the seed for the cases after this one; tokens made before stay valid (records reset only).
      system.records.reset();
    }
  });

  describe("T-SCK-06 Decision PF1: a source deleted after the reply is denied, alerted, and looks like a hidden one", () => {
    let hiddenBody: Record<string, unknown>;

    beforeAll(async () => {
      hiddenBody = bodyWithoutRequestId((await askPlanted(U3, [recordUrl("interaction", seededInteractionId("network", "general"))])).body);
    });

    it("a record deleted from the records mock after the reply", async () => {
      const issue = await createAsU2("issue", { title: "Synthetic issue deleted after the reply", issueType: "issue", stateOfPlay: "Synthetic state of play" });
      // Resetting the records run returns it to its seed, which never held this issue: the record is gone.
      const asked = await askPlanted(U1, [recordUrl("issue", issue.id)], () => { system.records.reset(); });
      expectWithheld(asked, "denied", 1);
      expect(bodyWithoutRequestId(asked.body)).toEqual(hiddenBody);
    });

    it("a document deleted from the documents mock after the reply (404 as U1)", async () => {
      const document = seededDocument("drive-network", "/general");
      const asked = await askPlanted(U1, [documentUrl(document.driveId, document.itemId)], async () => {
        expect(await system.documents.deleteItem(U2, document.driveId, document.itemId)).toBe(204);
      });
      expectWithheld(asked, "denied", 1);
      expect(bodyWithoutRequestId(asked.body)).toEqual(hiddenBody);
    });
  });
});
